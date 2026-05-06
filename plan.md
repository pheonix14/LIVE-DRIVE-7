# Implementation Plan: LIVE DRIVE (Watch Together App)

LIVE DRIVE is a premium, fully anonymous, zero-backend, client-side real-time "watch together" web application designed for seamless video streaming synchronization. It is optimized for static deployment on **Wasmer Edge** and is ready for open-sourcing on GitHub.

---

## 🛠️ Architecture & Core Mechanisms

1. **Zero-Backend Real-Time Sync**:
   - Connection via public MQTT-over-WebSockets brokers (e.g., `broker.hivemq.com` or `broker.emqx.io` over port `443` or `8084` SSL).
   - Dynamic room creation using unique Topic channels (e.g., `livedrive/rooms/<room_id>`).
   - Sync messages for **play**, **pause**, **seek**, **chat messages**, **user list changes**, and **instant emoji reactions**.
   - Host locking feature to let room creators control the playback exclusively.

2. **Advanced Multi-Source Video Player**:
   - Native HTML5 video player with custom-designed premium controls.
   - `hls.js` integration to support `.m3u8` streams (enables live feeds, IPTV, unrestricted streaming links, movies).
   - YouTube iframe api player wrapper supporting play/pause/seek synchronization.
   - Local file player via `URL.createObjectURL` where users can load local files and watch together without uploading them to a server.
   - Comprehensive source extractor guide for Google Drive, Vimeo, and direct stream links.

3. **Premium Cyberpunk / Neon Driving Aesthetic**:
   - Deep dark mode palette with glowing neons (electric blue, radioactive green, magenta pink).
   - Starry night highway animations, glowing glassmorphic panels, and smooth transitions.
   - Fully customizable names, room creation, and sharing.

---

## 📋 Implementation Checklist

- [x] **Phase 1: Project Setup & Wasmer Config**
  - [x] Create `wasmer.toml` for static web hosting.
  - [x] Configure `vite.config.js` and structure folders.
- [x] **Phase 2: Base Styles & Custom Theme**
  - [x] Design and implement complete modern cyberpunk CSS styles in `src/index.css`.
  - [x] Create utility classes for glassmorphism, neon text, glow borders, and canvas animations.
- [x] **Phase 3: Real-Time Sync Hook (`useRoomSync.js`)**
  - [x] Write MQTT client logic to connect anonymously to public secure brokers.
  - [x] Implement sync algorithms: handle late-joins, lag thresholds (auto-seek if >2 seconds out of sync), and heartbeat signals for active users.
- [x] **Phase 4: Multi-Source Custom Player (`CustomVideoPlayer.jsx`)**
  - [x] Build premium player wrapper supporting HTML5 video, custom controls, and keybinds.
  - [x] Integrate HLS.js streaming capabilities.
  - [x] Implement YouTube API integration.
  - [x] Support local file selection and share sync instructions.
- [x] **Phase 5: Landing & Room Interfaces**
  - [x] Design the driving-themed `WelcomeScreen.jsx` with a username generator and quick-join fields.
  - [x] Create the central `Room.jsx` containing:
    - Custom Player with Sync Panel
    - Real-time chat & user lists
    - Interactive emoji-reaction canvas/burst system
    - Google Drive and Stream URL Guide drawer
- [x] **Phase 6: Integration, Build, and Open-Source Prep**
  - [x] Wire everything up in `src/App.jsx`.
  - [x] Run build and test execution.
  - [x] Generate detailed `README.md` and complete open-source prompts for GitHub.
