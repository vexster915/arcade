import { WIDTH, HEIGHT, colors, clamp, random, distance, overlaps, grid, label, box, circle, line } from './game-kit.js';

export const neonRally = {
  name: 'Neon Rally',
  controls: 'Tap left/right to switch lanes, or tap a lane on the road. Dodge traffic, grab the glowing markers and finish the 45-second race.',
  create() {
    const roadLeft = 120;
    const laneWidth = 120;
    const laneCount = 4;
    const laneCenter = lane => roadLeft + laneWidth * (lane + .5);
    let lane = 1;
    let x = laneCenter(lane);
    let elapsed = 0;
    let spawn = .65;
    let score = 0;
    let traffic = [];
    return {
      update(dt, input) {
        elapsed += dt;
        spawn -= dt;
        if (input.pressed.has('left')) lane = Math.max(0, lane - 1);
        if (input.pressed.has('right')) lane = Math.min(laneCount - 1, lane + 1);
        if (input.tap) lane = clamp(Math.floor((input.tap.x - roadLeft) / laneWidth), 0, laneCount - 1);
        x += (laneCenter(lane) - x) * Math.min(1, dt * 16);
        if (spawn <= 0) {
          traffic.push({ x: laneCenter(Math.floor(random(0, laneCount))), y: -60, marker: Math.random() < .31 });
          spawn = Math.max(.26, .7 - elapsed * .009);
        }
        for (const car of traffic) {
          car.y += (215 + elapsed * 5.5) * dt;
          if (Math.abs(car.y - 405) >= (car.marker ? 35 : 52) || Math.abs(car.x - x) >= 46) continue;
          if (!car.marker) return `Rally ended · ${score} markers`;
          car.y = HEIGHT + 61;
          score++;
        }
        traffic = traffic.filter(car => car.y < HEIGHT + 60);
        if (elapsed >= 45) return `Finish line · ${score} markers!`;
      },
      draw(ctx) {
        box(ctx, 0, 0, WIDTH, HEIGHT, colors.night);
        box(ctx, roadLeft, 0, laneCount * laneWidth, HEIGHT, '#1d2941');
        for (let i = 0; i <= laneCount; i++) {
          const edge = roadLeft + laneWidth * i;
          if (i === 0 || i === laneCount) box(ctx, edge - 2, 0, 4, HEIGHT, colors.purple);
          else for (let y = (elapsed * 245) % 64 - 64; y < HEIGHT; y += 64) box(ctx, edge - 1, y, 2, 28, colors.muted);
        }
        for (const car of traffic) {
          if (car.marker) circle(ctx, car.x, car.y, 10, colors.orange);
          else {
            box(ctx, car.x - 25, car.y - 30, 50, 60, colors.pink);
            box(ctx, car.x - 17, car.y - 9, 34, 18, colors.night);
          }
        }
        box(ctx, x - 23, 374, 46, 62, colors.green);
        box(ctx, x - 15, 383, 30, 18, colors.night);
        label(ctx, `${Math.max(0, Math.ceil(45 - elapsed))}s`, 17, 26, colors.lime, 24);
        label(ctx, `Score ${score}`, WIDTH - 16, 26, colors.white, 17, 'right');
      },
    };
  },
};

export const ridgeRunner = {
  name: 'Ridge Runner',
  controls: 'Press Space, Up, or tap to jump. Get across the ridge by clearing 20 obstacles.',
  create() {
    const ground = 390;
    const runner = { x: 104, y: ground - 38, w: 34, h: 38 };
    let velocity = 0;
    let cleared = 0;
    let elapsed = 0;
    let delay = 1.2;
    let obstacles = [];
    return {
      update(dt, input) {
        elapsed += dt;
        delay -= dt;
        if (runner.y >= ground - runner.h && (input.pressed.has('up') || input.pressed.has('action') || input.tap)) velocity = -490;
        velocity += 1350 * dt;
        runner.y = Math.min(ground - runner.h, runner.y + velocity * dt);
        if (delay < 0) {
          const h = random(27, 64);
          obstacles.push({ x: WIDTH + 20, y: ground - h, w: random(23, 49), h, passed: false });
          delay = random(1, 1.58);
        }
        for (const obstacle of obstacles) {
          obstacle.x -= (225 + elapsed * 3.8) * dt;
          if (overlaps(runner, obstacle)) return `${cleared} jumps cleared`;
          if (!obstacle.passed && obstacle.x + obstacle.w < runner.x) {
            obstacle.passed = true;
            cleared++;
          }
        }
        obstacles = obstacles.filter(obstacle => obstacle.x > -75);
        if (cleared >= 20) return 'Ridge crossed!';
      },
      draw(ctx) {
        box(ctx, 0, 0, WIDTH, HEIGHT, '#23263e');
        circle(ctx, 561, 131, 57, colors.orange);
        for (let i = 0; i < 5; i++) {
          const x = i * 195 - (elapsed * 26 % 195);
          ctx.beginPath();
          ctx.moveTo(x - 95, ground);
          ctx.lineTo(x + 53, 225 + i % 2 * 36);
          ctx.lineTo(x + 204, ground);
          ctx.fillStyle = '#424264';
          ctx.fill();
        }
        box(ctx, 0, ground, WIDTH, HEIGHT - ground, '#3b3051');
        box(ctx, 0, ground, WIDTH, 4, colors.purple);
        for (const obstacle of obstacles) box(ctx, obstacle.x, obstacle.y, obstacle.w, obstacle.h, colors.pink);
        box(ctx, runner.x, runner.y, runner.w, runner.h, colors.lime);
        box(ctx, runner.x + 20, runner.y + 9, 6, 6, colors.night);
        label(ctx, `Obstacles ${cleared} / 20`, 16, 22);
      },
    };
  },
};

export const coinClimb = {
  name: 'Coin Climb',
  controls: 'Move with left/right or hold either side of the board. You bounce automatically. Land on ledges and collect 12 coins without falling.',
  create() {
    const player = { x: WIDTH / 2, y: 384, vy: -430 };
    let camera = 0;
    let coins = 0;
    let platforms = [{ x: 260, y: 410, width: 200, coin: false }];
    function addLedge() {
      const prev = platforms.at(-1);
      const width = Math.max(78, 120 - coins * 3);
      const center = clamp(prev.x + prev.width / 2 + random(-160, 160), 60, WIDTH - 60);
      platforms.push({ x: center - width / 2, y: prev.y - random(64, 86), width, coin: true });
    }
    for (let i = 0; i < 8; i++) addLedge();
    return {
      update(dt, input) {
        const direction = input.pointer.down ? Math.sign(input.pointer.x - WIDTH / 2) : input.x;
        const oldY = player.y;
        player.x = clamp(player.x + direction * 275 * dt, 13, WIDTH - 13);
        player.vy += 1030 * dt;
        player.y += player.vy * dt;
        for (const ledge of platforms) {
          if (ledge.coin && distance(player, { x: ledge.x + ledge.width / 2, y: ledge.y - 28 }) < 25) {
            ledge.coin = false;
            coins++;
          }
          if (player.vy > 0 && oldY + 12 <= ledge.y && player.y + 12 >= ledge.y && player.x + 9 > ledge.x && player.x - 9 < ledge.x + ledge.width) {
            player.y = ledge.y - 12;
            player.vy = -450;
          }
        }
        camera = Math.min(camera, player.y - 195);
        while (platforms.at(-1).y > camera - 75) addLedge();
        platforms = platforms.filter(ledge => ledge.y < camera + HEIGHT + 75);
        if (player.y > camera + HEIGHT + 22) return `${coins} coins collected`;
        if (coins >= 12) return 'Coin climb complete!';
      },
      draw(ctx) {
        grid(ctx, 48);
        for (const ledge of platforms) {
          const y = ledge.y - camera;
          box(ctx, ledge.x, y, ledge.width, 10, colors.blue);
          if (ledge.coin) {
            circle(ctx, ledge.x + ledge.width / 2, y - 28, 9, colors.orange);
            box(ctx, ledge.x + ledge.width / 2 - 1, y - 32, 2, 8, colors.night);
          }
        }
        circle(ctx, player.x, player.y - camera, 12, colors.lime);
        label(ctx, `Coins ${coins} / 12`, 16, 22);
      },
    };
  },
};

export const pinpoint = {
  name: 'Pinpoint',
  controls: 'Click or tap targets before they shrink. Larger streaks earn more points. You have 30 seconds.',
  create() {
    let target;
    let elapsed = 0;
    let score = 0;
    let streak = 0;
    let hits = 0;
    function placeTarget() {
      const life = Math.max(.58, 1.68 - hits * .045);
      target = { x: random(52, WIDTH - 52), y: random(72, HEIGHT - 52), life, total: life };
    }
    placeTarget();
    const radius = () => 11 + 24 * Math.max(0, target.life / target.total);
    return {
      update(dt, input) {
        elapsed += dt;
        target.life -= dt;
        if (input.tap && distance(target, input.tap) <= radius()) {
          hits++;
          streak++;
          score += 10 + Math.min(streak - 1, 10) * 2;
          placeTarget();
        } else if (input.tap || target.life <= 0) {
          streak = 0;
          if (target.life <= 0) placeTarget();
        }
        if (elapsed >= 30) return `${score} points · ${hits} hits`;
      },
      draw(ctx) {
        grid(ctx);
        const r = radius();
        circle(ctx, target.x, target.y, r, colors.pink);
        circle(ctx, target.x, target.y, r * .65, colors.night);
        circle(ctx, target.x, target.y, r * .35, colors.orange);
        line(ctx, { x: 0, y: 45 }, { x: WIDTH * Math.max(0, 1 - elapsed / 30), y: 45 }, colors.lime, 3);
        label(ctx, `${score} pts    Streak ${streak}`, 16, 22);
        label(ctx, `${Math.max(0, Math.ceil(30 - elapsed))}s`, WIDTH - 16, 22, colors.lime, 22, 'right');
      },
    };
  },
};
