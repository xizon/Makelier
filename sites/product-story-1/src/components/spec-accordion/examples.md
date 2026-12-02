# SpecAccordion

## Overview

Expandable accordion list for technical specifications and pre-order FAQs. One item is open at a time; opening one closes the others with smooth grid-row transitions and a rotating `+` icon.

## Examples

### Basic Usage

```tsx
<SpecAccordion />
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `sectionId` | `string` | `'sec-specs'` | - | Section DOM id. |
| `eyebrow` | `string` | `'05 // SPECIFICATIONS & FAQ'` | - | Section eyebrow label. |
| `heading` | `string` | `'Technical Specs & Pre-Order FAQ'` | - | Section main heading. |
| `items` | `AccordionItem[]` | `[{ q: '01 / What is included in the complete pre-order setup?', a: '...' }, ...]` | - | Accordion items list (`q`, `a`). |
| `defaultOpenIndex` | `number` | `0` | - | Initially expanded item index in `items`. |
| `toggleIcon` | `string` | `'+'` | - | Expand/collapse button icon text. |


## Dependencies

None.
