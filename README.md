# 🚗 LIVE DRIVE - Anonymous Watch Together Web App

[![License: MIT](https://img.shields.io/badge/License-MIT-magenta.svg)](https://opensource.org/licenses/MIT)
[![Deployed on Wasmer Edge](https://img.shields.io/badge/Deployed_on-Wasmer_Edge-cyan.svg)](https://wasmer.io)
[![Front End Only](https://img.shields.io/badge/Front_End-Vite_React_HTML-39ff14.svg)](#)

**LIVE DRIVE** is a premium, fully anonymous, zero-backend real-time watch-together video application. Built entirely as a serverless client-side React app, it synchronizes video playback, volume, progress, and chat messages anonymously. It is optimized for static deployment on **Wasmer Edge** (via `wasmer.toml`) and is ready to be open-sourced on GitHub.

---

## 🛠️ Architecture & Core Mechanics

```mermaid
sequenceDiagram
    autonumber
    actor Alice as Co-Pilot Alice (Host)
    actor Bob as Co-Pilot Bob (Peer)
    participant MQTT as Public Secure Broker (EMQX/HiveMQ)

    Note over Alice, Bob: Both connect anonymously to wss://broker.emqx.io:8084/mqtt
    Alice->>MQTT: Subscribe & Publish "join" to livedrive/rooms/DRIVE-123A
    Bob->>MQTT: Subscribe & Publish "join" to livedrive/rooms/DRIVE-123A
    Alice->>MQTT: Broadcast "state_response" (current video, playhead, lock status)
    Bob->>Bob: Syncs to Alice's active playhead and source automatically
    Alice->>MQTT: Broadcasts "play" command (at 01:45)
    MQTT-->>Bob: Receives "play" event
    Bob->>Bob: Plays local player at 01:45 in sync!
```

1. **Zero-Backend PubSub Engine**:
   - Connection is established using Secure WebSockets (`wss://broker.emqx.io:8084/mqtt`) over SSL directly in the browser.
   - Distinct Rooms are created simply by subscribing to unique topics (e.g. `livedrive/rooms/<room_id>`).
   - Sync heartbeats are sent every 3 seconds, keeping track of active users, their playback progress, and play status without any servers.
   - If a peer falls out of sync by more than **2 seconds**, the engine auto-compensates to align their playhead with the room.

2. **Custom Multi-Source Player**:
   - **HLS/M3U8 Adaptive Streaming**: Native streaming using `hls.js` supporting direct movie feeds, unbanned adult live streams, and live events.
   - **YouTube Integration**: Complete synchronization via the Google YouTube Iframe Player API.
   - **Local Video Files**: Allows dragging and dropping massive local movies. Peers can load the exact same file in their browser, and play/seek will sync without uploading files to any servers.

3. **Premium driving aesthetic**:
   - Synthwave scrolling grid representing a retro driving speed visual.
   - Glassmorphic panels with blur and floating neon glowing borders.
   - High-fidelity interactive buttons, customizable nicknames, random name generators, and live chat.
   - Floating reactions: Clicking 😂, 🔥, ❤️, etc., triggers neon icons to float and burst upwards on everyone's players in real-time.

---

## 🚀 Key Features

- [x] **No Login Required**: Fully anonymous access; choose any name or randomize it using our retro name generator.
- [x] **Google Drive & Cloud Support**: Features an extraction wizard to convert shared video links into direct streamable formats.
- [x] **Host Playback Lock**: The host can lock player controls so only they can play, pause, or seek, and unlock them for a collaborative session.
- [x] **Direct Share Links**: Share a simple room link (e.g., `?room=DRIVE-XYZ`) to auto-join.
- [x] **Zero Storage Limits**: Playing local files does not upload any bytes, resolving bandwidth and storage issues.

---

## 📦 How to Run Locally

### 1. Prerequisites
Ensure you have [Node.js](https://nodejs.org/) installed (v18 or higher is recommended).

### 2. Installation
Clone this repository, navigate to the folder, and install dependencies:
```bash
npm install
```

### 3. Start Development Server
Launch the local server:
```bash
npm run dev
```
Open the output URL (usually `http://localhost:5173`) in your browser.

### 4. Compiling the Production Bundle
Compile the static web bundle:
```bash
npm run build
```
This builds the fully optimized output inside the `dist/` folder.

---

## ☁️ Deploying on Wasmer.io Edge

Since LIVE DRIVE is a fully client-side static web application, it can be hosted on **Wasmer Edge** in seconds for zero costs.

### 1. Install Wasmer CLI
```powershell
# On Windows PowerShell
iwr -useb https://github.com/wasmerio/wasmer-install/raw/master/install.ps1 | iex
```

### 2. Configure manifest
The deployment is configured in `wasmer.toml`:
```toml
[package]
name = "your-username/livedrive"
version = "0.1.0"
description = "LIVE DRIVE - Full Anonymous Real-time Watch Together Web App"
license = "MIT"

[dependencies]
"sharrattj/static-web-server" = "1"

[fs]
public = "dist"
```

### 3. Initialize & Deploy
Generate the App environment and deploy to the cloud:
```bash
# Build the project first
npm run build

# Deploy to Wasmer Edge
wasmer deploy
```

---

## 📝 GitHub Open-Source Testing & Verification Prompt (Part-by-Part)

To ensure high-grade reliability, copy and paste this complete prompt into your testing suite or AI debugger to check and verify the codebase.

```markdown
# TEST AND VERIFY PROMPT: LIVE DRIVE - Anonymous Watch Together Engine

Please verify, test, and perform a detailed quality check on the "LIVE DRIVE" repository code. Ensure that everything compiles correctly, dependencies are resolved, and synchronized features function perfectly.

---

### PART 1: STYLING & CORE DESIGN SYSTEM
1. Verify `src/index.css` for structural integrity.
2. Confirm the cyber-retro body backdrop scroll animations (`@keyframes grid-scroll`) behave smoothly.
3. Check the glassmorphic utilities (`.glass-panel`) for proper `backdrop-filter` browser fallbacks.
4. Test that Vite's default fixed-width restrictions on `#root` are overridden, allowing full-screen responsive rendering.

---

### PART 2: REAL-TIME MQTT SYNC HOOK (`useRoomSync.js`)
1. Analyze the connection schema in `useRoomSync.js`. Ensure it securely connects to `wss://broker.emqx.io:8084/mqtt` over SSL.
2. Verify heartbeat and presence tracking logic:
   - Check if the 3-second heartbeat updates the active peer lists.
   - Confirm that users who close their tabs are pruned from the list within 10 seconds.
   - Verify that the first user who enters becomes the "Host". Ensure host migrations succeed if the current host disconnects.
3. Verify that the sync command handler safely filters out local feedback loops, preventing playback toggles from creating duplicate, infinite event echoes.
4. Verify "late joiner" state synchronization:
   - When user B joins, they publish 'join'.
   - The current Host detects B's 'join' and publishes a 'state_response' containing the exact playhead, playback status, and active video source.
   - User B's hook receives 'state_response' and syncs automatically.

---

### PART 3: ADVANCED VIDEO PLAYER INTEGRATION (`CustomVideoPlayer.jsx`)
1. Analyze player router branching (HTML5 Native vs HLS vs YouTube Player API):
   - Check HLS.js setup: Confirm that it is instantiated only when `.m3u8` is fed, and is safely destroyed on source unmount.
   - Check YouTube Iframe API: Verify that the YouTube script is loaded dynamically, callbacks (`window.onYouTubeIframeAPIReady`) are cleanly handled, and player polling correctly extracts current progress.
   - Verify that standard player control buttons (Play, Pause, Progress, Volume) translate seamlessly into player-specific SDK calls.
2. Check Host Playback Lock Controls:
   - If `isLocked` is true and the user is NOT the host, confirm that seek sliders, play buttons, and keyboard commands are locked.
   - Ensure an informational padlock overlay displaying "Locked by Host" is rendered over the viewport.
3. Test Local Files Mode:
   - Verify that selecting a file executes `URL.createObjectURL` and feeds the HTML5 video element.
   - Verify that only file metadata/filenames are sent across the MQTT channel, and no massive files are uploaded.

---

### PART 4: MAIN INTERFACES & CHAT flow
1. Inspect `src/components/WelcomeScreen.jsx`:
   - Verify that clicking "Randomize" populates the nickname field with neon driving-themed aliases.
   - Ensure the "IGNITE NEW ROOM" triggers a unique ID generation (e.g., `DRIVE-XXXXX`) and loads the room instantly.
2. Inspect `src/components/Room.jsx`:
   - Check the Google Drive stream converter tutorial: Ensure link replacement directions (from `/file/d/VIDEO_ID/view` to `/uc?export=download&id=VIDEO_ID`) are clearly documented.
   - Check the chat radio widget: Confirm that new messages auto-scroll the pane to the bottom, and each user gets a custom neon sender color.
   - Verify that clicking emoji reactors publishes a reaction over MQTT and triggers a floating animation.
```
