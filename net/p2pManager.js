/**
 * P2PManager — WebRTC Peer-to-Peer Multiplayer via PeerJS (zero backend needed).
 *
 * Host (P1) runs authoritative Game simulation, receives Guest (P2) inputs,
 * and broadcasts fighter + match snapshots to Guest.
 * Guest (P2) sends its keyboard/touch inputs to Host and renders received snapshots.
 */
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

        // Remote input buffer used on Host for P2
        this._remoteDown = {};
        this._remotePressed = new Set();
        this._prevRemoteDown = {};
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
            this.peer = new window.Peer(`stickman-${code}`);
            this.peer.on('open', () => {
                onStatus?.(`Room Ready: ${this.roomCode} — Share with friend!`);
                resolve(this.roomCode);
            });
            this.peer.on('connection', conn => {
                this.conn = conn;
                this._bindConn(conn);
            });
            this.peer.on('error', err => {
                onStatus?.(`Error: ${err.type || err.message}`);
                reject(err);
            });
        });
    }

    async joinRoom(rawCode, onStatus) {
        this.disconnect();
        this.role = 'guest';
        this.onStatus = onStatus;
        const clean = rawCode.trim().toUpperCase().replace(/^SF-/, '');
        this.roomCode = `SF-${clean}`;
        onStatus?.(`Connecting to ${this.roomCode}...`);

        await this._ensurePeerJS();
        return new Promise((resolve, reject) => {
            this.peer = new window.Peer();
            this.peer.on('open', () => {
                const conn = this.peer.connect(`stickman-${clean}`, { reliable: false });
                this.conn = conn;
                this._bindConn(conn);
                resolve();
            });
            this.peer.on('error', err => {
                onStatus?.(`Connect failed: ${err.type || err.message}`);
                reject(err);
            });
        });
    }

    _bindConn(conn) {
        conn.on('open', () => {
            this.connected = true;
            this.onStatus?.(`Connected! (${this.roomCode})`);
            this.onConnected?.(this.role);
        });
        conn.on('data', data => {
            if (!data || typeof data !== 'object') return;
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
            }
        });
        conn.on('close', () => {
            this.connected = false;
            this.onStatus?.('Friend disconnected.');
            this.onDisconnected?.();
        });
    }

    sendStartMatch(payload) {
        if (this.conn?.open) this.conn.send({ type: 'start', ...payload });
    }

    sendInput(inputHandler) {
        if (!this.conn?.open) return;
        const actions = ['moveLeft', 'moveRight', 'jump', 'lightPunch', 'heavyPunch', 'sweepKick', 'block'];
        const down = {};
        for (const a of actions) down[a] = inputHandler.isDown(a);
        this.conn.send({ type: 'input', down });
    }

    sendState(snapshot) {
        if (this.conn?.open) this.conn.send({ type: 'state', ...snapshot });
    }

    disconnect() {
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
