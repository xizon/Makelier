# Navigation

## Overview

Sticky top navigation bar combining the site logo and primary menu with configurable theme, logo link, and navigation items.

## Examples

### Basic Usage

```tsx
<Navigation />
```

### Customizing Properties

```tsx
<Navigation
    navTheme="dark"
    logoLink="/"
    navLinks={[
        { href: '#home', page: 'home', label: 'Home' },
        { href: '#projects', page: 'projects', label: 'Projects' },
        { href: '#contact', page: 'contact', label: 'Contact' },
    ]}
/>
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `navTheme` | `'light' \| 'dark'` | `'light'` | - | Navigation colour theme. |
| `logoLink` | `string` | `'./home.html'` | - | Logo destination URL. |
| `navLinks` | `Array<{ href: string; page: string; label: string }>` | `[{ href: '#home', page: 'home', label: 'Home' }, ...]` | - | Navigation links. |


## Dependencies

- `primary-menu` site component
- `logo` site component
