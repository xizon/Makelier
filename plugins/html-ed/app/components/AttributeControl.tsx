
import type { JSX } from 'preact';

import type {
    ValueControlOptions,
} from '../../../../core/utils/types.ts';

import {
    getAttributeTypes,
} from '../../../../core/block-editor/attribute-schema.ts';

import {
    isColorName,
    isImageName,
} from '../../../../core/block-editor/attribute-utils.ts';

import { resolvePreviewUrl } from '../utils/asset-url.ts';

import HtmlEditor from './HtmlEditor.tsx';
import MediaUpload from './MediaUpload.tsx';
import ObjectControl from './ObjectControl.tsx';
import ArrayControl from './ArrayControl.tsx';

function AttributeControl({
    name,
    label,
    hideLabel = false,
    config,
    value,
    onChange,
    context = 'field',
}: ValueControlOptions) {
    const types = getAttributeTypes(config);
    const type = types[0] ?? 'string';
    const title = label ?? config.label ?? name;

    if (type === 'object') {
        return (
            <ObjectControl
                label={title}
                config={config}
                value={value}
                onChange={onChange as (value: Record<string, unknown>) => void}
                context={context}
            />
        );
    }

    if (type === 'array') {
        return (
            <ArrayControl
                label={title}
                config={config}
                value={value}
                onChange={onChange as (value: unknown[]) => void}
                context={context}
            />
        );
    }

    const stringValue = value == null ? '' : String(value);
    const numberValue = typeof value === 'number' ? value : Number(value ?? 0);

    let control: JSX.Element;

    if (config.control === 'radio' && config.enum?.length) {
        control = (
            <div class="ed-radio-group">
                {config.enum.map((item) => (
                    <label key={String(item)} class="ed-radio-option">
                        <input
                            type="radio"
                            name={`ed-${name}`}
                            value={String(item)}
                            checked={String(value) === String(item)}
                            onChange={() => onChange(item)}
                        />
                        <span>{String(item)}</span>
                    </label>
                ))}
            </div>
        );
    } else if (config.enum?.length) {
        control = (
            <select
                class="ed-control-input"
                value={stringValue}
                onChange={(event) => {
                    const selected = event.currentTarget.value;
                    const matched = config.enum?.find(
                        (item) => String(item) === selected,
                    );
                    onChange(matched ?? selected);
                }}
            >
                {config.enum.map((item) => (
                    <option key={String(item)} value={String(item)}>
                        {String(item)}
                    </option>
                ))}
            </select>
        );
    } else if (config.control === 'radio') {
        control = (
            <div class="ed-radio-group">
                {(config.enum ?? []).map((item) => (
                    <label key={String(item)} class="ed-radio-option">
                        <input
                            type="radio"
                            name={`ed-${name}`}
                            value={String(item)}
                            checked={String(value) === String(item)}
                            onChange={() => onChange(item)}
                        />
                        <span>{String(item)}</span>
                    </label>
                ))}
            </div>
        );
    } else if (type === 'boolean' || config.control === 'checkbox') {
        control = (
            <label class="ed-checkbox">
                <input
                    type="checkbox"
                    checked={Boolean(value)}
                    onChange={(event) => onChange(event.currentTarget.checked)}
                />
                <span>{Boolean(value) ? 'Enabled' : 'Disabled'}</span>
            </label>
        );
    } else if (type === 'number' && config.control === 'range') {
        const min = config.min ?? 0;
        const max = config.max ?? 100;
        const step = config.step ?? 1;
        const fill = max > min
            ? Math.min(100, Math.max(0, (numberValue - min) / (max - min) * 100))
            : 0;

        control = (
            <div class="ed-range-control">
                <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={numberValue}
                    // Filled part of the track.
                    style={`--fill: ${fill}%`}
                    onInput={(event) => {
                        onChange(Number(event.currentTarget.value));
                    }}
                />
                <output>{numberValue}</output>
            </div>
        );
    } else if (type === 'number') {
        control = (
            <input
                class="ed-control-input"
                type="number"
                min={config.min}
                max={config.max}
                step={config.step}
                value={Number.isFinite(numberValue) ? numberValue : 0}
                onInput={(event) => {
                    const next = event.currentTarget.value;
                    onChange(next === '' ? '' : Number(next));
                }}
            />
        );
    } else if (type === 'html') {
        control = (
            <HtmlEditor
                label={title}
                value={stringValue}
                onChange={(next) => onChange(next)}
            />
        );
    } else if (type === 'textarea') {
        control = (
            <textarea
                class="ed-control-input ed-control-textarea"
                value={stringValue}
                rows={4}
                onInput={(event) => onChange(event.currentTarget.value)}
            />
        );
    } else if (type === 'color' || (!config.plain && isColorName(name))) {
        control = (
            <div class="ed-color-control">
                <input
                    type="color"
                    value={/^#[0-9a-f]{6}$/i.test(stringValue) ? stringValue : '#000000'}
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
                <input
                    class="ed-control-input"
                    type="text"
                    value={stringValue}
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
            </div>
        );
    } else if (type === 'image' || type === 'video' || type === 'icon') {
        control = (
            <div class="ed-media-control">
                <input
                    class="ed-control-input"
                    type="text"
                    value={stringValue}
                    placeholder={
                        type === 'icon'
                            ? 'Icon name or SVG markup'
                            : 'Enter URL'
                    }
                    onInput={(event) => onChange(event.currentTarget.value)}
                />

                {(type === 'image' || type === 'video') && (
                    <MediaUpload
                        accept={type === 'video' ? 'video/*' : 'image/*'}
                        onUploaded={(url) => onChange(url)}
                    />
                )}

                {type === 'image' && stringValue && (
                    <img
                        class="ed-media-preview"
                        src={resolvePreviewUrl(stringValue)}
                        alt=""
                    />
                )}

                {type === 'video' && stringValue && (
                    <video
                        class="ed-media-preview"
                        src={resolvePreviewUrl(stringValue)}
                        controls
                    />
                )}
            </div>
        );
    } else {
        const imageLike = !config.plain && isImageName(name);

        control = (
            <div class="ed-media-control">
                <input
                    class="ed-control-input"
                    type="text"
                    value={stringValue}
                    onInput={(event) => onChange(event.currentTarget.value)}
                />
                {imageLike && (
                    <MediaUpload
                        accept="image/*"
                        onUploaded={(url) => onChange(url)}
                    />
                )}
                {imageLike && stringValue && (
                    <img
                        class="ed-media-preview"
                        src={resolvePreviewUrl(stringValue)}
                        alt=""
                    />
                )}
            </div>
        );
    }

    return (
        <div class={`ed-control ed-control-${context}`}>
            {!hideLabel && (
                <label class="ed-control-label">
                    {title}
                </label>
            )}

            {control}

            {config.help && (
                <p class="ed-control-help">{config.help}</p>
            )}
        </div>
    );
}

export default AttributeControl;
