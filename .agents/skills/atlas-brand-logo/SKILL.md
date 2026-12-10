# Atlas brand logo

Use this skill when adding or updating the Atlas logo anywhere in the app (shell, login, empty states, marketing pages, favicon/app icons).

## Asset

- Source file: `public/brand/atlas-logo.jpg` (the selected Atlas mark, square).
- Keep this file as the canonical logo asset. Do not replace it with generated gradients, glows, or recolored variants.
- When a new logo is provided, overwrite `public/brand/atlas-logo.jpg` (or add a versioned file next to it) and update the references below.

## How to use it in UI

Use the image as a plain mark. Do not wrap it in gradient tiles, colored shadows, or glow effects.

```jsx
<img
  src="/brand/atlas-logo.jpg"
  alt="Atlas"
  className="h-9 w-9 rounded-lg object-cover"
  draggable="false"
/>
```

### Placement rules

- **App shell (sidebar / mobile header / loading):** use the shared `Brand` component in `src/App.jsx`. Do not duplicate logo markup.
- **Login / auth screens:** use the same mark size and pairing as the shell (`mark + "Atlas"` wordmark) unless the layout is a centered hero; then the mark may be 40-48px.
- **Other views:** prefer the wordmark text only when the shell already shows the logo. Add the image mark only when a view is standalone (landing, export, email/preview).

### Sizing

- `32px` (`h-8 w-8`): compact/mobile header, dense UI.
- `36px` (`h-9 w-9`): default shell/login mark.
- `40-48px` (`h-10` to `h-12`): standalone hero or loading.
- Keep it square. Use `rounded-lg` (8-10px radius) to match control radius; do not make it a circle or pill.
- Always set explicit `width/height` via classes to prevent layout shift.

### Color and contrast

- The logo sits on warm graphite surfaces (`#141312` / `#1d1b1a` / `#242220`). It must remain clearly visible without added effects.
- If placing on a lighter surface, add a subtle hairline container: `border border-[#141312]/10 bg-[#141312]`.
- Do not add drop shadows, outer glows, blur, or gradient overlays.
- Pair with the wordmark in plain text: `Atlas` (`DM Sans`, 600, `#e6e2dd`, slight tracking). No gradient text.

### Accessibility

- Decorative next to the "Atlas" wordmark: `alt=""` and keep the wordmark visible.
- Standalone mark (no visible wordmark): `alt="Atlas"`.
- Add `draggable="false"` for UI chrome.

## Favicon / app icons

- Browser tab / apple touch icon: reference `/brand/atlas-logo.jpg` in `index.html` (or a dedicated sized PNG if added later).
- PWA manifest icons (`public/icon-192.svg`, `public/icon-512.svg`) should match the sober graphite brand (no cyan/blue glow gradients). Update `public/manifest.webmanifest` theme/background colors to `#141312` when the brand palette changes.
- When replacing icons, verify `index.html` (`link rel="icon"`, `apple-touch-icon`, `theme-color`) and `public/manifest.webmanifest` stay in sync.

## Checklist

- [ ] Logo file exists at `public/brand/atlas-logo.jpg`.
- [ ] `Brand` component uses the image (no gradient "A" tile).
- [ ] Login/standalone screens use the same mark sizing.
- [ ] No glow, shadow, or gradient added around the logo.
- [ ] Contrast is clear on dark graphite background.
- [ ] Favicon/apple-touch-icon/manifest colors match the current brand.
- [ ] Looks correct at 32px and 36px on mobile and desktop.
