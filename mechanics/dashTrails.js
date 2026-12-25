export function dashTrails({ config, fighter, character }) {
    const ghosts = [];
    let tick = 0;
    const trailColor = character.intro?.color || config.defaultColor;

    return {
        update() {
            tick++;
            const speed = Math.hypot(fighter.vx ?? 0, fighter.vy ?? 0);
            if (speed >= config.minSpeed && tick % config.spawnEvery === 0) {
                const bounds = fighter.getHurtboxBounds();
                ghosts.push({
                    x: bounds.x + bounds.width * 0.5,
                    y: bounds.y + bounds.height * 0.5,
                    w: bounds.width * 0.75,
                    h: bounds.height * 0.9,
                    age: 0,
                });
            }
            for (let i = ghosts.length - 1; i >= 0; i--) {
                if (++ghosts[i].age >= config.lifetime) ghosts.splice(i, 1);
            }
        },
        draw(ctx) {
            for (const g of ghosts) {
                const t = g.age / config.lifetime;
                ctx.globalAlpha = (1 - t) * 0.28;
                ctx.fillStyle = trailColor;
                ctx.beginPath();
                ctx.ellipse(g.x, g.y, g.w * 0.45, g.h * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
            }
        },
        reset() {
            ghosts.length = 0;
            tick = 0;
        },
    };
}
