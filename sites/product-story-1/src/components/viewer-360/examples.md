# Viewer360

## Overview

Interactive 360-degree Three.js 3D skateboard showcase supporting drag orbit rotation, auto-spin toggle, quick camera presets, custom `.glb`/`.gltf` model URLs, and custom deck/grip/carbon texture URLs.

## Examples

### Basic Usage

```tsx
<Viewer360
    modelUrl=""
    useDemoGlb={false}
    deckTexture="./assets/3d/demo-deck-graphic.png"
    gripTexture="./assets/3d/demo-grip-tape.png"
    carbonTexture="./assets/3d/demo-carbon-map.png"
/>
```

## API Reference

| Property | Type | Default | Required | Description |
|---|---|---|---|---|
| `sectionId` | `string` | `'sec-3d-viewer'` | - | Section DOM id. |
| `eyebrow` | `string` | `'02 // 360° INTERACTIVE RIG'` | - | Section eyebrow label. |
| `heading` | `string` | `'Inspect KINETIC-01 in 360° 3D'` | - | Section main heading. |
| `description` | `string` | `'Drag to orbit around the deck, trucks, and urethane wheels, or toggle auto-rotation and quick camera angles.'` | - | Section description copy. |
| `demoGlbUrl` | `string` | `'./assets/3d/demo-skateboard.glb'` | - | Fallback demo GLB model URL. |
| `modelUrl` | `string` | `''` | - | External `.glb` or `.gltf` model URL. |
| `deckTexture` | `string` | `'./assets/3d/demo-deck-graphic.png'` | - | Deck graphic image texture URL. |
| `gripTexture` | `string` | `'./assets/3d/demo-grip-tape.png'` | - | Grip tape texture image URL. |
| `carbonTexture` | `string` | `'./assets/3d/demo-carbon-map.png'` | - | Carbon fiber accent texture URL. |
| `useDemoGlb` | `boolean` | `false` | - | Load bundled `./assets/3d/demo-skateboard.glb` when `modelUrl` is empty. |
| `yawLabel` | `string` | `'YAW:'` | - | Yaw readout label. |
| `initialYaw` | `string` | `'0°'` | - | Initial yaw readout text. |
| `pitchLabel` | `string` | `'PITCH:'` | - | Pitch readout label. |
| `initialPitch` | `string` | `'18°'` | - | Initial pitch readout text. |
| `orbitHint` | `string` | `'DRAG TO ORBIT 360°'` | - | Top-right interaction hint text. |
| `cameraPresets` | `CameraPresetItem[]` | `[{ preset: 'hero', label: '3/4 Hero' }, ...]` | - | Camera angle preset buttons (`preset`, `label`). |
| `defaultActivePresetIndex` | `number` | `0` | - | Initially highlighted preset button index in `cameraPresets`. |
| `autoSpinOnLabel` | `string` | `'Auto-Spin: ON'` | - | Auto-spin button label. |
| `autoSpinDefaultPressed` | `boolean` | `true` | - | Initial `aria-pressed` state for auto-spin button. |


## Dependencies

- [three](https://threejs.org/) - `^0.177.0` (`three` and `three/examples/jsm/loaders/GLTFLoader.js`)
