# Logo

## Overview

Renders the brand mark as an SVG. 

## Examples

### Basic Usage

Renders the mark without a link.

```tsx
<Logo />
```

### With a Link

```tsx
<Logo link="./home.html" />
```

### Light Theme

Use another style via light.

```tsx
<Logo theme="light" link="./home.html" />
```


## API Reference

| Parameter | Type | Default | Required | Description |
|---|---|---|---|---|
| `theme` | `string` | `light` \| `dark` | - | Set to `'light'` to use the light palette. Any other value uses the dark palette. |
| `link` | `string` | `""` | - | Hyperlink for the mark. When empty, no `href` is rendered. |
| `pjax` | `boolean` | `false` | - | Adds the `data-pjax` attribute to the link so a pjax-style router can handle it. |

## Dependencies

- None.
