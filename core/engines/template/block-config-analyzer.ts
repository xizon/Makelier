
import {
    Node,
    type SourceFile,
    type Type,
    type ParameterDeclaration,
} from 'ts-morph';

import type {
    BlockAttributeConfig,
    BlockAttributeType,
    BlockConfig,
    BlockControlTag,
    ControlTagInfo,
    AnalyzerWarn
} from '../../utils/types.ts';

import {
    readControlTag,
    readTextTag,
} from '../../utils/helper.ts';

import {
    HELP_TAG_NAME,
    LABEL_TAG_NAME,
} from '../../utils/const.ts';

import {
    getTemplatePropDefault
} from './analyzer.ts';

const MAX_DEPTH = 5;

export const CONTROL_TAGS: readonly BlockControlTag[] = [
    'string',
    'number',
    'image',
    'video',
    'icon',
    'color',
    'textarea',
    'html',
    'range',
    'radio',
    'checkbox',
];

/** Tags that turn a plain string into a dedicated string-based type. */
const STRING_TYPE_TAGS = [
    'image',
    'video',
    'icon',
    'color',
    'textarea',
    'html',
];

/** `key=value` parameters each tag accepts. */
const TAG_PARAMS: Partial<Record<BlockControlTag, readonly string[]>> = {
    number: ['min', 'max', 'step'],
    range: ['min', 'max', 'step'],
};

/** What a tag can be written on, for the warning message. */
const TAG_TARGETS: Record<BlockControlTag, string> = {
    string: 'string props',
    number: 'number props',
    image: 'string props',
    video: 'string props',
    icon: 'string props',
    color: 'string props',
    textarea: 'string props',
    html: 'string props',
    range: 'number props',
    radio: 'props with a fixed set of values (a literal union)',
    checkbox: 'boolean props',
};


const isPlainString = (item: BlockAttributeConfig) => (
    item.type === 'string' && !item.enum
);

const isPlainNumber = (item: BlockAttributeConfig) => (
    item.type === 'number' && !item.enum
);

/**
 * Read the `min` / `max` / `step` parameters of `number` and `range`.
 *
 * `problems` counts the parameters that were present but unusable,
 * each of which has already been reported.
 */
function readNumberParams(
    params: Record<string, string>,
    warnProp: (message: string) => void,
): {
    values: Pick<BlockAttributeConfig, 'min' | 'max' | 'step'>;
    problems: number;
} {
    const values: Pick<BlockAttributeConfig, 'min' | 'max' | 'step'> = {};
    let problems = 0;

    for (const key of ['min', 'max', 'step'] as const) {
        if (params[key] === undefined) continue;

        const value = Number(params[key]);

        if (!Number.isFinite(value) || (key === 'step' && value <= 0)) {
            warnProp(
                `parameter "${key}" must be ` +
                `${key === 'step' ? 'a positive ' : 'a '}number ` +
                `(got "${params[key]}"). It was ignored.`,
            );
            problems++;
            continue;
        }

        values[key] = value;
    }

    if (
        values.min !== undefined &&
        values.max !== undefined &&
        values.min > values.max
    ) {
        warnProp('"min" is greater than "max". Both were ignored.');
        delete values.min;
        delete values.max;
        problems++;
    }

    return { values, problems };
}

/**
 * Apply a tag to one attribute. Returns null when the tag does not
 * fit that attribute's type.
 */
function applyToAttribute(
    config: BlockAttributeConfig,
    name: BlockControlTag,
    params: Record<string, string>,
    warnProp: (message: string) => void,
): BlockAttributeConfig | null {
    if (name === 'string') {
        // Keeps the type; only switches off the name-based guess.
        return isPlainString(config)
            ? { ...config, plain: true }
            : null;
    }

    if (STRING_TYPE_TAGS.includes(name)) {
        return isPlainString(config)
            ? { ...config, type: name as BlockAttributeType }
            : null;
    }

    if (name === 'number') {
        if (!isPlainNumber(config)) return null;

        return { ...config, ...readNumberParams(params, warnProp).values };
    }

    if (name === 'range') {
        if (!isPlainNumber(config)) return null;

        const { values, problems } = readNumberParams(params, warnProp);

        if (values.min === undefined || values.max === undefined) {
            if (problems === 0) {
                warnProp(
                    '@control range needs min and max, for example ' +
                    '`@control range min=0 max=100`. The tag was ignored.',
                );
            }

            return config;
        }

        return { ...config, ...values, control: 'range' };
    }

    if (name === 'radio') {
        return config.enum?.length && config.type !== 'boolean'
            ? { ...config, control: 'radio' }
            : null;
    }

    // checkbox
    return config.type === 'boolean' && !config.enum
        ? { ...config, control: 'checkbox' }
        : null;
}

/**
 * Apply a `@control <tag> [key=value ...]` annotation to an
 * analyzed attribute.
 *
 * The tag applies to the prop itself or, for an array, to every item.
 * A tag that does not fit the prop's type, an unknown tag and unknown
 * parameters are reported and ignored.
 */
function applyControlTag(
    config: BlockAttributeConfig,
    tag: ControlTagInfo | null,
    propName: string,
    warn?: AnalyzerWarn,
): BlockAttributeConfig {
    if (tag === null) return config;

    const warnProp = (message: string) => {
        warn?.(`Prop "${propName}": ${message}`);
    };

    if (!(CONTROL_TAGS as readonly string[]).includes(tag.name)) {
        warnProp(
            `unknown @control "${tag.name}". ` +
            `Use one of: ${CONTROL_TAGS.join(', ')}.`,
        );
        return config;
    }

    const name = tag.name as BlockControlTag;
    const allowed = TAG_PARAMS[name] ?? [];

    const unknownKeys = Object.keys(tag.params)
        .filter((key) => !allowed.includes(key));

    if (unknownKeys.length) {
        warnProp(
            allowed.length
                ? `@control ${name} accepts ${allowed.join(', ')}, ` +
                  `not ${unknownKeys.join(', ')}. They were ignored.`
                : `@control ${name} takes no parameters ` +
                  `(${unknownKeys.join(', ')} ignored).`,
        );
    }

    const direct = applyToAttribute(config, name, tag.params, warnProp);

    if (direct) return direct;

    if (config.type === 'array' && config.items) {
        const items = applyToAttribute(
            config.items,
            name,
            tag.params,
            warnProp,
        );

        if (items) return { ...config, items };
    }

    warnProp(
        `@control ${name} only applies to ${TAG_TARGETS[name]} ` +
        `(or arrays of them). The tag was ignored.`,
    );

    return config;
}

/**
 * Apply the `@label` and `@help` tags of a prop.
 *
 * They are independent of `@control` and work on any prop. A tag
 * without text is reported and ignored.
 */
function applyTextTags(
    config: BlockAttributeConfig,
    declaration: Node,
    propName: string,
    warn?: AnalyzerWarn,
): BlockAttributeConfig {
    const tags = [
        { tag: LABEL_TAG_NAME, key: 'label', firstLineOnly: true },
        { tag: HELP_TAG_NAME, key: 'help', firstLineOnly: false },
    ] as const;

    let next = config;

    for (const { tag, key, firstLineOnly } of tags) {
        const text = readTextTag(declaration, tag, firstLineOnly);

        if (text === null) continue;

        if (!text) {
            warn?.(
                `Prop "${propName}": @${tag} needs some text. ` +
                `The tag was ignored.`,
            );
            continue;
        }

        next = { ...next, [key]: text };
    }

    return next;
}

/**
 * Get Boolean Literal Union
 */
function getBooleanLiteralUnion(
    declaration: Node,
): boolean[] | null {
    if (!Node.isPropertySignature(declaration)) return null;

    const typeNode = declaration.getTypeNode();
    if (!typeNode || !Node.isUnionTypeNode(typeNode)) return null;

    const values = typeNode.getTypeNodes().map(node => {
        const text = node.getText().trim();

        if (text === 'true') return true;
        if (text === 'false') return false;

        return null;
    });

    if (
        values.length === 2 &&
        values.includes(true) &&
        values.includes(false)
    ) {
        return values as boolean[];
    }

    return null;
}

/**
 * Find the top-level Template declaration.
 */
function findTemplateDeclaration(sourceFile: SourceFile) {
    const variable = sourceFile.getVariableDeclaration('Template');

    if (variable) {
        return variable;
    }

    return sourceFile.getFunction('Template');
}

/**
 * Get the first parameter from a Template declaration.
 */
function getTemplateParameter(
    declaration: ReturnType<typeof findTemplateDeclaration>,
): ParameterDeclaration | undefined {
    if (!declaration) return undefined;

    if (Node.isFunctionDeclaration(declaration)) {
        return declaration.getParameters()[0];
    }

    if (Node.isVariableDeclaration(declaration)) {
        const initializer = declaration.getInitializer();

        if (
            initializer &&
            (
                Node.isArrowFunction(initializer) ||
                Node.isFunctionExpression(initializer)
            )
        ) {
            return initializer.getParameters()[0];
        }
    }

    return undefined;
}

/**
 * Check whether a type should be excluded from block attributes.
 */
function isUnsupportedType(type: Type): boolean {
    if (
        type.isAny() ||
        type.isUnknown() ||
        type.isNever() ||
        type.isVoid() ||
        type.isNull() ||
        type.isUndefined()
    ) {
        return true;
    }

    const symbolName = (
        type.getAliasSymbol()?.getName() ??
        type.getSymbol()?.getName()
    );

    return (
        symbolName === 'Element' ||
        symbolName === 'ReactNode' ||
        symbolName === 'ReactElement' ||
        symbolName === 'Function'
    );
}

/**
 * Get a supported primitive type.
 */
function getPrimitiveType(
    type: Type,
): 'string' | 'number' | 'boolean' | null {
    if (type.isString() || type.isStringLiteral()) {
        return 'string';
    }

    if (type.isNumber() || type.isNumberLiteral()) {
        return 'number';
    }

    if (type.isBoolean() || type.isBooleanLiteral()) {
        return 'boolean';
    }

    return null;
}

/**
 * Get a literal value from a TypeScript literal type.
 */
function getLiteralValue(
    type: Type,
): string | number | boolean | null {
    if (type.isStringLiteral()) {
        return type.getLiteralValue() as string;
    }

    if (type.isNumberLiteral()) {
        return type.getLiteralValue() as number;
    }

    if (type.isBooleanLiteral()) {
        return type.getText() === 'true';
    }

    return null;
}


/**
 * Resolve a union into its supported attribute types.
 *
 * Unsupported members are ignored.
 */
/**
 * Resolve a union into its supported attribute types.
 *
 * Literal unions become enum attributes.
 * Other unions retain their primitive type information.
 */
function resolveUnion(
    type: Type,
    depth: number,
    visited: Set<Type>,
    warn?: AnalyzerWarn,
): BlockAttributeConfig | null {

    const members = type.getUnionTypes()
        .filter(member => !isUnsupportedType(member));

    if (members.length === 0) return null;

    // A regular boolean should not become an enum.
    const isBooleanUnion = members.every(member => (
        member.isBooleanLiteral()
    ));

    if (isBooleanUnion && members.length === 2) {
        const values = members.map(member => member.getText() === 'true');

        if (values.includes(true) && values.includes(false)) {
            return { type: 'boolean' };
        }
    }

    if (members.length === 0) return null;

    // Check whether all members are literals of the same primitive type.
    const literalValues = members.map(member => ({
        type: getPrimitiveType(member),
        value: getLiteralValue(member),
    }));

    const firstType = literalValues[0]?.type;

    const isLiteralUnion = (
        firstType !== null &&
        firstType !== undefined &&
        literalValues.every(item => (
            item.type === firstType &&
            item.value !== null
        ))
    );


    
    if (isLiteralUnion) {
        return {
            type: firstType,
            enum: [
                ...new Set(
                    literalValues.map(item => item.value as string | number | boolean),
                ),
            ],
        };
    }

    // Handle ordinary unions.
    const types = members
        .map(member => resolveAttributeType(
            member,
            depth,
            visited,
            warn,
        ))
        .filter(
            (item): item is BlockAttributeConfig => item !== null,
        );

    if (types.length === 0) return null;

    const uniqueTypes = new Map<string, BlockAttributeConfig>();

    for (const item of types) {
        uniqueTypes.set(JSON.stringify(item), item);
    }

    const unique = [...uniqueTypes.values()];

    if (unique.length === 1) {
        return unique[0];
    }

    const primitiveTypes = unique.map(item => item.type);

    if (
        primitiveTypes.every(
            item => (
                item === 'string' ||
                item === 'number' ||
                item === 'boolean'
            ),
        )
    ) {
        return {
            type: [...new Set(primitiveTypes.flat())] as (
                'string' | 'number' | 'boolean'
            )[],
        };
    }

    return null;
}

/**
 * Check whether a type represents a plain object.
 */
function isPlainObjectType(type: Type): boolean {
    return type.getProperties().some(property => {
        const declaration = property.getDeclarations()[0];

        return (
            declaration !== undefined &&
            (
                Node.isPropertySignature(declaration) ||
                Node.isPropertyDeclaration(declaration)
            )
        );
    });
}

/**
 * Resolve an object type into serializable properties.
 */
function resolveObjectType(
    type: Type,
    depth: number,
    visited: Set<Type>,
    warn?: AnalyzerWarn,
): BlockAttributeConfig | null {
    if (depth >= MAX_DEPTH || visited.has(type)) {
        return null;
    }

    if (!isPlainObjectType(type)) {
        return null;
    }

    const nextVisited = new Set(visited);
    nextVisited.add(type);

    const properties: Record<string, BlockAttributeConfig> = {};

    for (const property of type.getProperties()) {
        const name = property.getName();

        if (name === 'children') continue;

        const declaration = property.getDeclarations()[0];

        if (
            !declaration ||
            !(
                Node.isPropertySignature(declaration) ||
                Node.isPropertyDeclaration(declaration)
            )
        ) {
            continue;
        }

        const propertyType = declaration.getType();

        // 
        const booleanEnum = getBooleanLiteralUnion(declaration);

        const resolved = booleanEnum
            ? {
                type: 'boolean' as const,
                enum: booleanEnum,
            }
            : resolveAttributeType(
                propertyType,
                depth + 1,
                nextVisited,
                warn,
            );

        if (!resolved) continue;

        const config = applyTextTags(
            applyControlTag(
                resolved,
                readControlTag(declaration),
                name,
                warn,
            ),
            declaration,
            name,
            warn,
        );

        if (property.isOptional()) {
            config.optional = true;
        }

        properties[name] = config;
    }

    if (Object.keys(properties).length === 0) {
        return null;
    }

    return {
        type: 'object',
        properties,
    };
}

/**
 * Resolve a TypeScript type into a block attribute configuration.
 */
function resolveAttributeType(
    type: Type,
    depth = 0,
    visited = new Set<Type>(),
    warn?: AnalyzerWarn,
): BlockAttributeConfig | null {
    if (isUnsupportedType(type)) {
        return null;
    }

    if (type.isUnion()) {
        return resolveUnion(type, depth, visited, warn);
    }

    const primitiveType = getPrimitiveType(type);

    if (primitiveType) {
        return {
            type: primitiveType,
        };
    }

    if (type.isArray()) {
        const elementType = type.getArrayElementType();

        if (!elementType) return null;

        const itemConfig = resolveAttributeType(
            elementType,
            depth + 1,
            visited,
            warn,
        );

        if (!itemConfig) return null;

        return {
            type: 'array',
            items: itemConfig,
        };
    }

    if (type.isObject()) {
        return resolveObjectType(type, depth, visited, warn);
    }

    return null;
}

/**
 * Analyze serializable Template props for block configuration.
 */
export function analyzeBlockConfig(
    sourceFile: SourceFile,
    componentName: string,
    warn?: AnalyzerWarn,
): BlockConfig {
    const declaration = findTemplateDeclaration(sourceFile);
    const parameter = getTemplateParameter(declaration);

    const attributes: Record<string, BlockAttributeConfig> = {};

    if (!parameter) {
        return {
            name: componentName,
            attributes,
        };
    }

    const propsType = parameter.getType();

    for (const property of propsType.getProperties()) {
        const name = property.getName();

        // HTML content
        if (name === 'children') {
            const childrenDeclaration = property.getDeclarations()[0];

            if (
                childrenDeclaration &&
                readControlTag(childrenDeclaration) !== null
            ) {
                warn?.(
                    'Prop "children" is always an HTML field; ' +
                    'its @control tag was ignored.',
                );
            }

            const childrenConfig: BlockAttributeConfig = {
                type: 'html',
                ...(property.isOptional() && {
                    optional: true,
                }),
            };

            // `@label` / `@help` still apply to the content field.
            attributes.children = childrenDeclaration
                ? applyTextTags(
                    childrenConfig,
                    childrenDeclaration,
                    'children',
                    warn,
                )
                : childrenConfig;

            continue;
        }
        /*
        if (name === 'children') {
            attributes.children = {
                type: 'textarea',
                ...(property.isOptional() && {
                    optional: true,
                }),
            };

            continue;
        }
        */

        const propertyDeclaration = property.getDeclarations()[0];

        if (!propertyDeclaration) continue;

        //
        const booleanEnum = getBooleanLiteralUnion(propertyDeclaration);

        const resolved = booleanEnum
            ? {
                type: 'boolean' as const,
                enum: booleanEnum,
            }
            : resolveAttributeType(
                property.getTypeAtLocation(propertyDeclaration),
                0,
                new Set<Type>(),
                warn,
            );

        if (!resolved) continue;

        // `@control <tag>` picks a dedicated editor control.
        const config = applyTextTags(
            applyControlTag(
                resolved,
                readControlTag(propertyDeclaration),
                name,
                warn,
            ),
            propertyDeclaration,
            name,
            warn,
        );

        const defaultValue = getTemplatePropDefault(
            parameter,
            name,
        );

        if (defaultValue !== undefined) {
            config.default = defaultValue;
        }

        if (property.isOptional()) {
            config.optional = true;
        }

        attributes[name] = config;
    }

    return {
        name: componentName,
        attributes,
    };
}
