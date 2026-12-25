import { fighterSprites, BASE_ATTACKS, BASE_PHYSICS } from './base.js';

const baseSprites = fighterSprites('assets/animations/shadow_volt.png');
const poserSprites = {
    ...baseSprites,
    idle:       { ...baseSprites.idle, frameDuration: 5 },
    walk:       { ...baseSprites.walk, frameDuration: 2 },
    jump:       { ...baseSprites.jump, frameDuration: 3 },
    lightPunch: { ...baseSprites.lightPunch, frameDuration: 2 },
    heavyPunch: { ...baseSprites.heavyPunch, frameDuration: 3 },
    sweepKick:  { ...baseSprites.sweepKick, frameDuration: 2 },
    airPunch:   { ...baseSprites.airPunch, frameDuration: 2 },
};

// Funny Poser Style: ultra-fast slap, massive YEET haymaker, and flying dropkick!
const SHADOW_ATTACKS = Object.freeze(
    BASE_ATTACKS.map(atk => {
        if (atk.name === 'lightPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 4, damage: 7, knockbackX: 4, cooldownExtra: 1 };
        }
        if (atk.name === 'heavyPunch') {
            return { ...atk, startup: 8, active: 5, recovery: 12, damage: 22, knockbackX: 16, knockbackY: -8, cooldownExtra: 3 };
        }
        if (atk.name === 'sweepKick') {
            return { ...atk, startup: 5, active: 5, recovery: 8, damage: 15, knockbackX: 14, knockbackY: -4, cooldownExtra: 2 };
        }
        if (atk.name === 'airPunch') {
            return { ...atk, startup: 2, active: 4, recovery: 6, damage: 10, knockbackX: 8, cooldownExtra: 1 };
        }
        return atk;
    })
);

export const SHADOW_VOLT_CHARACTER = Object.freeze({
    id: 'shadow_volt',
    displayName: 'Shadow Volt',
    intro: { name: 'Shadow Volt', color: '#ec4899' },

    sprites: poserSprites,
    mechanics: { sparks: { hitColor: '#ec4899' } },
    attacks: SHADOW_ATTACKS,
    physics: { ...BASE_PHYSICS, maxHealth: 95 },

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
