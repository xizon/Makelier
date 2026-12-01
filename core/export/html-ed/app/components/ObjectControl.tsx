
import type {
    BlockAttributeConfig,
    ControlContext,
} from '../../../../utils/types.ts';

import AttributeControl from './AttributeControl.tsx';

interface ObjectControlProps {
    label: string;
    config: BlockAttributeConfig;
    value: unknown;
    onChange: (value: Record<string, unknown>) => void;
    context: ControlContext;
}

function ObjectControl({
    label,
    config,
    value,
    onChange,
    context,
}: ObjectControlProps) {
    const properties = config.properties ?? {};
    const currentValue = (
        value && typeof value === 'object' && !Array.isArray(value)
            ? value
            : {}
    ) as Record<string, unknown>;

    function updateProperty(name: string, nextValue: unknown) {
        onChange({
            ...currentValue,
            [name]: nextValue,
        });
    }

    return (
        <fieldset class={`ed-object-control ed-object-${context}`}>
            <legend>{label}</legend>

            {Object.entries(properties).map(([name, propertyConfig]) => (
                <AttributeControl
                    key={name}
                    name={name}
                    config={propertyConfig}
                    value={currentValue[name]}
                    onChange={(nextValue) => updateProperty(name, nextValue)}
                    context="field"
                />
            ))}

            {Object.keys(properties).length === 0 && (
                <p class="ed-control-empty">No object properties defined.</p>
            )}
        </fieldset>
    );
}

export default ObjectControl;
