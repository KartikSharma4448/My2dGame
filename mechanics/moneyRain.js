import { CONFIG } from '../configs/config.js';

export function moneyRain({ config }) {
    const notes = [];

    function spawnNote(x, y, vx, vy, emoji, size = 16) {
        notes.push({
            x, y, vx, vy,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 0.22,
            age: 0,
            maxAge: config.lifetime + Math.floor(Math.random() * 18),
            emoji,
            size,
        });
    }

    return {
        onHit({ target, blocked, big, ko, x }) {
            if (blocked) return;
            const bounds = target.getHurtboxBounds();
            const cy = bounds.y + bounds.height * 0.4;

            // Burst money notes & coins from hit
            const burstCount = big || ko ? 12 : 5;
            for (let i = 0; i < burstCount; i++) {
                const ang = Math.random() * Math.PI * 2;
                const spd = 2 + Math.random() * 4.5;
                spawnNote(
                    x, cy,
                    Math.cos(ang) * spd,
                    Math.sin(ang) * spd - 2.2,
                    i % 3 === 0 ? '🪙' : '💵',
                    big ? 18 : 15
                );
            }

            // Special Money Rain across the arena on Heavy Punch / KO!
            if (big || ko) {
                for (let i = 0; i < 14; i++) {
                    spawnNote(
                        40 + Math.random() * (CONFIG.canvasWidth - 80),
                        -10 - Math.random() * 50,
                        (Math.random() - 0.5) * 1.4,
                        1.8 + Math.random() * 2.2,
                        i % 4 === 0 ? '💰' : '💵',
                        17
                    );
                }
            }
        },
        update() {
            for (let i = notes.length - 1; i >= 0; i--) {
                const n = notes[i];
                n.x += n.vx;
                n.y += n.vy;
                n.vy += 0.08;
                n.rot += n.vrot;
                if (++n.age >= n.maxAge) notes.splice(i, 1);
            }
        },
        draw(ctx) {
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            for (const n of notes) {
                const alpha = 1 - n.age / n.maxAge;
                ctx.save();
                ctx.globalAlpha = Math.max(0, alpha);
                ctx.translate(n.x, n.y);
                ctx.rotate(n.rot);
                ctx.font = `${n.size}px sans-serif`;
                ctx.fillText(n.emoji, 0, 0);
                ctx.restore();
            }
        },
        reset() {
            notes.length = 0;
        },
    };
}
