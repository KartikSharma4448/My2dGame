/**
 * keyBindings — single source of truth mapping physical keys to semantic actions.
 */
export const KEY_TO_ACTION = Object.freeze({
    // Movement
    ArrowLeft:  'moveLeft',
    KeyA:       'moveLeft',
    ArrowRight: 'moveRight',
    KeyD:       'moveRight',
    ArrowUp:    'jump',
    KeyW:       'jump',

    // Attacks
    KeyJ:       'lightPunch',
    KeyU:       'heavyPunch',
    KeyI:       'sweepKick',

    // Defense
    KeyK:       'block',
});

// 2P Local Mode: split keyboard bindings (no key overlap!)
export const P1_KEY_TO_ACTION = Object.freeze({
    KeyA: 'moveLeft',
    KeyD: 'moveRight',
    KeyW: 'jump',
    KeyF: 'lightPunch',
    KeyG: 'heavyPunch',
    KeyR: 'sweepKick',
    KeyS: 'block',
});

export const P2_KEY_TO_ACTION = Object.freeze({
    ArrowLeft:  'moveLeft',
    ArrowRight: 'moveRight',
    ArrowUp:    'jump',
    KeyJ:       'lightPunch',
    KeyU:       'heavyPunch',
    KeyI:       'sweepKick',
    KeyK:       'block',
});

/** All action names, derived so it can't drift from the map above. */
export const ACTIONS = Object.freeze(
    [...new Set(Object.values(KEY_TO_ACTION))]
);
