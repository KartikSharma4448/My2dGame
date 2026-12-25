export function devilLaser({ config, fighter }) {
    const beams = [];
    let wasActive = false;

    return {
        update() {
            const isLaser = fighter.state === 'attack_active' && fighter.currentAttack?.name === 'heavyPunch';
            if (isLaser && !wasActive) {
                const dir = fighter.facingRight ? 1 : -1;
                const startX = fighter.x + (fighter.facingRight ? 142 : 108);
                const startY = fighter.y + 226;
                beams.push({
                    x: startX,
                    y: startY,
                    dir,
                    length: config.beamLength,
                    age: 0,
                    maxAge: config.lifetime,
                });
            }
            wasActive = isLaser;

            for (let i = beams.length - 1; i >= 0; i--) {
                if (++beams[i].age >= beams[i].maxAge) beams.splice(i, 1);
            }
        },
        draw(ctx) {
            for (const b of beams) {
                const t = b.age / b.maxAge;
                const alpha = 1 - t * 0.85;
                const reach = b.length * Math.min(1, (b.age + 1) / 3);
                const endX = b.x + b.dir * reach;
                const pulse = 1 + Math.sin(b.age * 1.8) * 0.25;

                ctx.save();
                ctx.globalAlpha = Math.max(0, alpha);
                ctx.lineCap = 'round';

                // Outer crimson-purple plasma beam
                ctx.strokeStyle = '#e11d48';
                ctx.shadowColor = '#c084fc';
                ctx.shadowBlur = 22;
                ctx.lineWidth = 18 * pulse * (1 - t * 0.5);
                ctx.beginPath();
                ctx.moveTo(b.x, b.y);
                ctx.lineTo(endX, b.y);
                ctx.stroke();

                // Wavy plasma helix around beam (like Devil Jin's laser)
                ctx.strokeStyle = '#f43f5e';
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                const steps = 18;
                for (let i = 0; i <= steps; i++) {
                    const st = i / steps;
                    const px = b.x + (endX - b.x) * st;
                    const py = b.y + Math.sin(st * Math.PI * 5 + b.age * 0.9) * 11 * (1 - t * 0.4);
                    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
                }
                ctx.stroke();

                // White-hot inner core
                ctx.strokeStyle = '#ffffff';
                ctx.shadowColor = '#ffffff';
                ctx.shadowBlur = 10;
                ctx.lineWidth = 6 * (1 - t * 0.4);
                ctx.beginPath();
                ctx.moveTo(b.x, b.y);
                ctx.lineTo(endX, b.y);
                ctx.stroke();

                // Eye/forehead flare burst
                ctx.fillStyle = '#ffffff';
                ctx.beginPath();
                ctx.arc(b.x, b.y, 11 * (1 - t * 0.5), 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();
            }
        },
        reset() {
            beams.length = 0;
            wasActive = false;
        },
    };
}
