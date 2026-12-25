/**
 * P2PManager — WebRTC Peer-to-Peer Multiplayer via PeerJS (zero backend needed).
 */
const PEER_CONFIG = {
    debug: 1,
    config: {
        iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
            { urls: 'stun:stun2.l.google.com:19302' },
            { urls: 'stun:stun.cloudflare.com:3478' },
        ],
    },
};

export default class P2PManager {
    constructor() {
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
        this._pingTimer = null;
        this._connectTimeout = null;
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

    async hostRoom(onStatus) {
        this.disconnect();
        this.role = 'host';
        this.onStatus = onStatus;
        const code = String(Math.floor(1000 + Math.random() * 9000));
        this.roomCode = `SF-${code}`;
        onStatus?.(`Creating room ${this.roomCode}...`);

        await this._ensurePeerJS();
        return new Promise((resolve, reject) => {
            this.peer = new window.Peer(`stickman-${code}`, PEER_CONFIG);
            this.peer.on('open', () => {
                onStatus?.(`Room Ready: ${this.roomCode} — Keep this tab open & share code!`);
                resolve(this.roomCode);
            });
            this.peer.on('connection', conn => {
                this.conn = conn;
                this._bindConn(conn);
            });
            this.peer.on('disconnected', () => {
                if (!this.peer?.destroyed) this.peer?.reconnect();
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

        await this._ensurePeerJS();
        return new Promise((resolve, reject) => {
            this.peer = new window.Peer(PEER_CONFIG);
            this.peer.on('open', () => {
                const conn = this.peer.connect(`stickman-${digits}`, { reliable: true });
                this.conn = conn;
                this._bindConn(conn);
                clearTimeout(this._connectTimeout);
                this._connectTimeout = setTimeout(() => {
                    if (!this.connected) {
                        onStatus?.(`Timeout: Ask Host to keep ${this.roomCode} open & retry!`);
                    }
                }, 10000);
                resolve();
            });
            this.peer.on('error', err => {
                clearTimeout(this._connectTimeout);
                const msg = err.type === 'peer-unavailable'
                    ? `Room ${this.roomCode} not found! Ask friend to Create Room first.`
                    : `Connect failed: ${err.type || err.message}`;
                onStatus?.(msg);
                reject(err);
            });
        });
    }

    _bindConn(conn) {
        conn.on('open', () => {
            clearTimeout(this._connectTimeout);
            this.connected = true;
            this.onStatus?.(`Connected! (${this.roomCode})`);
            this.onConnected?.(this.role);
            clearInterval(this._pingTimer);
            this._pingTimer = setInterval(() => {
                if (this.conn?.open) this.conn.send({ type: 'ping' });
            }, 4000);
        });
        conn.on('data', data => {
            if (!data || typeof data !== 'object' || data.type === 'ping') return;
            if (data.type === 'input' && this.role === 'host') {
                const next = data.down || {};
                for (const act of Object.keys(next)) {
                    if (next[act] && !this._prevRemoteDown[act]) {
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
        });
        conn.on('close', () => {
            clearInterval(this._pingTimer);
            this.connected = false;
            this.onStatus?.('Friend disconnected.');
            this.onDisconnected?.();
        });
    }

    sendStartMatch(payload) {
        if (this.conn?.open) this.conn.send({ type: 'start', ...payload });
    }

    sendPick(charId) {
        if (this.conn?.open) this.conn.send({ type: 'pick', charId });
    }

    sendHit(hitPayload) {
        if (this.conn?.open) this.conn.send({ type: 'hit', ...hitPayload });
    }

    sendRematch() {
        if (this.conn?.open) this.conn.send({ type: 'rematch' });
    }

    sendInput(inputHandler) {
        if (!this.conn?.open) return;
        const actions = ['moveLeft', 'moveRight', 'jump', 'lightPunch', 'heavyPunch', 'sweepKick', 'block'];
        const down = {};
        for (const a of actions) down[a] = inputHandler.isDown(a);
        const key = actions.map(a => (down[a] ? '1' : '0')).join('');
        this._sendTick++;
        // Send immediately on any state change, or every 6 frames as heartbeat
        if (key !== this._lastSentKey || this._sendTick % 6 === 0) {
            this._lastSentKey = key;
            this.conn.send({ type: 'input', down });
        }
    }

    sendState(snapshot) {
        if (this.conn?.open) this.conn.send({ type: 'state', ...snapshot });
    }

    disconnect() {
        clearInterval(this._pingTimer);
        clearTimeout(this._connectTimeout);
        this.connected = false;
        this.role = null;
        this._remoteDown = {};
        this._remotePressed.clear();
        this._prevRemoteDown = {};
        try { this.conn?.close(); } catch { /* ignore */ }
        try { this.peer?.destroy(); } catch { /* ignore */ }
        this.conn = null;
        this.peer = null;
    }
}
