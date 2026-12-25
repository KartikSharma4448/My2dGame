import { CONFIG } from '../configs/config.js';

function makeBolt(x1, y1, x2, y2, segments = 6, jitter = 18) {
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < segments; i++) {
        const t = i / segments;
        pts.push({
            x: x1 + (x2 - x1) * t + (Math.random() - 0.5) * jitter,
            y: y1 + (y2 - y1) * t + (Math.random() - 0.5) * jitter * 0.6,
        });
    }
    pts.push({ x: x2, y: y2 });
    return pts;
}

export function lightningStrike({ config }) {
    const bolts = [];

    return {
        onHit({ target, blocked, big, ko, x }) {
            const bounds = target.getHurtboxBounds();
            const cy = bounds.y + bounds.height * 0.45;
            const color = blocked ? '#7dd3fc' : (big || ko ? '#fef08a' : '#f87171');

            // Local crackle bolts around hit impact
            const count = big || ko ? 5 : 2;
            for (let i = 0; i < count; i++) {
                const ang = Math.random() * Math.PI * 2;
                const len = big ? 58 : 38;
                bolts.push({
                    pts: makeBolt(x, cy, x + Math.cos(ang) * len, cy + Math.sin(ang) * len, 5, 16),
                    age: 0,
                    maxAge: config.lifetime,
                    color,
                    width: big ? 3 : 2,
                });
            }

            // Sky-to-target lightning bolt on Heavy Punch / KO!
            if (!blocked && (big || ko)) {
                bolts.push({
                    pts: makeBolt(x + (Math.random() - 0.5) * 30, 0, x, CONFIG.groundY, 9, 28),
                    age: 0,
                    maxAge: config.lifetime + 4,
                    color: '#fef08a',
                    width: 4,
                });
            }
        },
        update() {
            for (let i = bolts.length - 1; i >= 0; i--) {
                if (++bolts[i].age >= bolts[i].maxAge) bolts.splice(i, 1);
            }
        },
        draw(ctx) {
            for (const b of bolts) {
                const alpha = 1 - b.age / b.maxAge;
                ctx.save();
                ctx.globalAlpha = Math.max(0, alpha);
                ctx.strokeStyle = b.color;
                ctx.shadowColor = b.color;
                ctx.shadowBlur = 14;
                ctx.lineWidth = b.width;
                ctx.lineCap = 'round';
                ctx.lineJoin = 'round';
                ctx.beginPath();
                b.pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
                ctx.stroke();

                // White-hot inner core
                ctx.strokeStyle = '#ffffff';
                ctx.lineWidth = Math.max(1, b.width * 0.45);
                ctx.stroke();
                ctx.restore();
            }
        },
        reset() {
            bolts.length = 0;
        },
    };
}
