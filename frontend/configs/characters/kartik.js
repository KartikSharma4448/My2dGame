import { fighterSprites, BASE_ATTACKS, BASE_PHYSICS } from './base.js';

const baseSprites = fighterSprites('assets/animations/kartik.png');
const godSprites = {
    ...baseSprites,
    idle:       { ...baseSprites.idle, frameDuration: 5 },
    walk:       { ...baseSprites.walk, frameDuration: 2 },
    jump:       { ...baseSprites.jump, frameDuration: 3 },
    lightPunch: { ...baseSprites.lightPunch, frameDuration: 1 },
    heavyPunch: { ...baseSprites.heavyPunch, frameDuration: 2 },
    sweepKick:  { ...baseSprites.sweepKick, frameDuration: 2 },
    airPunch:   { ...baseSprites.airPunch, frameDuration: 2 },
    block:      { ...baseSprites.block, frameDuration: 1 },
};

// Kartik Sharma: GOD CHARACTER — strongest fighter in the game!
const KARTIK_ATTACKS = Object.freeze(
    BASE_ATTACKS.map(atk => {
        if (atk.name === 'lightPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 3, damage: 14, knockbackX: 8, cooldownExtra: 0 };
        }
        if (atk.name === 'heavyPunch') {
            // God Lion Laser Beam — full-screen 560px beam + massive damage!
            return {
                ...atk,
                startup: 4, active: 6, recovery: 7,
                damage: 34, knockbackX: 18, knockbackY: -9,
                offsetX: 135, offsetY: 200, width: 560, height: 65,
                cooldownExtra: 2,
            };
        }
        if (atk.name === 'sweepKick') {
            return { ...atk, startup: 4, active: 4, recovery: 5, damage: 22, knockbackX: 15, knockbackY: -5, cooldownExtra: 1 };
        }
        if (atk.name === 'airPunch') {
            return { ...atk, startup: 2, active: 4, recovery: 4, damage: 15, knockbackX: 10, cooldownExtra: 0 };
        }
        return atk;
    })
);

export const KARTIK_CHARACTER = Object.freeze({
    id: 'kartik',
    displayName: 'Kartik Sharma',
    intro: { name: 'Kartik Sharma', color: '#ff1e42' },

    sprites: godSprites,
    mechanics: {
        sparks: { hitColor: '#ff1e42' },
        lightningStrike: { enabled: true },
        devilLaser: { enabled: true },
    },
    attacks: KARTIK_ATTACKS,
    physics: { ...BASE_PHYSICS, maxHealth: 150 },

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
