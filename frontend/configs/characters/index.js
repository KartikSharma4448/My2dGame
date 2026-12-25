import { PLAYER_CHARACTER } from './player.js';
import { ENEMY_CHARACTER } from './enemy.js';
import { SHADOW_VOLT_CHARACTER } from './shadowVolt.js';
import { SHERU_BHAI_CHARACTER } from './sheruBhai.js';
import { JIN2_CHARACTER } from './jin2.js';
import { DEVIL_JIN_CHARACTER } from './devilJin.js';
import { KARTIK_CHARACTER } from './kartik.js';

/**
 * Character registry — the single place that lists every playable/spawnable
 * character. Adding a character = add a file in configs/characters/ with a
 * `character.doc`-shaped config, then register it in CHARACTERS. The image
 * manifest (configs/assets.js) and factories read from this list.
 */
export const CHARACTERS = Object.freeze([
    PLAYER_CHARACTER,
    ENEMY_CHARACTER,
    SHADOW_VOLT_CHARACTER,
    SHERU_BHAI_CHARACTER,
    JIN2_CHARACTER,
    DEVIL_JIN_CHARACTER,
    KARTIK_CHARACTER,
]);

/** id → character config lookup. */
export const CHARACTER_MAP = new Map(CHARACTERS.map(c => [c.id, c]));
if (CHARACTER_MAP.size !== CHARACTERS.length) throw new Error('Duplicate character ID');

/** Resolve a character config by id (returns null when unknown). */
export function getCharacter(id) {
    return CHARACTER_MAP.get(id) ?? null;
}
