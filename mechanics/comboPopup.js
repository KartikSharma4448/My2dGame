export function comboPopup({ config }) {
    const popups = [];
    let comboCount = 0;
    let comboResetFrames = 0;

    return {
        onHit({ target, blocked, big, ko, x, damage }) {
            const bounds = target.getHurtboxBounds();
            const y = bounds.y + 8;

            if (blocked) {
                comboCount = 0;
                comboResetFrames = 0;
                popups.push({
                    x, y, vy: -1.1, age: 0, maxAge: config.lifetime,
                    text: 'BLOCKED', color: config.blockColor, size: 13,
                });
                return;
            }

            comboCount += 1;
            comboResetFrames = config.comboWindowFrames;

            const dmgText = ko ? 'K.O.!' : `-${Math.round(damage ?? 0)}${big ? '!' : ''}`;
            popups.push({
                x, y, vy: -1.4, age: 0, maxAge: config.lifetime,
                text: dmgText,
                color: ko ? '#fde047' : (big ? config.bigColor : config.hitColor),
                size: ko ? 22 : (big ? 18 : 15),
            });

            if (comboCount >= 2) {
                popups.push({
                    x, y: y - 22, vy: -0.9, age: 0, maxAge: config.lifetime + 12,
                    text: `${comboCount} HIT COMBO!`,
                    color: '#fde047',
                    size: 14,
                });
            }
        },
        onReceiveHit({ blocked }) {
            if (!blocked) {
                comboCount = 0;
                comboResetFrames = 0;
            }
        },
        update() {
            if (comboResetFrames > 0) {
                comboResetFrames--;
                if (comboResetFrames === 0) comboCount = 0;
            }
            for (let i = popups.length - 1; i >= 0; i--) {
                const p = popups[i];
                p.y += p.vy;
                p.vy *= 0.96;
                if (++p.age >= p.maxAge) popups.splice(i, 1);
            }
        },
        draw(ctx) {
            ctx.textAlign = 'center';
            for (const p of popups) {
                const alpha = 1 - p.age / p.maxAge;
                ctx.globalAlpha = Math.max(0, alpha);
                ctx.font = `900 italic ${p.size}px "Jersey 10", sans-serif`;
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#09090b';
                ctx.strokeText(p.text, p.x, p.y);
                ctx.fillStyle = p.color;
                ctx.fillText(p.text, p.x, p.y);
            }
        },
        reset() {
            popups.length = 0;
            comboCount = 0;
            comboResetFrames = 0;
        },
    };
}
