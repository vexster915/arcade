import { WIDTH, HEIGHT, TAU, colors, clamp, random, wrap, distance, circle, grid, label, box, line, steer } from './game-kit.js';

export const sproutSwarm = {
  name: 'Sprout Swarm',
  controls: 'Move with WASD, arrow keys, or by holding the board. Your sprout fires automatically. Collect seeds to upgrade and survive for 75 seconds.',
  create() {
    const player = { x: WIDTH / 2, y: HEIGHT / 2, hp: 5 };
    let enemies = [];
    let shots = [];
    let seeds = [];
    let elapsed = 0;
    let spawn = 0;
    let fire = 0;
    let invincible = 0;
    let collected = 0;
    let defeated = 0;
    return {
      update(dt, input) {
        elapsed += dt;
        spawn -= dt;
        fire -= dt;
        invincible -= dt;
        steer(input, player, 195, dt);
        if (spawn <= 0 && enemies.length < 90) {
          const edge = Math.floor(random(0, 4));
          const x = edge < 2 ? random(0, WIDTH) : edge === 2 ? -15 : WIDTH + 15;
          const y = edge < 2 ? (edge ? -15 : HEIGHT + 15) : random(0, HEIGHT);
          const tough = elapsed > 16 && Math.random() < .25;
          enemies.push({ x, y, size: tough ? 16 : 11, hp: tough ? 3 : 1, speed: random(44, 77) + elapsed * .55 });
          spawn = Math.max(.19, .82 - elapsed * .008);
        }
        if (fire <= 0 && enemies.length) {
          const target = enemies.reduce((nearest, enemy) => distance(player, enemy) < distance(player, nearest) ? enemy : nearest);
          const angle = Math.atan2(target.y - player.y, target.x - player.x);
          shots.push({ x: player.x, y: player.y, dx: Math.cos(angle) * 420, dy: Math.sin(angle) * 420, life: 1.3 });
          fire = Math.max(.12, .46 - Math.floor(collected / 5) * .055);
        }
        for (const enemy of enemies) {
          const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
          enemy.x += Math.cos(angle) * enemy.speed * dt;
          enemy.y += Math.sin(angle) * enemy.speed * dt;
          if (invincible <= 0 && distance(player, enemy) < enemy.size + 11) {
            player.hp--;
            invincible = 1;
          }
        }
        for (const shot of shots) {
          shot.x += shot.dx * dt;
          shot.y += shot.dy * dt;
          shot.life -= dt;
          const hit = enemies.find(enemy => enemy.hp > 0 && distance(enemy, shot) < enemy.size + 4);
          if (!hit) continue;
          shot.life = 0;
          hit.hp -= 1 + Math.floor(collected / 15);
          if (hit.hp <= 0) {
            defeated++;
            seeds.push({ x: hit.x, y: hit.y, life: 12 });
          }
        }
        enemies = enemies.filter(enemy => enemy.hp > 0);
        shots = shots.filter(shot => shot.life > 0);
        seeds = seeds.filter(seed => {
          seed.life -= dt;
          if (distance(player, seed) >= 27) return seed.life > 0;
          collected++;
          if (collected % 10 === 0) player.hp = Math.min(5, player.hp + 1);
          return false;
        });
        if (player.hp <= 0) return `${defeated} pests cleared`;
        if (elapsed >= 75) return 'Garden saved!';
      },
      draw(ctx) {
        grid(ctx);
        for (const seed of seeds) circle(ctx, seed.x, seed.y, 4, colors.orange);
        for (const shot of shots) circle(ctx, shot.x, shot.y, 4, colors.lime);
        for (const enemy of enemies) {
          circle(ctx, enemy.x, enemy.y, enemy.size, enemy.size > 12 ? colors.purple : colors.pink);
          circle(ctx, enemy.x - 3, enemy.y - 2, 2, colors.night);
          circle(ctx, enemy.x + 3, enemy.y - 2, 2, colors.night);
        }
        const blink = invincible > 0 && Math.floor(invincible * 12) % 2;
        circle(ctx, player.x, player.y, 13, blink ? colors.muted : colors.green);
        line(ctx, player, { x: player.x + 5, y: player.y - 20 }, colors.green, 3);
        circle(ctx, player.x + 7, player.y - 17, 6, colors.lime);
        label(ctx, `HP ${player.hp}    Seeds ${collected}`, 16, 22);
        label(ctx, `${Math.max(0, Math.ceil(75 - elapsed))}s`, WIDTH - 16, 22, colors.lime, 22, 'right');
      },
    };
  },
};

export const orbitSalvage = {
  name: 'Orbit Salvage',
  controls: 'Turn with left/right, thrust with up and fire with Space. On touch, hold the board to thrust and fire toward that point. Clear three fields of debris.',
  create() {
    const ship = { x: WIDTH / 2, y: HEIGHT / 2, angle: -TAU / 4, vx: 0, vy: 0 };
    let wave = 1;
    let lives = 3;
    let cooldown = 0;
    let grace = 1;
    let shots = [];
    let rocks = [];
    function rock(x, y, r) {
      const angle = random(0, TAU);
      const speed = random(28, 63) * (33 / r) ** .4;
      return { x, y, r, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, angle, shape: Array.from({ length: 7 }, () => random(.78, 1.13)) };
    }
    function fillWave() {
      rocks = Array.from({ length: wave + 3 }, (_, i) => rock(i % 2 ? 35 : WIDTH - 35, random(40, HEIGHT - 40), 30));
    }
    fillWave();
    return {
      update(dt, input) {
        grace -= dt;
        cooldown -= dt;
        ship.angle += input.x * 3.8 * dt;
        if (input.pointer.down) ship.angle = Math.atan2(input.pointer.y - ship.y, input.pointer.x - ship.x);
        if (input.y < 0 || input.pointer.down) {
          ship.vx += Math.cos(ship.angle) * 230 * dt;
          ship.vy += Math.sin(ship.angle) * 230 * dt;
        }
        const drag = Math.pow(.46, dt);
        ship.vx *= drag;
        ship.vy *= drag;
        if ((input.action || input.pointer.down) && cooldown <= 0) {
          shots.push({ x: ship.x, y: ship.y, vx: Math.cos(ship.angle) * 410, vy: Math.sin(ship.angle) * 410, life: .85 });
          cooldown = .18;
        }
        for (const body of [ship, ...rocks, ...shots]) {
          body.x = wrap(body.x + body.vx * dt, WIDTH);
          body.y = wrap(body.y + body.vy * dt, HEIGHT);
        }
        for (const shot of shots) {
          shot.life -= dt;
          const index = rocks.findIndex(body => distance(body, shot) < body.r);
          if (index < 0) continue;
          const [hit] = rocks.splice(index, 1);
          if (hit.r > 17) rocks.push(rock(hit.x, hit.y, hit.r * .56), rock(hit.x, hit.y, hit.r * .56));
          shot.life = 0;
        }
        shots = shots.filter(shot => shot.life > 0);
        if (grace <= 0 && rocks.some(body => distance(body, ship) < body.r + 8)) {
          if (--lives <= 0) return 'Ship lost';
          ship.x = WIDTH / 2;
          ship.y = HEIGHT / 2;
          ship.vx = ship.vy = 0;
          grace = 1.6;
        }
        if (!rocks.length) {
          if (++wave > 3) return 'Orbit cleared!';
          grace = 1.6;
          fillWave();
        }
      },
      draw(ctx) {
        grid(ctx, 60);
        for (const body of rocks) {
          ctx.beginPath();
          body.shape.forEach((scale, i) => {
            const angle = body.angle + i * TAU / body.shape.length;
            ctx.lineTo(body.x + Math.cos(angle) * body.r * scale, body.y + Math.sin(angle) * body.r * scale);
          });
          ctx.closePath();
          ctx.strokeStyle = colors.blue;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        for (const shot of shots) circle(ctx, shot.x, shot.y, 3, colors.lime);
        ctx.save();
        ctx.translate(ship.x, ship.y);
        ctx.rotate(ship.angle);
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-10, -9);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-10, 9);
        ctx.closePath();
        ctx.fillStyle = grace > 0 && Math.floor(grace * 10) % 2 ? colors.muted : colors.lime;
        ctx.fill();
        ctx.restore();
        label(ctx, `Hull ${lives}    Field ${wave} / 3`, 16, 22);
      },
    };
  },
};

export const meteorGuard = {
  name: 'Meteor Guard',
  controls: 'Click or tap above the outposts to intercept falling meteors. Each blast expands. Keep at least one outpost standing for 45 seconds.',
  create() {
    const bases = Array.from({ length: 5 }, (_, i) => ({ x: 72 + i * 144, intact: true }));
    let meteors = [];
    let blasts = [];
    let elapsed = 0;
    let next = .4;
    let cooldown = 0;
    let stopped = 0;
    return {
      update(dt, input) {
        elapsed += dt;
        next -= dt;
        cooldown -= dt;
        if (input.tap && cooldown <= 0) {
          blasts.push({ x: input.tap.x, y: input.tap.y, age: 0 });
          cooldown = .21;
        }
        if (next <= 0) {
          const candidates = bases.filter(base => base.intact);
          const base = candidates[Math.floor(random(0, candidates.length))];
          if (!base) return `${stopped} meteors intercepted`;
          const x = random(0, WIDTH);
          const dy = random(78, 117) + elapsed * 1.55;
          meteors.push({ x, y: -10, vx: (base.x - x) * dy / 450, vy: dy, base });
          next = Math.max(.23, .7 - elapsed * .01);
        }
        for (const blast of blasts) blast.age += dt;
        blasts = blasts.filter(blast => blast.age < .48);
        meteors = meteors.filter(meteor => {
          meteor.x += meteor.vx * dt;
          meteor.y += meteor.vy * dt;
          if (blasts.some(blast => distance(blast, meteor) < blast.age * 145 + 7)) {
            stopped++;
            return false;
          }
          if (meteor.y < 440) return true;
          meteor.base.intact = false;
          return false;
        });
        if (bases.every(base => !base.intact)) return `${stopped} meteors intercepted`;
        if (elapsed >= 45) return 'Outposts defended!';
      },
      draw(ctx) {
        grid(ctx, 60);
        box(ctx, 0, 450, WIDTH, HEIGHT - 450, '#273855');
        for (const base of bases) {
          box(ctx, base.x - 24, base.intact ? 429 : 445, 48, base.intact ? 25 : 9, base.intact ? colors.green : colors.red);
          if (base.intact) box(ctx, base.x - 9, 433, 18, 7, colors.night);
        }
        for (const blast of blasts) {
          ctx.globalAlpha = Math.max(0, .85 - blast.age * 1.6);
          circle(ctx, blast.x, blast.y, blast.age * 145 + 2, colors.blue);
          ctx.globalAlpha = 1;
        }
        for (const meteor of meteors) {
          line(ctx, { x: meteor.x - meteor.vx * .13, y: meteor.y - meteor.vy * .13 }, meteor, colors.red, 4);
          circle(ctx, meteor.x, meteor.y, 5, colors.orange);
        }
        label(ctx, `Intercepted ${stopped}`, 16, 22);
        label(ctx, `${Math.max(0, Math.ceil(45 - elapsed))}s`, WIDTH - 16, 22, colors.lime, 22, 'right');
      },
    };
  },
};

export const cometCatcher = {
  name: 'Comet Catcher',
  controls: 'Use left/right or drag the cradle. Catch 30 golden comets and steer clear of the rocks.',
  create() {
    let x = WIDTH / 2;
    let elapsed = 0;
    let next = 0;
    let caught = 0;
    let shield = 3;
    let bits = [];
    return {
      update(dt, input) {
        elapsed += dt;
        next -= dt;
        x = clamp(input.pointer.down ? input.pointer.x : x + input.x * 380 * dt, 45, WIDTH - 45);
        if (next <= 0) {
          bits.push({ x: random(15, WIDTH - 15), y: -12, speed: random(125, 205) + elapsed * 1.9, rock: Math.random() < .37 });
          next = Math.max(.15, .46 - elapsed * .004);
        }
        bits = bits.filter(bit => {
          bit.y += bit.speed * dt;
          if (bit.y > 420 && bit.y < 449 && Math.abs(x - bit.x) < 52) {
            if (bit.rock) shield--;
            else caught++;
            return false;
          }
          return bit.y < HEIGHT + 15;
        });
        if (shield <= 0) return `${caught} comets caught`;
        if (caught >= 30) return 'Cradle full!';
      },
      draw(ctx) {
        grid(ctx, 60);
        for (const bit of bits) {
          if (bit.rock) box(ctx, bit.x - 7, bit.y - 7, 14, 14, colors.purple);
          else {
            line(ctx, { x: bit.x, y: bit.y - 17 }, bit, colors.orange, 3);
            circle(ctx, bit.x, bit.y, 6, colors.lime);
          }
        }
        box(ctx, x - 45, 428, 90, 16, colors.blue);
        box(ctx, x - 36, 427, 72, 6, colors.night);
        label(ctx, `Comets ${caught} / 30    Shield ${shield}`, 16, 22);
      },
    };
  },
};
