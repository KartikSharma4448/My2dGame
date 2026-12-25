const http = require('http');
const path = require('path');
const express = require('express');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

const app = express();

// Health check for Render
app.get('/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
});

// Serve frontend static files
app.use(express.static(FRONTEND_DIR, {
    etag: true,
    maxAge: '1h',
    setHeaders(res, filePath) {
        if (filePath.endsWith('.html') || filePath.endsWith('.js') || filePath.endsWith('.css')) {
            res.setHeader('Cache-Control', 'no-cache');
        }
    },
}));

app.get('*', (_req, res) => {
    res.sendFile(path.join(FRONTEND_DIR, 'index.html'));
});

const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Active multiplayer rooms: code -> { host: ws, guest: ws | null }
const rooms = new Map();

function generateCode() {
    let code;
    do {
        code = String(Math.floor(1000 + Math.random() * 9000));
    } while (rooms.has(code));
    return code;
}

function sendJSON(ws, payload) {
    if (ws && ws.readyState === 1) {
        ws.send(JSON.stringify(payload));
    }
}

wss.on('connection', (ws) => {
    ws.isAlive = true;
    ws.roomCode = null;
    ws.role = null;

    ws.on('pong', () => {
        ws.isAlive = true;
    });

    ws.on('message', (raw) => {
        let msg;
        try {
            msg = JSON.parse(raw.toString());
        } catch {
            return;
        }
        if (!msg || typeof msg !== 'object') return;

        if (msg.type === 'create_room') {
            cleanupClient(ws);
            const code = generateCode();
            rooms.set(code, { host: ws, guest: null });
            ws.roomCode = code;
            ws.role = 'host';
            sendJSON(ws, { type: 'room_created', code: `SF-${code}` });
            return;
        }

        if (msg.type === 'join_room') {
            cleanupClient(ws);
            const code = String(msg.code || '').replace(/\D/g, '').slice(0, 4);
            const room = rooms.get(code);
            if (!room) {
                sendJSON(ws, { type: 'error', message: `Room SF-${code} not found!` });
                return;
            }
            if (room.guest && room.guest.readyState === 1) {
                sendJSON(ws, { type: 'error', message: `Room SF-${code} is already full!` });
                return;
            }
            room.guest = ws;
            ws.roomCode = code;
            ws.role = 'guest';
            sendJSON(ws, { type: 'joined', code: `SF-${code}` });
            sendJSON(room.host, { type: 'peer_joined', code: `SF-${code}` });
            return;
        }

        // Relay gameplay messages (input, state, hit, pick, start, rematch)
        const room = ws.roomCode ? rooms.get(ws.roomCode) : null;
        if (!room) return;
        const target = ws.role === 'host' ? room.guest : room.host;
        if (target && target.readyState === 1) {
            target.send(raw.toString());
        }
    });

    ws.on('close', () => cleanupClient(ws));
    ws.on('error', () => cleanupClient(ws));
});

function cleanupClient(ws) {
    if (!ws.roomCode) return;
    const room = rooms.get(ws.roomCode);
    if (room) {
        const other = ws.role === 'host' ? room.guest : room.host;
        if (other && other.readyState === 1) {
            sendJSON(other, { type: 'peer_left' });
        }
        if (ws.role === 'host') {
            rooms.delete(ws.roomCode);
        } else {
            room.guest = null;
        }
    }
    ws.roomCode = null;
    ws.role = null;
}

// Keep WebSocket connections alive on Render's proxy
const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
        if (!ws.isAlive) {
            ws.terminate();
            continue;
        }
        ws.isAlive = false;
        ws.ping();
    }
}, 15000);

wss.on('close', () => clearInterval(heartbeat));

server.listen(PORT, () => {
    console.log(`[StickMan Fighter] Server running on port ${PORT}`);
});
