# Contact

## Overview

Call-to-action contact banner inviting inquiries and linking directly to an email address.

## Examples

### Basic Usage

```tsx
<Contact />
```

### Customizing Properties

```tsx
<Contact
    contactTitle="Let's build together"
    contactButtonLabel="Send Email"
    contactEmail="mailto:alex@example.com"
/>
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `contactEyebrow` | `string` | `'05 / Get In Touch'` | - | Contact section eyebrow. |
| `contactTitle` | `string` | `'Have a project in mind?'` | - | Contact section title. |
| `contactDescription` | `string` | `"I'm always open to discussing new ideas..."` | - | Contact section description. |
| `contactButtonLabel` | `string` | `'Say Hello'` | - | Contact button label. |
| `contactEmail` | `string` | `'mailto:hello@example.com'` | - | Contact email URL. |
