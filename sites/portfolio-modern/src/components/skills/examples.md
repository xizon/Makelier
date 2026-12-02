# Skills

## Overview

Skills section displaying grouped capability tags for frontend development and design.

## Examples

### Basic Usage

```tsx
<Skills />
```

### Customizing Properties

```tsx
<Skills
    frontendSkills={['React', 'TypeScript', 'Tailwind CSS']}
    designSkills={['Figma', 'Design Systems']}
/>
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `skillsEyebrow` | `string` | `'04 / My Toolkit'` | - | Skills section eyebrow. |
| `skillsTitle` | `string` | `'Skills'` | - | Skills section title. |
| `skillsDescription` | `string` | `'A combination of creative thinking...'` | - | Skills section description. |
| `frontendSkillsTitle` | `string` | `'Frontend'` | - | Frontend skills group title. |
| `frontendSkills` | `string[]` | `['HTML / CSS', 'JavaScript', 'TypeScript', 'React', 'Next.js']` | - | Frontend skills list. |
| `designSkillsTitle` | `string` | `'Design'` | - | Design skills group title. |
| `designSkills` | `string[]` | `['UI / UX', 'Figma', 'Prototyping', 'Design Systems']` | - | Design skills list. |
