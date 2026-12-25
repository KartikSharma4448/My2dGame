import { fighterSprites, BASE_ATTACKS, BASE_PHYSICS } from './base.js';

const baseSprites = fighterSprites('assets/animations/devil_jin.png');
const devilSprites = {
    ...baseSprites,
    walk:       { ...baseSprites.walk, frameDuration: 2 },
    jump:       { ...baseSprites.jump, frameDuration: 3 },
    lightPunch: { ...baseSprites.lightPunch, frameDuration: 2 },
    heavyPunch: { ...baseSprites.heavyPunch, frameDuration: 2 },
    sweepKick:  { ...baseSprites.sweepKick, frameDuration: 2 },
    airPunch:   { ...baseSprites.airPunch, frameDuration: 2 },
};

// Devil Jin: Devil Gene + Laser Eyes + Lightning
const DEVIL_JIN_ATTACKS = Object.freeze(
    BASE_ATTACKS.map(atk => {
        if (atk.name === 'lightPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 4, damage: 10, knockbackX: 6, cooldownExtra: 1 };
        }
        if (atk.name === 'heavyPunch') {
            // Real Full-Screen Devil Laser Beam!
            return {
                ...atk,
                startup: 5, active: 6, recovery: 10,
                damage: 26, knockbackX: 16, knockbackY: -8,
                offsetX: 135, offsetY: 200, width: 560, height: 60,
                cooldownExtra: 4,
            };
        }
        if (atk.name === 'sweepKick') {
            return { ...atk, startup: 4, active: 4, recovery: 7, damage: 18, knockbackX: 13, knockbackY: -3, cooldownExtra: 2 };
        }
        if (atk.name === 'airPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 5, damage: 11, cooldownExtra: 1 };
        }
        return atk;
    })
);

export const DEVIL_JIN_CHARACTER = Object.freeze({
    id: 'devil_jin',
    displayName: 'Devil Jin',
    intro: { name: 'Devil Jin', color: '#c084fc' },

    sprites: devilSprites,
    mechanics: {
        sparks: { hitColor: '#c084fc' },
        lightningStrike: { enabled: true },
        devilLaser: { enabled: true },
    },
    attacks: DEVIL_JIN_ATTACKS,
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
