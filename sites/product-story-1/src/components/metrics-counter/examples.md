# MetricsCounter

## Overview

Telemetry grid that animates numeric counters upward with a scale bounce and expands progress bars once the section enters the viewport.

## Examples

### Basic Usage

```tsx
<MetricsCounter />
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `sectionId` | `string` | `'sec-metrics'` | - | Section DOM id. |
| `eyebrow` | `string` | `'03 // ENGINEERED TELEMETRY'` | - | Section eyebrow label. |
| `heading` | `string` | `'Tuned for Every Pop and Landing'` | - | Section main heading. |
| `description` | `string` | `'Hot-pressed carbon prepreg bonded with high-density maple plies boosts structural snap resistance by 38% without sacrificing boardfeel.'` | - | Section description copy. |
| `metrics` | `MetricItem[]` | `[{ target: 7, decimals: 0, suffix: '-PLY', label: 'Hard Rock Maple x Bidirectional Carbon Core', bar: '92%' }, ...]` | - | Metric cards list (`target`, `decimals`, `suffix`, `label`, `bar`). |


## Dependencies

- [gsap](https://gsap.com/) - `^3.15.1`
