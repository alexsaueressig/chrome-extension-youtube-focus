# YouTube Focus

A lightweight Manifest V3 Chrome extension that automatically expands the YouTube video player edge-to-edge over the entire browser viewport after 10 seconds of inactivity while a video is playing.

## Features

- **Automatic Focus Mode**: Expands the YouTube watch player to `100vw × 100vh` (`position: fixed`) above the sidebar, top bar, comments, and scrollbars once you are idle for 10 seconds.
- **Playing-only**: Activates only while the video is actively playing; pausing or ending the video immediately restores the normal layout.
- **Instant exit**: Move the mouse, scroll, click, or press any key to return to the regular YouTube interface.
- **Non-intrusive**: Will not activate while typing in search or comments, in native fullscreen, in Picture-in-Picture, or in Miniplayer mode.
- **Configurable popup**: Click the toolbar icon to toggle Focus Mode on/off or customize the idle delay.

## Installation (Unpacked)

1. Clone or download this repository.
2. Open `chrome://extensions/` in Chrome.
3. Enable **Developer mode** (top right).
4. Click **Load unpacked** and select this folder.
5. Open or reload any YouTube watch page, play a video, and stay idle for 10 seconds.

## Files

- `manifest.json` — Extension manifest (MV3)
- `content.js` — Idle detection, playback monitoring, and SPA navigation handling
- `focus.css` — Full-viewport edge-to-edge player overlay styles
- `popup.html` / `popup.css` / `popup.js` — Toolbar popup settings UI
- `icons/` — Extension icons (16px, 48px, 128px)
