import { fighterSprites, BASE_ATTACKS, BASE_PHYSICS } from './base.js';

const baseSprites = fighterSprites('assets/animations/jin2.png');
const jin2Sprites = {
    ...baseSprites,
    walk:       { ...baseSprites.walk, frameDuration: 2 },
    jump:       { ...baseSprites.jump, frameDuration: 3 },
    lightPunch: { ...baseSprites.lightPunch, frameDuration: 2 },
    heavyPunch: { ...baseSprites.heavyPunch, frameDuration: 2 },
    sweepKick:  { ...baseSprites.sweepKick, frameDuration: 2 },
    airPunch:   { ...baseSprites.airPunch, frameDuration: 2 },
};

// Jin Kazama 2: Arcade Lightning Karate
const JIN2_ATTACKS = Object.freeze(
    BASE_ATTACKS.map(atk => {
        if (atk.name === 'lightPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 4, damage: 9, knockbackX: 5, cooldownExtra: 1 };
        }
        if (atk.name === 'heavyPunch') {
            return { ...atk, startup: 5, active: 4, recovery: 8, damage: 24, knockbackX: 15, knockbackY: -7, cooldownExtra: 2 };
        }
        if (atk.name === 'sweepKick') {
            return { ...atk, startup: 4, active: 4, recovery: 7, damage: 17, knockbackX: 12, knockbackY: -3, cooldownExtra: 2 };
        }
        if (atk.name === 'airPunch') {
            return { ...atk, startup: 2, active: 3, recovery: 5, damage: 10, cooldownExtra: 1 };
        }
        return atk;
    })
);

export const JIN2_CHARACTER = Object.freeze({
    id: 'jin2',
    displayName: 'Jin Kazama 2',
    intro: { name: 'Jin Kazama 2', color: '#facc15' },

    sprites: jin2Sprites,
    mechanics: {
        sparks: { hitColor: '#facc15' },
        lightningStrike: { enabled: true },
    },
    attacks: JIN2_ATTACKS,
    physics: { ...BASE_PHYSICS, maxHealth: 105 },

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
