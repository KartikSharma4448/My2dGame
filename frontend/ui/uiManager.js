import AboutRoll from './aboutRoll.js';
import ProgressionStore from './progressionStore.js';

/**
 * UIManager — manages all HTML overlay screens and settings UI.
 *
 * Communicates with Game exclusively through EventBus events:
 *   Game emits → game:started, game:stopped, game:paused, game:resumed,
 *                game:roundEnd, game:assetsReady
 *   UIManager emits → ui:startGame, ui:pauseGame, ui:resumeGame,
 *                     ui:quitToMenu, ui:rematch
 *
 * Receives dependencies via constructor (no `window.game` global):
 *   bus — EventBus
 *   audio — AudioManager (for menu BGM / hover SFX)
 *   settingsStore — SettingsStore (single source of truth)
 */
export default class UIManager {
    /**
     * @param {{
     *   bus: import('../core/eventBus.js').default,
     *   audio: import('../utils/audioManager.js').default,
     *   settingsStore: import('./settingsStore.js').default,
     * }} deps
     */
    constructor({ bus, audio, settingsStore, p2p = null }) {
        this._bus = bus;
        this._audio = audio;
        this._settingsStore = settingsStore;
        this._p2p = p2p;
        this._progression = new ProgressionStore();
        this._gameMode = 'arcade'; // 'arcade' | 'vs' | '2p' | 'online'

        //  Screen elements 
        this._menuScreen = document.getElementById('menuScreen');
        this._charSelectScreen = document.getElementById('characterSelectScreen');
        this._tkRosterGrid = document.getElementById('tkRosterGrid');
        this._pickSlotP1 = document.getElementById('pickSlotP1');
        this._pickSlotP2 = document.getElementById('pickSlotP2');
        this._activePickSlot = 'p1';
        this._charSelectBackButton = document.getElementById('charSelectBackButton');
        this._fightStartButton = document.getElementById('fightStartButton');
        this._settingsScreen = document.getElementById('settingsScreen');
        this._instructionsScreen = document.getElementById('instructionsScreen');
        this._pauseOverlay = document.getElementById('pauseOverlay');
        this._gameOverOverlay = document.getElementById('gameOverOverlay');
        this._mobileControls = document.getElementById('mobileControls');
        this._pauseButton = document.getElementById('pauseButton');
        this._fullscreenButton = document.getElementById('fullscreenButton');

        //  Menu buttons 
        this._startButton = document.getElementById('startButton');
        this._vsModeButton = document.getElementById('vsModeButton');
        this._onlineP2PButton = document.getElementById('onlineP2PButton');
        this._multiplayerButton = document.getElementById('multiplayerButton');
        this._p2pLobbyScreen = document.getElementById('p2pLobbyScreen');
        this._p2pBackButton = document.getElementById('p2pBackButton');
        this._p2pCreateBtn = document.getElementById('p2pCreateBtn');
        this._p2pCodeBox = document.getElementById('p2pCodeBox');
        this._p2pRoomCodeText = document.getElementById('p2pRoomCodeText');
        this._p2pCopyBtn = document.getElementById('p2pCopyBtn');
        this._p2pJoinInput = document.getElementById('p2pJoinInput');
        this._p2pJoinBtn = document.getElementById('p2pJoinBtn');
        this._p2pStatusText = document.getElementById('p2pStatusText');
        this._menuToast = document.getElementById('menuToast');
        this._arcadeStageBanner = document.getElementById('arcadeStageBanner');
        this._unlockBanner = document.getElementById('unlockBanner');
        this._skipOpening = document.getElementById('skipOpening');
        this._settingsButton = document.getElementById('settingsButton');
        this._instructionsButton = document.getElementById('instructionsButton');

        //  Settings 
        this._settingsBackButton = document.getElementById('settingsBackButton');
        this._masterVolumeRange = document.getElementById('masterVolumeRange');
        this._musicVolumeRange = document.getElementById('musicVolumeRange');
        this._sfxVolumeRange = document.getElementById('sfxVolumeRange');
        this._muteToggle = document.getElementById('muteToggle');
        this._touchToggle = document.getElementById('touchToggle');
        this._difficultySelect = document.getElementById('difficultySelect');
        this._arenaSelect = document.getElementById('arenaSelect');
        this._playerSelect = document.getElementById('playerSelect');
        this._enemySelect = document.getElementById('enemySelect');
        this._crtToggle = document.getElementById('crtToggle');
        this._parallaxSelect = document.getElementById('parallaxSelect');

        //  Instructions 
        this._instructionsBackButton = document.getElementById('instructionsBackButton');
        this._aboutRoll = new AboutRoll(document.getElementById('aboutRoll'), document.getElementById('scrollToggle'));

        //  Pause overlay 
        this._resumeButton = document.getElementById('resumeButton');
        this._pauseSettingsButton = document.getElementById('pauseSettingsButton');
        this._quitButton = document.getElementById('quitButton');

        //  Game-over overlay 
        this._rematchButton = document.getElementById('rematchButton');
        this._quitToMenuButton = document.getElementById('quitToMenuButton');

        // Track first user gesture (required for audio autoplay)
        this._userInteracted = false;

        // Track which screen opened Settings (so Back returns correctly)
        this._settingsParent = null;

        // Settings — single source of truth, persisted + reactive
        this._populateFormFromSettings();

        this._assetsReady = false;
        this._startButton.onclick = null;
        this._bindEvents();
        if (this._startButton.dataset.pending) this._requestStart();
        this._updateMobileControlsVisibility();

        window.addEventListener('resize', () => this._updateMobileControlsVisibility());
    }

    //  Public API 

    showMainMenu() {
        this._hideAllScreens();
        this._show(this._menuScreen);
        this._updateHUDVisibility();
        this._updateMobileControlsVisibility();
        this._audio.stopMusic();
        this._audio.playMusic('bgm_menu', { volume: 0.4, loop: true });
    }

    showGameOverOverlay() {
        this._show(this._gameOverOverlay);
        this._updateHUDVisibility();
        this._updateMobileControlsVisibility();
    }

    hideGameOverOverlay() {
        this._hide(this._gameOverOverlay);
    }

    //  Settings helpers 

    _showSettings(parent) {
        this._settingsParent = parent;
        if (parent === 'pause') {
            this._bus.emit('ui:pauseGame');
        }
        this._hideAllScreens();
        this._show(this._settingsScreen);
        document.getElementById('settingsForm').scrollTop = 0;
        this._settingsBackButton.focus({ preventScroll: true });
    }

    _onSettingsBack() {
        this._hide(this._settingsScreen);
        if (this._settingsParent === 'menu') this._show(this._menuScreen);
        if (this._settingsParent === 'pause') this._show(this._pauseOverlay);
        (this._settingsParent === 'menu' ? this._settingsButton : this._pauseSettingsButton).focus();
        this._settingsParent = null;
    }

    //  Event binding 

    _requestStart(mode = 'arcade') {
        this._gameMode = mode;
        this._bus.emit('ui:setMode', mode);
        this._userInteracted = true;
        this._audio.resumeContext();
        this._audio.stopMusic();
        this._hideAllScreens();
        if (!this._assetsReady) {
            this._startButton.dataset.pending = 'true';
            this._startButton.disabled = true;
            this._startButton.textContent = 'Loading…';
            this._show(this._menuScreen);
            this._settingsButton.disabled = this._instructionsButton.disabled = true;
            return;
        }
        delete this._startButton.dataset.pending;
        this._startButton.disabled = this._settingsButton.disabled = this._instructionsButton.disabled = false;
        this._startButton.textContent = '🏆 Arcade Mode';

        // Ensure P1 is an unlocked character (default weakest: shadow_volt)
        if (!this._progression.isUnlocked(this._settingsStore.playerChar)) {
            this._settingsStore.update({ playerChar: 'shadow_volt' });
        }
        if (this._gameMode === 'arcade') {
            const stage = this._progression.getCurrentStage();
            this._settingsStore.update({ enemyChar: stage.enemyId });
            this._activePickSlot = 'p1';
        }

        this._renderCharSelect();
        this._show(this._charSelectScreen);
    }

    _launchSelectedMatch() {
        this._enterFullscreenOnMobile();
        this._hideAllScreens();
        this._hide(this._unlockBanner);
        if (this._gameMode === 'online' && this._p2p?.role === 'host') {
            this._p2p.sendStartMatch({
                playerChar: this._settingsStore.playerChar,
                enemyChar: this._settingsStore.enemyChar,
                arena: this._settingsStore.arena,
            });
        }
        this._bus.emit('ui:startGame');
    }

    _isFullscreen() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }

    _toggleFullscreen() {
        const el = document.documentElement;
        if (!this._isFullscreen()) {
            const req = el.requestFullscreen || el.webkitRequestFullscreen;
            if (req) {
                Promise.resolve(req.call(el)).then(() => {
                    screen.orientation?.lock?.('landscape').catch(() => {});
                }).catch(() => {});
            }
        } else {
            const exit = document.exitFullscreen || document.webkitExitFullscreen;
            if (exit) exit.call(document).catch?.(() => {});
        }
    }

    _enterFullscreenOnMobile() {
        const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        if (isTouch && !this._isFullscreen()) {
            this._toggleFullscreen();
        }
    }

    _renderCharSelect() {
        const roster = [
            { id: 'kartik', name: 'KARTIK SHARMA', rank: 'GOD TIER', style: 'God Lion', special: 'God Laser', hp: '150 HP' },
            { id: 'devil_jin', name: 'DEVIL JIN', rank: 'Devil Gene', style: 'Hellfire', special: 'Devil Laser', hp: '115 HP' },
            { id: 'sheru_bhai', name: 'SHERU BHAI', rank: 'Money Boss', style: 'Paisa Power', special: 'Money Rain', hp: '115 HP' },
            { id: 'jin2', name: 'JIN KAZAMA', rank: 'Master', style: 'Lightning', special: 'Golden Kick', hp: '105 HP' },
            { id: 'enemy', name: 'CINDER', rank: 'Rival', style: 'Crimson Fury', special: 'Rushdown', hp: '100 HP' },
            { id: 'player', name: 'VOLT', rank: 'Fighter', style: 'Balanced', special: 'Cyan Rush', hp: '100 HP' },
            { id: 'shadow_volt', name: 'SHADOW VOLT', rank: 'Starter', style: 'Shadow Style', special: 'YEET Dropkick', hp: '95 HP' },
        ];
        if (!this._progression.isUnlocked(this._settingsStore.playerChar)) {
            this._settingsStore.update({ playerChar: 'shadow_volt' });
        }
        const p1Id = this._settingsStore.playerChar;
        const p2Id = this._settingsStore.enemyChar;
        const p1 = roster.find(c => c.id === p1Id) || roster[0];
        const p2 = roster.find(c => c.id === p2Id) || roster[1];

        if (this._arcadeStageBanner) {
            if (this._gameMode === 'arcade') {
                const st = this._progression.getCurrentStage();
                this._arcadeStageBanner.textContent = `ARCADE ${st.title} (ALL UNLOCKED)`;
            } else if (this._gameMode === '2p') {
                this._arcadeStageBanner.textContent = '2P LOCAL • P1: WASD+F/G/R/S  |  P2: ARROWS+J/U/I/K';
            } else if (this._gameMode === 'online') {
                this._arcadeStageBanner.textContent = this._p2p?.role === 'guest'
                    ? 'ONLINE P2P (YOU ARE P2) • PICK YOUR FIGHTER!'
                    : 'ONLINE P2P (YOU ARE P1 HOST) • PICK FIGHTER & START!';
            } else {
                this._arcadeStageBanner.textContent = `QUICK VS • ALL 7 FIGHTERS UNLOCKED`;
            }
        }

        const setEl = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
        const p1Img = document.getElementById('p1ShowcaseImg');
        const p2Img = document.getElementById('p2ShowcaseImg');
        if (p1Img) p1Img.src = `./assets/avatars/${p1.id}_pose.png?v=5`;
        if (p2Img) p2Img.src = `./assets/avatars/${p2.id}_pose.png?v=5`;

        setEl('p1CharName', p1.name);
        setEl('p1CharRank', p1.rank);
        setEl('p1CharStyle', p1.style);
        setEl('p1CharSpecial', p1.special);
        setEl('p1CharHp', p1.hp);

        setEl('p2CharName', p2.name);
        setEl('p2CharRank', p2.rank);
        setEl('p2CharStyle', p2.style);
        setEl('p2CharHp', p2.hp);

        if (this._pickSlotP1 && this._pickSlotP2) {
            if (this._gameMode === 'online') {
                this._activePickSlot = this._p2p?.role === 'guest' ? 'p2' : 'p1';
                this._pickSlotP1.style.display = this._p2p?.role === 'host' ? 'inline-block' : 'none';
                this._pickSlotP2.style.display = this._p2p?.role === 'guest' ? 'inline-block' : 'none';
                this._pickSlotP2.textContent = 'Selecting: P2 (YOU)';
            } else {
                this._pickSlotP1.style.display = 'inline-block';
                this._pickSlotP2.style.display = this._gameMode === 'arcade' ? 'none' : 'inline-block';
                this._pickSlotP2.textContent = this._gameMode === '2p' ? 'Selecting: P2' : 'Selecting: CPU';
            }
        }
        if (this._fightStartButton) {
            const waitingGuest = this._gameMode === 'online' && this._p2p?.role === 'guest';
            this._fightStartButton.disabled = waitingGuest;
            this._fightStartButton.textContent = waitingGuest ? 'WAITING HOST...' : 'FIGHT!';
        }
        this._pickSlotP1?.classList.toggle('active', this._activePickSlot === 'p1');
        this._pickSlotP2?.classList.toggle('active', this._activePickSlot === 'p2');

        if (this._tkRosterGrid) {
            this._tkRosterGrid.innerHTML = '';
            roster.forEach(c => {
                const unlocked = this._progression.isUnlocked(c.id);
                const lvl = this._progression.getUnlockLevel(c.id);
                const canSelect = unlocked || (this._gameMode === 'vs' && this._activePickSlot === 'p2');
                const tile = document.createElement('button');
                tile.type = 'button';
                tile.className = `tk-tile ${c.id === p1Id ? 'p1-selected' : ''} ${c.id === p2Id ? 'p2-selected' : ''} ${!unlocked ? 'locked' : ''}`;
                tile.title = unlocked ? c.name : `${c.name} (Unlock at Level ${lvl})`;
                const tileImg = (c.id === 'devil_jin' || c.id === 'jin2' || c.id === 'sheru_bhai' || c.id === 'kartik') ? `${c.id}_tile.png?v=5` : `${c.id}_pose.png?v=5`;
                tile.innerHTML = `
                    <img src="./assets/avatars/${tileImg}" alt="${c.name}" />
                    ${!unlocked ? `<span class="tk-lock-overlay">🔒<span>LVL ${lvl}</span></span>` : ''}
                    ${c.id === p1Id ? '<span class="tk-badge p1">P1</span>' : ''}
                    ${c.id === p2Id ? `<span class="tk-badge p2">${this._gameMode === '2p' ? 'P2' : 'CPU'}</span>` : ''}
                `;
                tile.addEventListener('click', () => {
                    if (!canSelect) return;
                    if (this._activePickSlot === 'p1') this._settingsStore.update({ playerChar: c.id });
                    else {
                        this._settingsStore.update({ enemyChar: c.id });
                        if (this._gameMode === 'online' && this._p2p?.role === 'guest') {
                            this._p2p.sendPick(c.id);
                        }
                    }
                    this._renderCharSelect();
                });
                this._tkRosterGrid.appendChild(tile);
            });

            const rnd = document.createElement('button');
            rnd.type = 'button';
            rnd.className = 'tk-tile';
            rnd.title = 'Random Unlocked Fighter';
            rnd.innerHTML = '<span class="tk-tile-random">?</span>';
            rnd.addEventListener('click', () => {
                const pool = this._activePickSlot === 'p1'
                    ? roster.filter(r => this._progression.isUnlocked(r.id))
                    : roster;
                const pick = pool[Math.floor(Math.random() * pool.length)];
                if (this._activePickSlot === 'p1') this._settingsStore.update({ playerChar: pick.id });
                else this._settingsStore.update({ enemyChar: pick.id });
                this._renderCharSelect();
            });
            this._tkRosterGrid.appendChild(rnd);
        }

        document.querySelectorAll('.arena-pill').forEach(pill => {
            pill.classList.toggle('selected', pill.dataset.arena === this._settingsStore.arena);
        });
    }

    _bindEvents() {
        // First-gesture listener for audio
        document.addEventListener('click', () => {
            if (this._userInteracted) return;
            this._userInteracted = true;
            if (!this._menuScreen?.classList.contains('hidden')) {
                this._audio.resumeContext().then(() =>
                    this._audio.playMusic('bgm_menu', { volume: 0.4, loop: true })
                );
            }
        }, { once: false });

        // Hover sound on all buttons
        document.querySelectorAll('button').forEach(btn => {
            btn.addEventListener('mouseenter', () => {
                if (!this._userInteracted) return;
                this._audio.playSFX('hover');
            });
        });

        //  Main menu 
        this._fullscreenButton?.addEventListener('click', () => this._toggleFullscreen());
        this._startButton.addEventListener('click', () => this._requestStart('arcade'));
        this._vsModeButton?.addEventListener('click', () => this._requestStart('vs'));
        this._multiplayerButton?.addEventListener('click', () => this._requestStart('2p'));
        this._onlineP2PButton?.addEventListener('click', () => {
            this._userInteracted = true;
            this._audio.resumeContext();
            this._hideAllScreens();
            this._show(this._p2pLobbyScreen);
        });
        this._p2pBackButton?.addEventListener('click', () => {
            this._p2p?.disconnect();
            this._hide(this._p2pCodeBox);
            this._hideAllScreens();
            this._show(this._menuScreen);
        });
        this._p2pCreateBtn?.addEventListener('click', async () => {
            if (!this._p2p) return;
            this._p2p.onConnected = () => {
                setTimeout(() => this._requestStart('online'), 400);
            };
            this._p2p.onPick = charId => {
                this._settingsStore.update({ enemyChar: charId });
                if (this._isVisible(this._charSelectScreen)) this._renderCharSelect();
            };
            this._p2p.onRematch = () => {
                this.hideGameOverOverlay();
                this._bus.emit('ui:rematch');
                this._updateHUDVisibility();
                this._updateMobileControlsVisibility();
            };
            try {
                const code = await this._p2p.hostRoom(msg => {
                    if (this._p2pStatusText) this._p2pStatusText.textContent = msg;
                });
                if (this._p2pRoomCodeText) this._p2pRoomCodeText.textContent = code;
                this._show(this._p2pCodeBox);
            } catch { /* status already shown */ }
        });
        this._p2pCopyBtn?.addEventListener('click', () => {
            const code = this._p2pRoomCodeText?.textContent || '';
            navigator.clipboard?.writeText(code).catch(() => {});
            if (this._p2pCopyBtn) this._p2pCopyBtn.textContent = 'Copied!';
            setTimeout(() => { if (this._p2pCopyBtn) this._p2pCopyBtn.textContent = 'Copy'; }, 1200);
        });
        this._p2pJoinBtn?.addEventListener('click', async () => {
            if (!this._p2p) return;
            const code = this._p2pJoinInput?.value || '';
            if (!code.trim()) return;
            this._p2p.onConnected = () => {
                setTimeout(() => this._requestStart('online'), 400);
            };
            this._p2p.onStartMatch = ({ playerChar, enemyChar, arena }) => {
                this._gameMode = 'online';
                this._bus.emit('ui:setMode', 'online');
                this._settingsStore.update({ playerChar, enemyChar, arena });
                this._enterFullscreenOnMobile();
                this._hideAllScreens();
                this._bus.emit('ui:startGame');
            };
            this._p2p.onRematch = () => {
                this.hideGameOverOverlay();
                this._bus.emit('ui:rematch');
                this._updateHUDVisibility();
                this._updateMobileControlsVisibility();
            };
            try {
                await this._p2p.joinRoom(code, msg => {
                    if (this._p2pStatusText) this._p2pStatusText.textContent = msg;
                });
            } catch { /* status already shown */ }
        });
        this._skipOpening.addEventListener('click', () => this._bus.emit('ui:skipOpening'));

        this._settingsButton?.addEventListener('click', () => {
            this._showSettings('menu');
        });

        this._instructionsButton?.addEventListener('click', () => {
            this._hideAllScreens();
            this._show(this._instructionsScreen);
            this._aboutRoll.open();
        });

        //  Settings 
        this._settingsBackButton?.addEventListener('click', () => this._onSettingsBack());

        for (const [key, slider] of Object.entries({
            masterVolume: this._masterVolumeRange,
            musicVolume: this._musicVolumeRange,
            sfxVolume: this._sfxVolumeRange,
        })) {
            const output = document.querySelector(`output[for="${slider.id}"]`);
            const refresh = () => {
                const percent = `${Math.round(slider.valueAsNumber * 100)}%`;
                output.value = percent;
                slider.setAttribute('aria-valuetext', percent);
                slider.style.setProperty('--volume', percent);
            };
            refresh();
            slider.addEventListener('input', () => {
                refresh();
                this._settingsStore.update({ [key]: slider.valueAsNumber });
            });
        }
        this._muteToggle?.addEventListener('change', e =>
            this._settingsStore.update({ muted: e.target.checked }));
        this._touchToggle?.addEventListener('change', e => {
            this._settingsStore.update({ touchMode: e.target.value });
            this._updateMobileControlsVisibility();
        });
        this._difficultySelect?.addEventListener('change', e =>
            this._settingsStore.update({ difficulty: e.target.value }));
        this._arenaSelect?.addEventListener('change', e =>
            this._settingsStore.update({ arena: e.target.value }));
        this._playerSelect?.addEventListener('change', e =>
            this._settingsStore.update({ playerChar: e.target.value }));
        this._enemySelect?.addEventListener('change', e =>
            this._settingsStore.update({ enemyChar: e.target.value }));
        this._crtToggle.addEventListener('change', e =>
            this._settingsStore.update({ crt: e.target.checked }));
        this._parallaxSelect.addEventListener('change', e =>
            this._settingsStore.update({ parallax: e.target.value }));
        this._bus.on('parallax:status', message => {
            document.getElementById('parallaxStatus').textContent = message;
            this._parallaxSelect.value = this._settingsStore.parallax;
        });

        //  Instructions 
        this._instructionsBackButton?.addEventListener('click', () => {
            this._aboutRoll.setPlaying(false);
            this._hideAllScreens();
            this._show(this._menuScreen);
            this._instructionsButton.focus();
        });

        //  Pause overlay 
        this._pauseButton?.addEventListener('click', () => {
            this._bus.emit('ui:pauseGame');
            this._show(this._pauseOverlay);
            this._updateMobileControlsVisibility();
        });

        this._resumeButton?.addEventListener('click', () => {
            this._hide(this._pauseOverlay);
            this._bus.emit('ui:resumeGame');
            this._updateMobileControlsVisibility();
        });

        this._pickSlotP1?.addEventListener('click', () => {
            this._activePickSlot = 'p1';
            this._renderCharSelect();
        });
        this._pickSlotP2?.addEventListener('click', () => {
            this._activePickSlot = 'p2';
            this._renderCharSelect();
        });
        this._charSelectBackButton?.addEventListener('click', () => {
            this._hideAllScreens();
            this._show(this._menuScreen);
        });
        this._fightStartButton?.addEventListener('click', () => this._launchSelectedMatch());
        document.querySelectorAll('.arena-pill').forEach(pill => {
            pill.addEventListener('click', () => {
                this._settingsStore.update({ arena: pill.dataset.arena });
                this._renderCharSelect();
            });
        });

        this._pauseSettingsButton?.addEventListener('click', () => {
            this._showSettings('pause');
        });

        this._quitButton?.addEventListener('click', () => {
            this._hide(this._pauseOverlay);
            this._bus.emit('ui:quitToMenu');
        });

        //  Game-over overlay 
        this._rematchButton?.addEventListener('click', () => {
            this.hideGameOverOverlay();
            this._hide(this._unlockBanner);
            if (this._gameMode === 'online') {
                this._p2p?.sendRematch();
                this._bus.emit('ui:rematch');
            } else if (this._gameMode === 'arcade' && this._pendingNextStage) {
                this._pendingNextStage = false;
                const stage = this._progression.getCurrentStage();
                this._settingsStore.update({ enemyChar: stage.enemyId });
                this._bus.emit('ui:startGame');
            } else {
                this._bus.emit('ui:rematch');
            }
            this._updateHUDVisibility();
            this._updateMobileControlsVisibility();
        });

        this._quitToMenuButton?.addEventListener('click', () => {
            this.hideGameOverOverlay();
            this._bus.emit('ui:quitToMenu');
        });

        //  Keyboard shortcuts 
        window.addEventListener('keydown', e => {
            if (this._isVisible(this._skipOpening) &&
                ([' ', 'Enter', 'Escape'].includes(e.key) || ['Space', 'Enter', 'Escape'].includes(e.code))) {
                e.preventDefault();
                if (!e.repeat) this._bus.emit('ui:skipOpening');
                return;
            }
            if (e.code !== 'Escape' && e.key !== 'Escape') return;

            if (this._isVisible(this._settingsScreen)) {
                this._onSettingsBack();
            } else if (this._isVisible(this._instructionsScreen)) {
                this._instructionsBackButton.click();
            } else if (this._pauseButton && !this._pauseButton.classList.contains('hidden')) {
                // In-game: pause
                this._bus.emit('ui:pauseGame');
                this._show(this._pauseOverlay);
                this._updateMobileControlsVisibility();
            } else if (this._isVisible(this._pauseOverlay)) {
                this._hide(this._pauseOverlay);
                this._bus.emit('ui:resumeGame');
                this._updateMobileControlsVisibility();
            }
        });

        //  Subscribe to game events 
        this._bus.on('match:openingStart', () => this._show(this._skipOpening));
        this._bus.on('match:openingEnd', () => {
            this._hide(this._skipOpening);
            this._updateHUDVisibility();
            this._updateMobileControlsVisibility();
        });
        this._bus.on('game:assetsReady', () => {
            this._assetsReady = true;
            if (this._startButton.dataset.pending) this._requestStart();
        });
        this._bus.on('game:started', () => {
            this._updateHUDVisibility();
            this._updateMobileControlsVisibility();
        });
        this._bus.on('game:stopped', () => {
            this._hide(this._skipOpening);
            this.showMainMenu();
        });
        this._bus.on('game:paused', () => {
            this._show(this._pauseOverlay);
            this._updateMobileControlsVisibility();
        });
        this._bus.on('game:resumed', () => {
            this._hide(this._pauseOverlay);
            this._updateMobileControlsVisibility();
        });
        this._bus.on('game:roundEnd', ({ matchOver, playerWon }) => {
            this._pendingNextStage = false;
            this._hide(this._unlockBanner);
            if (matchOver && this._gameMode === 'arcade' && playerWon) {
                const { unlockedName, tournamentClear } = this._progression.completeCurrentStage();
                this._pendingNextStage = !tournamentClear;
                if (this._unlockBanner) {
                    this._unlockBanner.textContent = unlockedName
                        ? `🎉 UNLOCKED: ${unlockedName}!`
                        : (tournamentClear ? '👑 ARCADE TOURNAMENT CLEARED!' : '✅ STAGE CLEAR!');
                    this._show(this._unlockBanner);
                }
                this._rematchButton.textContent = tournamentClear ? 'Play Again' : 'Next Stage ▶';
            } else {
                this._rematchButton.textContent = matchOver ? 'Rematch' : 'Next Round';
            }
            this.showGameOverOverlay();
        });
    }

    //  Settings — form ↔ store sync 

    _populateFormFromSettings() {
        const s = this._settingsStore;
        if (this._masterVolumeRange) this._masterVolumeRange.value = s.masterVolume;
        if (this._musicVolumeRange) this._musicVolumeRange.value = s.musicVolume;
        if (this._sfxVolumeRange) this._sfxVolumeRange.value = s.sfxVolume;
        if (this._muteToggle) this._muteToggle.checked = s.muted;
        if (this._touchToggle) this._touchToggle.value = s.touchMode;
        if (this._difficultySelect) this._difficultySelect.value = s.difficulty;
        if (this._arenaSelect) this._arenaSelect.value = s.arena;
        if (this._playerSelect) this._playerSelect.value = s.playerChar;
        if (this._enemySelect) this._enemySelect.value = s.enemyChar;
        this._crtToggle.checked = s.crt;
        this._parallaxSelect.value = s.parallax;
    }

    //  Visibility helpers 

    _show(el) { el?.classList.remove('hidden'); }
    _hide(el) { el?.classList.add('hidden'); }
    _isVisible(el) { return el && !el.classList.contains('hidden'); }

    _hideAllScreens() {
        [
            this._menuScreen,
            this._p2pLobbyScreen,
            this._charSelectScreen,
            this._settingsScreen,
            this._instructionsScreen,
            this._pauseOverlay,
            this._gameOverOverlay,
        ].forEach(el => this._hide(el));
    }

    _updateHUDVisibility() {
        // HUD visibility is now driven by game events; this shows/hides the pause button
        const menuVisible = this._menuScreen && !this._menuScreen.classList.contains('hidden');
        const p2pVisible = this._p2pLobbyScreen && !this._p2pLobbyScreen.classList.contains('hidden');
        const charSelectVisible = this._charSelectScreen && !this._charSelectScreen.classList.contains('hidden');
        const settingsVisible = this._settingsScreen && !this._settingsScreen.classList.contains('hidden');
        const instructionsVisible = this._instructionsScreen && !this._instructionsScreen.classList.contains('hidden');
        const inOverlay = menuVisible || p2pVisible || charSelectVisible || settingsVisible || instructionsVisible || this._isVisible(this._skipOpening);

        if (inOverlay || this._isVisible(this._gameOverOverlay) || this._isVisible(this._pauseOverlay)) {
            this._hide(this._pauseButton);
        } else {
            this._show(this._pauseButton);
        }
    }

    _updateMobileControlsVisibility() {
        const mode = this._touchToggle?.value ?? 'auto';
        const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
        const wantShow = mode === 'on' || (mode === 'auto' && isTouch);
        const canShow = wantShow
            && !this._isVisible(this._skipOpening)
            && !this._isVisible(this._menuScreen)
            && !this._isVisible(this._p2pLobbyScreen)
            && !this._isVisible(this._charSelectScreen)
            && !this._isVisible(this._settingsScreen)
            && !this._isVisible(this._instructionsScreen)
            && !this._isVisible(this._pauseOverlay)
            && !this._isVisible(this._gameOverOverlay);

        canShow ? this._show(this._mobileControls) : this._hide(this._mobileControls);
    }
}
