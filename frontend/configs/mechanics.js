import { hitStop } from '../mechanics/hitStop.js';
import { sparks } from '../mechanics/sparks.js';
import { comboPopup } from '../mechanics/comboPopup.js';
import { dashTrails } from '../mechanics/dashTrails.js';
import { moneyRain } from '../mechanics/moneyRain.js';
import { lightningStrike } from '../mechanics/lightningStrike.js';
import { devilLaser } from '../mechanics/devilLaser.js';

// Registration order is hook order. Override individual fields by ID on
// a character or slot, including `create` to replace the implementation.
export const MECHANICS = {
    hitStop: {
        create: hitStop, enabled: true,
        normalFrames: 0, bigFrames: 4, blockFrames: 0, koFrames: 6,
    },
    sparks: {
        create: sparks, enabled: true,
        count: 9, lifetime: 10, radius: 32, width: 2,
        hitColor: '#ffdc83', blockColor: '#80edff',
    },
    comboPopup: {
        create: comboPopup, enabled: true,
        lifetime: 34, comboWindowFrames: 110,
        hitColor: '#fda4af', bigColor: '#fbbf24', blockColor: '#93c5fd',
    },
    dashTrails: {
        create: dashTrails, enabled: true,
        minSpeed: 5.5, spawnEvery: 2, lifetime: 12,
        defaultColor: '#38bdf8',
    },
    moneyRain: {
        create: moneyRain, enabled: false,
        lifetime: 42,
    },
    lightningStrike: {
        create: lightningStrike, enabled: false,
        lifetime: 16,
    },
    devilLaser: {
        create: devilLaser, enabled: false,
        beamLength: 580, lifetime: 16,
    },
};
