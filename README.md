# StickMan Fighter — Arcade Edition

A 60 FPS 2D HTML5 Canvas fighting game with **7 playable fighters**, custom special powers, Tekken-style character selection, **WebSocket Online Multiplayer**, 2P Local mode, 3 arenas, and mobile touch + fullscreen support.

**Created & Copyright © 2026 Kartik Sharma**

---

## Project Structure

```text
Game2D/
├── backend/               # Node.js Express + WebSocket (ws) multiplayer server
│   ├── package.json
│   └── server.js
├── frontend/              # HTML5 Canvas 60 FPS game client
│   ├── ai/                # CPU opponent AI
│   ├── assets/            # Sprites, avatars, audio SFX & BGM
│   ├── configs/           # Fighters, arenas, mechanics, setup
│   ├── core/              # GameLoop (60Hz), EventBus, StateMachine
│   ├── entities/          # Fighter & Hitbox physics
│   ├── input/             # Keyboard (1P/2P) & mobile touch
│   ├── mechanics/         # Devil Laser, Lightning, Money Rain, Combo Popup
│   ├── net/               # WebSocket + PeerJS fallback multiplayer client
│   ├── render/            # Canvas renderer, HUD, CRT, overlays
│   ├── systems/           # Combat & Match systems
│   ├── ui/                # Tekken-style Character Select, Lobby, Settings
│   ├── index.html
│   ├── main.js
│   └── style.css
├── package.json
└── render.yaml            # 1-click Render Web Service blueprint
```

---

## Deploy on Render.com (Recommended for Fast Online Multiplayer)

1. Push this repo to GitHub.
2. On [Render.com](https://render.com), click **New → Web Service** and connect your GitHub repo.
3. Render auto-detects `render.yaml` (or use):
   - **Build Command**: `npm install --prefix backend`
   - **Start Command**: `node backend/server.js`
   - **Health Check Path**: `/health`
4. Click **Deploy** — both the game frontend and the fast WebSocket multiplayer server run on the same URL!

---

## Run Locally

```sh
npm install --prefix backend
npm start
```

Open **http://localhost:3000** in your browser.

---

## License

MIT License — Copyright (c) 2026 **Kartik Sharma**. See [LICENSE](LICENSE).
