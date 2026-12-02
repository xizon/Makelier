# HeroParallax

## Overview

Full-bleed hero section with a looping typewriter subtitle, a featured skateboard deck graphic, and multi-layer parallax terrain silhouettes that mask the deck as you scroll.

## Examples

### Basic Usage

```tsx
<HeroParallax />
```

## API Reference

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `sectionId` | `string` | `'sec-hero'` | - | Hero section DOM id. |
| `badgeText` | `string` | `'FOUNDERS EDITION // LIMITED BATCH OF 500 NUMBERED DECKS'` | - | Top limited edition badge text. |
| `headingLine1` | `string` | `'CARVE THE'` | - | Hero main heading first line. |
| `headingLine2` | `string` | `'CONCRETE WAVE'` | - | Hero main heading highlighted second line. |
| `typewriterPrompt` | `string` | `'>'` | - | Typewriter prefix symbol. |
| `typewriterInitialText` | `string` | `'7-Ply North American Hard Rock Maple x Bidirectional Carbon'` | - | Initial typewriter display text. |
| `typewriterPhrases` | `string[]` | `['7-Ply North American Hard Rock Maple x Bidirectional Carbon', ...]` | - | Typewriter phrase list serialized into `data-phrases`. |
| `deckModelLabel` | `string` | `'KINETIC // 01'` | - | Model badge text printed on the skateboard deck. |


## Dependencies

None.
