# Footer

## Overview

Page footer displaying tagline, copyright information, brand link, and external social/contact links.

## Examples

### Basic Usage

```tsx
<Footer />
```

### Customizing Properties

```tsx
<Footer
    copyrightYear={2026}
    brandName="Makelier"
    brandUrl="https://makelier.com"
    contactEmail="mailto:alex@example.com"
/>
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `footerTagline` | `string` | `'A web creation toolkit for developers'` | - | Footer tagline. |
| `copyrightYear` | `number` | `2026` | - | Copyright year. |
| `brandName` | `string` | `'Makelier'` | - | Footer brand name. |
| `brandUrl` | `string` | `'https://makelier.com'` | - | Footer brand URL. |
| `githubUrl` | `string` | `'#'` | - | GitHub profile URL. |
| `linkedinUrl` | `string` | `'#'` | - | LinkedIn profile URL. |
| `contactEmail` | `string` | `'mailto:hello@example.com'` | - | Contact email URL. |
| `footerGithubLabel` | `string` | `'GitHub ↗'` | - | GitHub link label. |
| `footerLinkedinLabel` | `string` | `'LinkedIn ↗'` | - | LinkedIn link label. |
| `footerEmailLabel` | `string` | `'Email ↗'` | - | Email link label. |
