/**
 * P2PManager — Fast WebSocket Multiplayer (on Render/Node backend)
 * with automatic PeerJS WebRTC fallback for static hosts.
 */
const PEER_CONFIG = {
    debug: 1,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun.cloudflare.com:3478' },
        ],
    },
};

export default class P2PManager {
    constructor() {
        this.transport = null; // 'ws' | 'peerjs'
        this.ws = null;
        this.peer = null;
        this.conn = null;
        this.role = null; // 'host' | 'guest' | null
        this.roomCode = '';
        this.connected = false;

        this.onStatus = null;
        this.onConnected = null;
        this.onStartMatch = null;
        this.onDisconnected = null;
        this.onStateSnapshot = null;
        this.onHitEvent = null;
        this.onPick = null;
        this.onRematch = null;

        this._remoteDown = {};
        this._remotePressed = new Set();
        this._prevRemoteDown = {};
        this._lastSentKey = '';
        this._sendTick = 0;
    }

    getRemoteInputAdapter() {
        const self = this;
        return {
            isDown(action) { return !!self._remoteDown[action]; },
            justPressed(action) { return self._remotePressed.has(action); },
            update() { self._remotePressed.clear(); },
        };
    }

    async _tryWebSocket() {
        if (!location.host) return null;
        try {
            const res = await fetch('/health', { cache: 'no-store' });
            if (!res.ok) return null;
        } catch {
            return null;
        }

        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        return new Promise((resolve) => {
            const ws = new WebSocket(`${proto}//${location.host}`);
            const timer = setTimeout(() => {
                try { ws.close(); } catch { /* ignore */ }
                resolve(null);
            }, 3000);
            ws.onopen = () => { clearTimeout(timer); resolve(ws); };
            ws.onerror = () => { clearTimeout(timer); resolve(null); };
        });
    }

    _handleMessage(data) {
        if (!data || typeof data !== 'object' || data.type === 'ping') return;
        if (data.type === 'input' && this.role === 'host') {
            const next = data.down || {};
            for (const act of Object.keys(next)) {
                if (next[act] && !this._prevRemoteDown[act]) {
                    this._remotePressed.add(act);
                }
            }
            if (Array.isArray(data.pressed)) {
                for (const act of data.pressed) {
                    this._remotePressed.add(act);
                }
            }
            this._prevRemoteDown = { ...next };
            this._remoteDown = next;
        } else if (data.type === 'start' && this.role === 'guest') {
            this.onStartMatch?.(data);
        } else if (data.type === 'state' && this.role === 'guest') {
            this.onStateSnapshot?.(data);
        } else if (data.type === 'hit' && this.role === 'guest') {
            this.onHitEvent?.(data);
        } else if (data.type === 'pick' && this.role === 'host') {
            this.onPick?.(data.charId);
        } else if (data.type === 'rematch') {
            this.onRematch?.();
        }
    }

    _send(payload) {
        if (this.transport === 'ws' && this.ws?.readyState === 1) {
            this.ws.send(JSON.stringify(payload));
        } else if (this.transport === 'peerjs' && this.conn?.open) {
            this.conn.send(payload);
        }
    }

    async hostRoom(onStatus) {
        this.disconnect();
        this.role = 'host';
        this.onStatus = onStatus;
        onStatus?.('Creating room...');

        const ws = await this._tryWebSocket();
        if (ws) {
            this.transport = 'ws';
            this.ws = ws;
            return new Promise((resolve, reject) => {
                ws.onmessage = (e) => {
                    let msg;
                    try { msg = JSON.parse(e.data); } catch { return; }
                    if (msg.type === 'room_created') {
                        this.roomCode = msg.code;
                        onStatus?.(`Room Ready: ${msg.code} — Share with friend!`);
                        resolve(msg.code);
                    } else if (msg.type === 'peer_joined') {
                        this.connected = true;
                        onStatus?.(`Connected! (${this.roomCode})`);
                        this.onConnected?.('host');
                    } else if (msg.type === 'peer_left') {
                        this.connected = false;
                        onStatus?.('Friend disconnected.');
                        this.onDisconnected?.();
                    } else {
                        this._handleMessage(msg);
                    }
                };
                ws.onclose = () => {
                    this.connected = false;
                    onStatus?.('Disconnected from server.');
                };
                ws.onerror = (err) => reject(err);
                ws.send(JSON.stringify({ type: 'create_room' }));
            });
        }

        // Fallback: PeerJS WebRTC on static hosting
        this.transport = 'peerjs';
        await this._ensurePeerJS();
        const code = String(Math.floor(1000 + Math.random() * 9000));
        this.roomCode = `SF-${code}`;
        return new Promise((resolve, reject) => {
            this.peer = new window.Peer(`stickman-${code}`, PEER_CONFIG);
            this.peer.on('open', () => {
                onStatus?.(`Room Ready: ${this.roomCode} — Keep tab open!`);
                resolve(this.roomCode);
            });
            this.peer.on('connection', conn => {
                this.conn = conn;
                this._bindPeerConn(conn);
            });
            this.peer.on('error', err => {
                onStatus?.(`Host error: ${err.type || err.message}`);
                reject(err);
            });
        });
    }

    async joinRoom(rawCode, onStatus) {
        this.disconnect();
        this.role = 'guest';
        this.onStatus = onStatus;
        const digits = rawCode.replace(/\D/g, '').slice(0, 4);
        if (digits.length < 4) {
            onStatus?.('Enter the 4-digit room code (e.g. 4821)');
            throw new Error('Invalid code');
        }
        this.roomCode = `SF-${digits}`;
        onStatus?.(`Connecting to ${this.roomCode}...`);

        const ws = await this._tryWebSocket();
        if (ws) {
            this.transport = 'ws';
            this.ws = ws;
            return new Promise((resolve, reject) => {
                ws.onmessage = (e) => {
                    let msg;
                    try { msg = JSON.parse(e.data); } catch { return; }
                    if (msg.type === 'joined') {
                        this.connected = true;
                        onStatus?.(`Connected! (${this.roomCode})`);
                        this.onConnected?.('guest');
                        resolve();
                    } else if (msg.type === 'error') {
                        onStatus?.(msg.message);
                        reject(new Error(msg.message));
                    } else if (msg.type === 'peer_left') {
                        this.connected = false;
                        onStatus?.('Host disconnected.');
                        this.onDisconnected?.();
                    } else {
                        this._handleMessage(msg);
                    }
                };
                ws.onclose = () => {
                    this.connected = false;
                    onStatus?.('Disconnected from server.');
                };
                ws.send(JSON.stringify({ type: 'join_room', code: digits }));
            });
        }

        // Fallback: PeerJS WebRTC on static hosting
        this.transport = 'peerjs';
        await this._ensurePeerJS();
        return new Promise((resolve, reject) => {
            this.peer = new window.Peer(PEER_CONFIG);
            this.peer.on('open', () => {
                const conn = this.peer.connect(`stickman-${digits}`, { reliable: true });
                this.conn = conn;
                this._bindPeerConn(conn);
                resolve();
            });
            this.peer.on('error', err => {
                const msg = err.type === 'peer-unavailable'
                    ? `Room ${this.roomCode} not found!`
                    : `Connect failed: ${err.type || err.message}`;
                onStatus?.(msg);
                reject(err);
            });
        });
    }

    _ensurePeerJS() {
        if (typeof window.Peer !== 'undefined') return Promise.resolve();
        return new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
            s.onload = () => resolve();
            s.onerror = () => reject(new Error('Failed to load PeerJS'));
            document.head.appendChild(s);
        });
    }

    _bindPeerConn(conn) {
        conn.on('open', () => {
            this.connected = true;
            this.onStatus?.(`Connected! (${this.roomCode})`);
            this.onConnected?.(this.role);
        });
        conn.on('data', data => this._handleMessage(data));
        conn.on('close', () => {
            this.connected = false;
            this.onStatus?.('Friend disconnected.');
            this.onDisconnected?.();
        });
    }

    sendStartMatch(payload) { this._send({ type: 'start', ...payload }); }
    sendPick(charId) { this._send({ type: 'pick', charId }); }
    sendHit(hitPayload) { this._send({ type: 'hit', ...hitPayload }); }
    sendRematch() { this._send({ type: 'rematch' }); }

    sendInput(inputHandler) {
        if (!this.connected) return;
        const actions = ['moveLeft', 'moveRight', 'jump', 'lightPunch', 'heavyPunch', 'sweepKick', 'block'];
        const down = {};
        const pressed = [];
        for (const a of actions) {
            down[a] = inputHandler.isDown(a);
            if (inputHandler.justPressed(a)) pressed.push(a);
        }
        const key = actions.map(a => (down[a] ? '1' : '0')).join('');
        this._sendTick++;
        if (key !== this._lastSentKey || pressed.length > 0 || this._sendTick % 6 === 0) {
            this._lastSentKey = key;
            this._send({ type: 'input', down, pressed });
        }
    }

    sendState(snapshot) { this._send({ type: 'state', ...snapshot }); }

    disconnect() {
        this.connected = false;
        this.role = null;
        this.transport = null;
        this._remoteDown = {};
        this._remotePressed.clear();
        this._prevRemoteDown = {};
        try { this.ws?.close(); } catch { /* ignore */ }
        try { this.conn?.close(); } catch { /* ignore */ }
        try { this.peer?.destroy(); } catch { /* ignore */ }
        this.ws = null;
        this.conn = null;
        this.peer = null;
    }
}
