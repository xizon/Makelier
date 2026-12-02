# StoryNav

## Overview

Fixed top navigation bar with chapter links, a pre-order call-to-action button, and a bottom timeline bar that fills smoothly as the page scrolls.

## Examples

### Basic Usage

```tsx
<StoryNav />
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `brandName` | `string` | `'Freelancer'` | - | Brand display text in the header. |
| `brandHref` | `string` | `'#sec-hero'` | - | Brand anchor href attribute. |
| `brandTargetId` | `string` | `'sec-hero'` | - | Target section id bound to `data-nav-node` on the brand link. |
| `chapters` | `ChapterItem[]` | `[{ id: 'sec-hero', label: '01 // Carve' }, ...]` | - | Navigation chapter items list (`id`, `label`). |
| `ctaLabel` | `string` | `'Reserve Now $179'` | - | Right-side CTA button label. |
| `ctaTargetId` | `string` | `'sec-preorder'` | - | Target section id bound to `data-nav-node` on the CTA button. |


## Dependencies

None.
