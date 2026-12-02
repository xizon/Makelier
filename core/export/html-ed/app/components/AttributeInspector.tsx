
import type {
    EditorBlockDefinition,
    EditorBlockInstance,
} from '../../project-loader.ts';

import type {
    AttributeGroup,
    AttributeValues,
} from '../../../../utils/types.ts';

import {
    getAttributeGroup,
} from '../../../shared/block-editor/attribute-schema.ts';

import {
    humanizeLabel,
} from '../../../shared/block-editor/attribute-utils.ts';

import AttributeControl from './AttributeControl.tsx';

interface AttributeInspectorProps {
    definition: EditorBlockDefinition | null;
    block: EditorBlockInstance | null;
    attributes: AttributeValues;

    /** True when the Block differs from the exported site. */
    edited?: boolean;

    onChange: (attributes: AttributeValues) => void;
    onReset?: () => void;
}

const GROUPS: {
    key: AttributeGroup;
    label: string;
}[] = [
    { key: 'content', label: 'Content' },
    { key: 'settings', label: 'Settings' },
    { key: 'advanced', label: 'Advanced' },
    { key: 'complex', label: 'Complex' },
];

function AttributeInspector({
    definition,
    block,
    attributes,
    edited = false,
    onChange,
    onReset,
}: AttributeInspectorProps) {
    if (!definition || !block) {
        return (
            <aside class="ed-inspector">
                <header class="ed-inspector-header">
                    <strong>Inspector</strong>
                </header>

                <div class="ed-inspector-empty">
                    Select a Block to edit its attributes.
                </div>
            </aside>
        );
    }

    const schema = definition.config.attributes ?? {};

    function updateAttribute(name: string, value: unknown) {
        onChange({
            ...attributes,
            [name]: value,
        });
    }

    return (
        <aside class="ed-inspector">
            <header class="ed-inspector-header">
                <div>
                    <strong>Inspector</strong>
                    <span>{definition.title}</span>
                </div>

                {edited && onReset && (
                    <button
                        type="button"
                        class="ed-reset-button"
                        title="Put this Block back to the exported values"
                        onClick={onReset}
                    >
                        Reset
                    </button>
                )}
            </header>

            <div class="ed-inspector-body">
                {GROUPS.map((group) => {
                    const entries = Object.entries(schema).filter(
                        ([, config]) => getAttributeGroup(config) === group.key,
                    );

                    if (entries.length === 0) {
                        return null;
                    }

                    return (
                        <section class="ed-inspector-section" key={group.key}>
                            <h3>{group.label}</h3>

                            {entries.map(([name, config]) => (
                                <AttributeControl
                                    key={name}
                                    name={name}
                                    label={config.label ?? humanizeLabel(name)}
                                    config={config}
                                    value={attributes[name]}
                                    onChange={(value) => updateAttribute(name, value)}
                                    context="panel"
                                />
                            ))}
                        </section>
                    );
                })}

                {Object.keys(schema).length === 0 && (
                    <p class="ed-control-empty">
                        This Block has no editable attributes.
                    </p>
                )}
            </div>
        </aside>
    );
}

export default AttributeInspector;
