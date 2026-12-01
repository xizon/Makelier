
import type {
    BlockAttributeConfig,
    ControlContext,
} from '../../../../utils/types.ts';

import {
    createDefaultAttributeValue,
} from '../../../shared/block-editor/attribute-schema.ts';

import AttributeControl from './AttributeControl.tsx';

interface ArrayControlProps {
    label: string;
    config: BlockAttributeConfig;
    value: unknown;
    onChange: (value: unknown[]) => void;
    context: ControlContext;
}

function ArrayControl({
    label,
    config,
    value,
    onChange,
    context,
}: ArrayControlProps) {
    const items = Array.isArray(value) ? value : [];
    const itemConfig = config.items;

    function updateItem(index: number, nextValue: unknown) {
        onChange(
            items.map((item, itemIndex) =>
                itemIndex === index ? nextValue : item,
            ),
        );
    }

    function addItem() {
        if (!itemConfig) {
            return;
        }

        onChange([
            ...items,
            createDefaultAttributeValue(itemConfig),
        ]);
    }

    function removeItem(index: number) {
        onChange(items.filter((_, itemIndex) => itemIndex !== index));
    }

    return (
        <section class={`ed-array-control ed-array-${context}`}>
            <div class="ed-array-heading">
                <span>{label}</span>
                <span class="ed-array-count">{items.length}</span>
            </div>

            {items.map((item, index) => (
                <div class="ed-array-item" key={index}>
                    <div class="ed-array-item-heading">
                        <span>Item {index + 1}</span>

                        <button
                            type="button"
                            class="ed-array-remove"
                            onClick={() => removeItem(index)}
                        >
                            Remove
                        </button>
                    </div>

                    {itemConfig ? (
                        <AttributeControl
                            name={`${label}-${index}`}
                            label=""
                            hideLabel
                            config={itemConfig}
                            value={item}
                            onChange={(nextValue) => updateItem(index, nextValue)}
                            context="item"
                        />
                    ) : (
                        <p class="ed-control-empty">
                            No item schema defined.
                        </p>
                    )}
                </div>
            ))}

            <button
                type="button"
                class="ed-array-add"
                disabled={!itemConfig}
                onClick={addItem}
            >
                + Add item
            </button>
        </section>
    );
}

export default ArrayControl;
