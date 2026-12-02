# PreorderCta

## Overview

Batch 01 pre-order callout card with deck width selection (`8.0"`, `8.25"`, `8.5"`), dynamic button label updates, and reservation confirmation feedback.

## Examples

### Basic Usage

```tsx
<PreorderCta />
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `sectionId` | `string` | `'sec-preorder'` | - | Section DOM id. |
| `batchBadge` | `string` | `'BATCH 01 // 74 OF 500 REMAINING'` | - | Batch availability badge text. |
| `heading` | `string` | `'KINETIC-01 Pre-Order'` | - | Section main heading. |
| `description` | `string` | `'Pick your deck width to lock in a laser-etched serial number and lifetime half-price deck replacements.'` | - | Pre-order description copy. |
| `sizes` | `string[]` | `['8.0"', '8.25"', '8.5"']` | - | Available deck width options. |
| `defaultSelectedIndex` | `number` | `1` | - | Initially selected index in `sizes`. |
| `retailPrice` | `string` | `'Retail $219'` | - | Original retail price label. |
| `salePrice` | `string` | `'$179'` | - | Pre-order sale price display. |
| `reserveButtonLabel` | `string` | `'Reserve Deck (8.25")'` | - | Reservation CTA button text. |


## Dependencies

None.
