
import {
    Node,
    SyntaxKind,
    type SourceFile,
    type Type,
    type ParameterDeclaration,
} from 'ts-morph';

import type {
    TemplateAnalysis,
} from '../../utils/types.ts';

function findTemplateDeclaration(sourceFile: SourceFile) {
    const variable = sourceFile.getVariableDeclaration('Template');

    if (variable) {
        return {
            declaration: variable,
            kind: 'variable' as const,
        };
    }

    const fn = sourceFile.getFunction('Template');

    if (fn) {
        return {
            declaration: fn,
            kind: 'function' as const,
        };
    }

    return {
        declaration: undefined,
        kind: null,
    };
}


/**
 * Evaluate statically supported JavaScript literals without executing code.
 */
function evaluateStaticDefault(
    node: Node,
): { supported: true; value: unknown } | { supported: false } {
    if (Node.isParenthesizedExpression(node)) {
        return evaluateStaticDefault(node.getExpression());
    }

    // Type-only wrappers do not change the value:
    // `['a'] as const`, `{ ... } satisfies Foo`, `value!`, `<T>value`.
    if (
        Node.isAsExpression(node)
        || Node.isSatisfiesExpression(node)
        || Node.isNonNullExpression(node)
        || Node.isTypeAssertion(node)
    ) {
        return evaluateStaticDefault(node.getExpression());
    }

    if (
        Node.isStringLiteral(node)
        || Node.isNoSubstitutionTemplateLiteral(node)
        || Node.isNumericLiteral(node)
    ) {
        return { supported: true, value: node.getLiteralValue() };
    }

    if (node.getKind() === SyntaxKind.TrueKeyword) {
        return { supported: true, value: true };
    }

    if (node.getKind() === SyntaxKind.FalseKeyword) {
        return { supported: true, value: false };
    }

    if (node.getKind() === SyntaxKind.NullKeyword) {
        return { supported: true, value: null };
    }

    if (Node.isPrefixUnaryExpression(node)) {
        const operand = node.getOperand();

        if (Node.isNumericLiteral(operand)) {
            const value = operand.getLiteralValue();

            if (node.getOperatorToken() === SyntaxKind.MinusToken) {
                return { supported: true, value: -value };
            }

            if (node.getOperatorToken() === SyntaxKind.PlusToken) {
                return { supported: true, value };
            }
        }

        return { supported: false };
    }

    if (Node.isArrayLiteralExpression(node)) {
        const result: unknown[] = [];

        for (const element of node.getElements()) {
            if (Node.isOmittedExpression(element)) {
                result.push(null);
                continue;
            }

            if (Node.isSpreadElement(element)) {
                return { supported: false };
            }

            const evaluated = evaluateStaticDefault(element);

            if (!evaluated.supported) {
                return { supported: false };
            }

            result.push(evaluated.value);
        }

        return { supported: true, value: result };
    }

    if (Node.isObjectLiteralExpression(node)) {
        const result: Record<string, unknown> = {};

        for (const property of node.getProperties()) {
            if (!Node.isPropertyAssignment(property)) {
                return { supported: false };
            }

            const nameNode = property.getNameNode();

            if (Node.isComputedPropertyName(nameNode)) {
                return { supported: false };
            }

            let key: string;

            if (Node.isIdentifier(nameNode)) {
                key = nameNode.getText();
            } else if (
                Node.isStringLiteral(nameNode)
                || Node.isNumericLiteral(nameNode)
            ) {
                key = String(nameNode.getLiteralValue());
            } else {
                return { supported: false };
            }

            const initializer = property.getInitializer();

            if (!initializer) {
                return { supported: false };
            }

            const evaluated = evaluateStaticDefault(initializer);

            if (!evaluated.supported) {
                return { supported: false };
            }

            result[key] = evaluated.value;
        }

        return { supported: true, value: result };
    }

    return { supported: false };
}

/**
 * Read a statically evaluable default value from a destructured prop.
 */
/*
==>   {input_value} ?? {schema_default_value} ?? {system_type_default_value}
*/
export function getTemplatePropDefault(
    parameter: ParameterDeclaration,
    propName: string,
): unknown {
    const nameNode = parameter.getNameNode();

    if (!Node.isObjectBindingPattern(nameNode)) {
        return undefined;
    }

    const element = nameNode.getElements().find((item) => {
        const propertyNameNode = item.getPropertyNameNode();

        const propertyName = propertyNameNode
            ? propertyNameNode.getText().replace(/^['"]|['"]$/g, '')
            : item.getName();

        return propertyName === propName;
    });

    const initializer = element?.getInitializer();

    if (!initializer) {
        return undefined;
    }

    const evaluated = evaluateStaticDefault(initializer);

    return evaluated.supported ? evaluated.value : undefined;
}



/**
 * Get the first parameter from a Template declaration.
 */
function getTemplateParameter(
    declaration: ReturnType<typeof findTemplateDeclaration>['declaration'],
): ParameterDeclaration | undefined {
    if (!declaration) return undefined;

    if (Node.isFunctionDeclaration(declaration)) {
        return declaration.getParameters()[0];
    }

    if (Node.isVariableDeclaration(declaration)) {
        const initializer = declaration.getInitializer();

        if (
            Node.isArrowFunction(initializer) ||
            Node.isFunctionExpression(initializer)
        ) {
            return initializer.getParameters()[0];
        }
    }

    return undefined;
}

function typeNameFromParameter(
    parameter: ParameterDeclaration | undefined,
): string | null {
    return parameter?.getTypeNode()?.getText() ?? null;
}

function hasChildrenProperty(type: Type): boolean {
    return type.getProperties().some(
        property => property.getName() === 'children',
    );
}

function getChildrenType(type: Type): string | null {
    const property = type.getProperty('children');

    if (!property) return null;

    const declaration = property.getDeclarations()[0];

    if (!declaration) return null;

    return declaration.getType().getText(declaration);
}

export function analyzeTemplate(
    sourceFile: SourceFile,
): TemplateAnalysis {
    const found = findTemplateDeclaration(sourceFile);

    const declaration = found.declaration;
    const parameter = getTemplateParameter(declaration);

    let propsType: string | null = null;
    let hasChildren = false;
    let hasCustomProps = false;
    let childrenType: string | null = null;

    if (parameter) {
        propsType = typeNameFromParameter(parameter);
        hasCustomProps = Boolean(parameter.getTypeNode());

        const parameterType = parameter.getType();

        hasChildren = hasChildrenProperty(parameterType);
        childrenType = getChildrenType(parameterType);

        const parameterName = parameter.getNameNode();

        if (Node.isObjectBindingPattern(parameterName)) {
            const bindings = parameterName.getElements();

            const destructuresChildren = bindings.some(element => {
                const name = element.getNameNode();

                return (
                    Node.isIdentifier(name) &&
                    name.getText() === 'children'
                );
            });

            hasChildren ||= destructuresChildren;

            hasCustomProps ||= bindings.some(element => {
                const name = element.getNameNode();

                return (
                    Node.isIdentifier(name) &&
                    name.getText() !== 'children'
                );
            });
        }
    }

    const jsxNamespaceDeclarations = sourceFile
        .getDescendantsOfKind(SyntaxKind.ModuleDeclaration)
        .filter(node => node.getName() === 'JSX')
        .length;

    const jsxElementTypeReferences = sourceFile
        .getDescendantsOfKind(SyntaxKind.TypeReference)
        .filter(node =>
            node.getTypeName().getText() === 'JSX.Element',
        ).length;

    return {
        componentName: declaration ? 'Template' : null,
        declarationKind: found.kind,
        propsType,
        hasParameter: Boolean(parameter),
        hasCustomProps,
        hasChildren,
        childrenType,
        jsxNamespaceDeclarations,
        jsxElementTypeReferences,
    };
}
