# Hero

## Overview

Landing hero section featuring the interactive profile summary card, key metrics, availability status, headline, CTA buttons, and discipline badges.

## Examples

### Basic Usage

```tsx
<Hero />
```

### Customizing Properties

```tsx
<Hero
    profileName="Alex Morgan"
    profileRole="Product Designer & Developer"
    heroTitle="I create digital"
    heroTitleAccent="experiences."
    experienceYears={10}
/>
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `profileCode` | `string` | `'PROFILE / 001'` | - | Profile card reference label. |
| `profileBadge` | `string` | `'CREATIVE MIND'` | - | Profile card badge. |
| `profileInitials` | `string` | `'AM'` | - | Initials displayed in the profile avatar. |
| `profileName` | `string` | `'Freelancer'` | - | Profile name. |
| `profileRole` | `string` | `'Creative Developer & UI Engineer'` | - | Profile role. |
| `experienceYears` | `number` | `8` | - | Years of experience statistic. |
| `projectsCount` | `number` | `42` | - | Projects statistic. |
| `clientsCount` | `number` | `18` | - | Clients statistic. |
| `experienceLabel` | `string` | `'YEARS EXP.'` | - | Experience statistic label. |
| `projectsStatLabel` | `string` | `'PROJECTS'` | - | Projects statistic label. |
| `clientsStatLabel` | `string` | `'CLIENTS'` | - | Clients statistic label. |
| `availabilityText` | `string` | `'AVAILABLE FOR SELECT PROJECTS'` | - | Availability badge text. |
| `heroEyebrow` | `string` | `"Hello, I'm Freelancer"` | - | Hero eyebrow text. |
| `heroTitle` | `string` | `'I build digital'` | - | Hero heading first line. |
| `heroTitleAccent` | `string` | `'experiences.'` | - | Hero heading accent line. |
| `heroDescription` | `string` | `'Creative developer and UI engineer...'` | - | Hero description. |
| `primaryButtonLabel` | `string` | `'Explore My Work'` | - | Primary hero button label. |
| `primaryButtonUrl` | `string` | `'#projects'` | - | Primary hero button URL. |
| `secondaryButtonLabel` | `string` | `'More About Me'` | - | Secondary hero button label. |
| `secondaryButtonUrl` | `string` | `'#about'` | - | Secondary hero button URL. |
| `avatarLabel1` | `string` | `'UI'` | - | First small skill badge. |
| `avatarLabel2` | `string` | `'UX'` | - | Second small skill badge. |
| `avatarLabel3` | `string` | `'DEV'` | - | Third small skill badge. |
| `locationCaption` | `string` | `'Design-minded developer'` | - | Location caption. |
| `locationText` | `string` | `'Based in London, UK'` | - | Location text. |
