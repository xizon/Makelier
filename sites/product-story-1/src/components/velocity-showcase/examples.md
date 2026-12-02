# VelocityShowcase

## Overview

Sticky horizontal showcase driven by vertical scroll progress, applying real-time scroll-velocity horizontal motion blur (`feGaussianBlur`) and subtle skew along the card track.

## Examples

### Basic Usage

```tsx
<VelocityShowcase />
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `sectionId` | `string` | `'sec-velocity'` | - | Section DOM id. |
| `eyebrow` | `string` | `'04 // KINETIC VELOCITY BLUR'` | - | Section eyebrow label. |
| `heading` | `string` | `'Scroll Faster for Horizontal Blur'` | - | Section main heading. |
| `speedMeterLabel` | `string` | `'SPEED METER:'` | - | Speed meter prefix label. |
| `speedMeterInitialValue` | `string` | `'0 KM/H'` | - | Initial speed readout text. |
| `specLabel` | `string` | `'TELEMETRY SPEC'` | - | Footer label on each slide card. |
| `slides` | `VelocitySlideItem[]` | `[{ tag: 'STAGE 01 // CONCAVE PROFILE', title: 'Progressive Lock-In Concave', desc: '...', stat: '11.5MM DEEP CONCAVE' }, ...]` | - | Velocity showcase cards list (`tag`, `title`, `desc`, `stat`). |


## Dependencies

None.
