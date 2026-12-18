# Jack (`@jack__344`) — Personal Social Link Website

A responsive personal link-in-bio site with a glass profile card, URL sharing, a QR code, a visitor counter, and an animated black hole backdrop.

## Animated Black Hole

`src/components/BlackHoleBackground.tsx` runs a procedural WebGL scene behind the page. The renderer looks up curved light paths around a non-rotating black hole, creating a dark shadow, bent images of the glowing accretion disk, and distorted starlight. Orbital gas and dust move at different speeds without downloading any graphics assets.

Rendering is capped and drops in resolution when frames are slow. Devices that cannot sustain WebGL use an animated Canvas 2D rendering of the same scene. Both renderers pause in hidden tabs and show a still frame for reduced motion.

## Quick Customization

- **On the Live Page**:
  - Click the **profile picture** to upload and preview a new avatar right in your browser.
  - Click **Jack** (or the subtle pencil icon on hover) to edit the display name inline.
- **Permanent Customization for Deployment**:
  - Replace `src/assets/avatar.jpg` with your own square photo.
  - Edit `src/config/profile.ts` to update `displayName`, `username`, `description`, or `socialLinks`.

## Included Social Links

- **Telegram**: [`@fightdream99`](https://t.me/fightdream99)
- **TikTok**: [`@jack__344`](https://www.tiktok.com/@jack__344?_r=1&_t=ZS-9CGeU1AEW81)
- **Telegram group**: [Join my Telegram group](https://t.me/predictfootballbydream)

## Build & GitHub Pages Deployment

```bash
npm install
npm run build
```

Running `npm run build` generates a self-contained `dist/index.html` file with all styles, scripts, shaders, and images bundled cleanly—ready to upload directly to GitHub Pages with zero broken asset paths.
