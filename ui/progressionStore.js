const STORAGE_KEY = 'stickmanProgression_v1';

// Weakest -> Strongest progression order
export const UNLOCK_LADDER = [
    { id: 'shadow_volt', name: 'SHADOW VOLT', level: 1 },
    { id: 'player',      name: 'VOLT',        level: 2 },
    { id: 'enemy',       name: 'CINDER',      level: 3 },
    { id: 'jin2',        name: 'JIN KAZAMA',  level: 4 },
    { id: 'sheru_bhai',  name: 'SHERU BHAI',  level: 5 },
    { id: 'devil_jin',   name: 'DEVIL JIN',   level: 6 },
    { id: 'kartik',      name: 'KARTIK SHARMA', level: 7 },
];

export const ARCADE_STAGES = [
    { stage: 1, enemyId: 'player',     unlockId: 'player',     title: 'STAGE 1 • VS VOLT' },
    { stage: 2, enemyId: 'enemy',      unlockId: 'enemy',      title: 'STAGE 2 • VS CINDER' },
    { stage: 3, enemyId: 'jin2',       unlockId: 'jin2',       title: 'STAGE 3 • VS JIN KAZAMA' },
    { stage: 4, enemyId: 'sheru_bhai', unlockId: 'sheru_bhai', title: 'STAGE 4 • VS SHERU BHAI' },
    { stage: 5, enemyId: 'devil_jin',  unlockId: 'devil_jin',  title: 'STAGE 5 • VS DEVIL JIN' },
    { stage: 6, enemyId: 'kartik',     unlockId: 'kartik',     title: 'GOD BOSS • VS KARTIK SHARMA' },
];

export default class ProgressionStore {
    constructor(storage = window.localStorage) {
        this._storage = storage;
        this._state = this._read();
    }

    _read() {
        try {
            const raw = this._storage?.getItem(STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (Array.isArray(parsed.unlockedIds) && parsed.unlockedIds.length > 0) {
                    return {
                        unlockedIds: parsed.unlockedIds,
                        currentStage: Math.max(1, Math.min(ARCADE_STAGES.length, parsed.currentStage || 1)),
                        arcadeClears: parsed.arcadeClears || 0,
                    };
                }
            }
        } catch { /* ignore */ }
        // Only the weakest character (Shadow Volt) is unlocked by default!
        return { unlockedIds: ['shadow_volt'], currentStage: 1, arcadeClears: 0 };
    }

    _save() {
        try {
            this._storage?.setItem(STORAGE_KEY, JSON.stringify(this._state));
        } catch { /* ignore */ }
    }

    isUnlocked() {
        return true;
    }

    getUnlockLevel(charId) {
        return UNLOCK_LADDER.find(c => c.id === charId)?.level ?? 1;
    }

    getUnlockedIds() {
        return [...this._state.unlockedIds];
    }

    getCurrentStage() {
        return ARCADE_STAGES[this._state.currentStage - 1] || ARCADE_STAGES[0];
    }

    getStageNumber() {
        return this._state.currentStage;
    }

    getArcadeClears() {
        return this._state.arcadeClears;
    }

    /**
     * Called when player wins an Arcade match. Unlocks the stage's opponent
     * and advances to the next stage (or wraps/completes tournament).
     * @returns {{ unlockedName: string | null, tournamentClear: boolean }}
     */
    completeCurrentStage() {
        const stage = this.getCurrentStage();
        let unlockedName = null;
        if (!this._state.unlockedIds.includes(stage.unlockId)) {
            this._state.unlockedIds.push(stage.unlockId);
            unlockedName = UNLOCK_LADDER.find(c => c.id === stage.unlockId)?.name ?? stage.unlockId;
        }

        let tournamentClear = false;
        if (this._state.currentStage < ARCADE_STAGES.length) {
            this._state.currentStage += 1;
        } else {
            this._state.arcadeClears += 1;
            this._state.currentStage = 1;
            tournamentClear = true;
        }
        this._save();
        return { unlockedName, tournamentClear };
    }
}
