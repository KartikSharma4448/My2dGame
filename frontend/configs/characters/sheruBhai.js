import { fighterSprites, BASE_ATTACKS, BASE_PHYSICS } from './base.js';

const baseSprites = fighterSprites('assets/animations/sheru_bhai.png');
const sheruSprites = {
    ...baseSprites,
    walk:       { ...baseSprites.walk, frameDuration: 2 },
    jump:       { ...baseSprites.jump, frameDuration: 3 },
    lightPunch: { ...baseSprites.lightPunch, frameDuration: 2 },
    heavyPunch: { ...baseSprites.heavyPunch, frameDuration: 2 },
    sweepKick:  { ...baseSprites.sweepKick, frameDuration: 2 },
    airPunch:   { ...baseSprites.airPunch, frameDuration: 2 },
};

// Sheru Bhai: Lion Boss with Special Money Power
const SHERU_ATTACKS = Object.freeze(
    BASE_ATTACKS.map(atk => {
        if (atk.name === 'lightPunch') {
            return { ...atk, startup: 3, active: 3, recovery: 5, damage: 9, knockbackX: 6, cooldownExtra: 1 };
        }
        if (atk.name === 'heavyPunch') {
            // Paisa Barsa Slam!
            return { ...atk, startup: 6, active: 4, recovery: 9, damage: 24, knockbackX: 15, knockbackY: -7, cooldownExtra: 2 };
        }
        if (atk.name === 'sweepKick') {
            return { ...atk, startup: 5, active: 4, recovery: 7, damage: 16, knockbackX: 12, knockbackY: -3, cooldownExtra: 2 };
        }
        if (atk.name === 'airPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 6, damage: 9, cooldownExtra: 1 };
        }
        return atk;
    })
);

export const SHERU_BHAI_CHARACTER = Object.freeze({
    id: 'sheru_bhai',
    displayName: 'Sheru Bhai',
    intro: { name: 'Sheru Bhai', color: '#10b981' },

    sprites: sheruSprites,
    mechanics: {
        sparks: { hitColor: '#34d399' },
        moneyRain: { enabled: true },
    },
    attacks: SHERU_ATTACKS,
    physics: { ...BASE_PHYSICS, maxHealth: 115 },

    controls: Object.freeze({
        lightPunch: 'lightPunch',
        heavyPunch: 'heavyPunch',
        sweepKick: 'sweepKick',
        airPunch: 'airPunch',
    }),

    audio: Object.freeze({
        jump: Object.freeze({ ref: 'jump' }),
        punch: Object.freeze({ ref: 'punch' }),
        hit: Object.freeze({ ref: 'hit' }),
        block: Object.freeze({ ref: 'block' }),
        ko: Object.freeze({ ref: 'ko' }),
    }),
});
