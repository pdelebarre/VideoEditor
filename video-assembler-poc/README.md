# Video Assembler PoC

Proof-of-concept Electron + React + TypeScript desktop app that:

- Lets you drop 2 video files into a window.
- Choose a transition type and duration.
- Select an output folder.
- Assembles the two videos with a transition using FFmpeg.
- Shows progress and lets you open the result.

## Requirements

- Node.js 18+
- FFmpeg and FFprobe installed and on your PATH  
  - macOS: `brew install ffmpeg`  
  - Windows: install via e.g. gyan.dev FFmpeg builds and add to PATH

## Setup

```bash
cd video-assembler-poc
npm install
```

## Run in development

```bash
npm run electron:dev
```

This will:

- Build the React frontend with Vite.
- Launch Electron with the dev server.
- Open DevTools automatically.

## Build distributable app

```bash
npm run electron:build
```

Outputs will be in `dist-electron/`:

- macOS: `.dmg` installer
- Windows: `.exe` installer (NSIS)

## Architecture

- `electron/main.js`: Electron main process, IPC handlers, FFmpeg orchestration.
- `electron/preload.js`: Exposes a safe API to the renderer.
- `src/App.tsx`: React UI (drop zone, controls, progress).
- FFmpeg is called internally; no command line for the user.

## Next steps

### 1. Get the PoC running locally

1. Install dependencies:
   ```bash
   cd video-assembler-poc
   npm install
   ```
2. Install FFmpeg:
   - macOS: `brew install ffmpeg`
   - Windows: download a build (e.g. from gyan.dev) and add `bin` to your PATH.
3. Run:
   ```bash
   npm run electron:dev
   ```
4. In the app:
   - Drop 2 video files (e.g. MP4).
   - Choose transition type and duration.
   - Pick an output folder.
   - Click **Assemble** and wait for progress to complete.
   - Click **Open in player** to verify the result.

### 2. Stabilize and harden

- Add better error messages (e.g. unsupported codecs, missing FFmpeg).
- Validate video compatibility (resolution, codec) and auto-scale if needed.
- Add a simple settings panel (default output folder, default transition).

### 3. Extend functionality

Possible extensions:

- More transition types (fade, wipe, slide).
- Support for more than 2 videos (simple timeline).
- Auto-trim silence/black at start/end.
- AI-assisted features (optional):
  - Infer logical order from filenames/metadata.
  - Suggest transition duration based on content type.
  - Detect best cut point using scene/audio analysis.

### 4. Package and share

- Test `npm run electron:build` on both Mac and Windows.
- Share the installers with a small group for feedback.
- Iterate on UX based on real usage.

## License

MIT
