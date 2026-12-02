import { WIDTH, HEIGHT, colors, clamp, random, grid, label, box, circle } from './game-kit.js';

export const bubbleBreaker = {
  name: 'Bubble Breaker',
  controls: 'Move the paddle with left/right or drag. Press Space or tap to serve. Clear the bubble wall with three balls.',
  create() {
    let x = WIDTH / 2;
    let ball;
    let lives = 3;
    let served = false;
    let bubbles = Array.from({ length: 48 }, (_, i) => ({
      x: 52 + i % 12 * 56, y: 76 + Math.floor(i / 12) * 44,
      color: [colors.pink, colors.orange, colors.green, colors.blue][Math.floor(i / 12)],
    }));
    function resetBall() {
      ball = { x, y: 419, vx: random(90, 160), vy: -270 };
      served = false;
    }
    resetBall();
    return {
      update(dt, input) {
        x = clamp(input.pointer.down ? input.pointer.x : x + input.x * 445 * dt, 55, WIDTH - 55);
        if (!served) {
          ball.x = x;
          served = input.pressed.has('action') || Boolean(input.tap);
          return;
        }
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x < 8 || ball.x > WIDTH - 8) {
          ball.x = clamp(ball.x, 8, WIDTH - 8);
          ball.vx *= -1;
        }
        if (ball.y < 8) { ball.y = 8; ball.vy = Math.abs(ball.vy); }
        if (ball.vy > 0 && ball.y >= 428 && ball.y < 446 && Math.abs(ball.x - x) <= 60) {
          ball.y = 428;
          ball.vx = clamp((ball.x - x) / 55, -1, 1) * 320;
          ball.vy = -Math.min(425, Math.abs(ball.vy) + 9);
        }
        const hit = bubbles.findIndex(bubble => Math.hypot(ball.x - bubble.x, ball.y - bubble.y) < 25);
        if (hit >= 0) {
          const [bubble] = bubbles.splice(hit, 1);
          if (Math.abs(ball.x - bubble.x) > Math.abs(ball.y - bubble.y)) ball.vx *= -1;
          else ball.vy *= -1;
        }
        if (!bubbles.length) return 'Wall cleared!';
        if (ball.y > HEIGHT + 14) {
          if (--lives <= 0) return `${48 - bubbles.length} bubbles popped`;
          resetBall();
        }
      },
      draw(ctx) {
        grid(ctx, 48);
        for (const bubble of bubbles) {
          circle(ctx, bubble.x, bubble.y, 18, bubble.color);
          circle(ctx, bubble.x - 5, bubble.y - 6, 4, colors.white);
        }
        box(ctx, x - 55, 436, 110, 13, colors.purple);
        circle(ctx, ball.x, ball.y, 8, colors.lime);
        label(ctx, `Popped ${48 - bubbles.length} / 48    Balls ${lives}`, 16, 22);
        if (!served) label(ctx, 'Space or tap to serve', WIDTH / 2, 350, colors.white, 17, 'center');
      },
    };
  },
};

const directions = new Map([
  ['left', { x: -1, y: 0 }], ['right', { x: 1, y: 0 }],
  ['up', { x: 0, y: -1 }], ['down', { x: 0, y: 1 }],
]);
const cellKey = (x, y, columns) => y * columns + x;

function pointDirection(input, from, cellSize, boardTop) {
  if (!input.tap) return [...input.pressed].reverse().map(key => directions.get(key)).find(Boolean);
  const x = input.tap.x / cellSize - from.x - .5;
  const y = (input.tap.y - boardTop) / cellSize - from.y - .5;
  if (Math.max(Math.abs(x), Math.abs(y)) < .5) return;
  return Math.abs(x) > Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) };
}

export const gridSnake = {
  name: 'Grid Snake',
  controls: 'Use WASD or arrow keys to turn. You can also tap in the direction you want to go. Eat 20 fruit without hitting the wall or your tail.',
  create() {
    const size = 24;
    const top = 48;
    const cols = WIDTH / size;
    const rows = (HEIGHT - top) / size;
    const snake = [{ x: 7, y: 8 }, { x: 6, y: 8 }, { x: 5, y: 8 }];
    let fruit = { x: 17, y: 8 };
    let heading = directions.get('right');
    let next = heading;
    let clock = 0;
    let eaten = 0;
    return {
      update(dt, input) {
        const wanted = pointDirection(input, snake[0], size, top);
        if (wanted && heading.x * wanted.x + heading.y * wanted.y === 0) next = wanted;
        clock += dt;
        const step = Math.max(.065, .155 - eaten * .004);
        if (clock < step) return;
        clock -= step;
        heading = next;
        const head = { x: snake[0].x + heading.x, y: snake[0].y + heading.y };
        const foundFruit = head.x === fruit.x && head.y === fruit.y;
        if (!foundFruit) snake.pop();
        const outside = head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows;
        if (outside || snake.some(part => part.x === head.x && part.y === head.y)) return `${eaten} fruit collected`;
        snake.unshift(head);
        if (foundFruit) {
          if (++eaten === 20) return 'Fruit basket full!';
          do {
            fruit = { x: Math.floor(random(0, cols)), y: Math.floor(random(0, rows)) };
          } while (snake.some(part => part.x === fruit.x && part.y === fruit.y));
        }
      },
      draw(ctx) {
        grid(ctx, size);
        box(ctx, 0, 0, WIDTH, top, '#222f4a');
        for (const [i, part] of snake.entries()) box(ctx, part.x * size + 2, top + part.y * size + 2, size - 4, size - 4, i ? colors.green : colors.lime);
        circle(ctx, (fruit.x + .5) * size, top + (fruit.y + .5) * size, 9, colors.pink);
        label(ctx, `Fruit ${eaten} / 20`, 16, 23);
      },
    };
  },
};

export const pulsePong = {
  name: 'Pulse Pong',
  controls: 'Move the left paddle with up/down or drag. Hit the ball with an edge of the paddle to angle it. First to seven wins.',
  create() {
    const paddle = { y: HEIGHT / 2, points: 0 };
    const opponent = { y: HEIGHT / 2, points: 0 };
    let ball;
    let wait;
    function serve(direction) {
      ball = { x: WIDTH / 2, y: HEIGHT / 2, vx: direction * 260, vy: random(-100, 100) };
      wait = .75;
    }
    serve(-1);
    return {
      update(dt, input) {
        paddle.y = clamp(input.pointer.down ? input.pointer.y : paddle.y + input.y * 380 * dt, 48, HEIGHT - 48);
        const aim = ball.vx > 0 ? ball.y : HEIGHT / 2;
        opponent.y = clamp(opponent.y + clamp(aim - opponent.y, -245 * dt, 245 * dt), 48, HEIGHT - 48);
        wait -= dt;
        if (wait > 0) return;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.y < 9 || ball.y > HEIGHT - 9) {
          ball.y = clamp(ball.y, 9, HEIGHT - 9);
          ball.vy *= -1;
        }
        if (ball.vx < 0 && ball.x < 47 && ball.x > 20 && Math.abs(ball.y - paddle.y) < 54) {
          ball.x = 47;
          ball.vx = Math.min(535, -ball.vx + 18);
          ball.vy = (ball.y - paddle.y) * 7;
        }
        if (ball.vx > 0 && ball.x > WIDTH - 47 && ball.x < WIDTH - 20 && Math.abs(ball.y - opponent.y) < 50) {
          ball.x = WIDTH - 47;
          ball.vx = Math.max(-535, -ball.vx - 18);
          ball.vy = (ball.y - opponent.y) * 7 + random(-100, 100);
        }
        if (ball.x < -14) { opponent.points++; serve(-1); }
        if (ball.x > WIDTH + 14) { paddle.points++; serve(1); }
        if (opponent.points === 7 || paddle.points === 7) return `${paddle.points}-${opponent.points} � ${paddle.points === 7 ? 'You win!' : 'Rival wins'}`;
      },
      draw(ctx) {
        box(ctx, 0, 0, WIDTH, HEIGHT, colors.night);
        for (let y = 0; y < HEIGHT; y += 21) box(ctx, WIDTH / 2 - 1, y, 2, 11, colors.grid);
        box(ctx, 24, paddle.y - 48, 14, 96, colors.lime);
        box(ctx, WIDTH - 38, opponent.y - 44, 14, 88, colors.pink);
        circle(ctx, ball.x, ball.y, 9, colors.white);
        label(ctx, String(paddle.points), WIDTH / 2 - 44, 38, colors.lime, 34, 'center');
        label(ctx, String(opponent.points), WIDTH / 2 + 44, 38, colors.pink, 34, 'center');
      },
    };
  },
};

export const trailDuel = {
  name: 'Trail Duel',
  controls: 'Use WASD, the arrow keys or tap in the direction you want to turn. Box in the rival without hitting either trail. First to three wins.',
  create() {
    const size = 24;
    const top = 48;
    const cols = WIDTH / size;
    const rows = (HEIGHT - top) / size;
    const player = { x: 6, y: 9, heading: directions.get('right'), points: 0, color: colors.blue };
    const rival = { x: 23, y: 9, heading: directions.get('left'), points: 0, color: colors.pink };
    const occupied = new Map();
    let clock;
    let next;
    function round() {
      Object.assign(player, { x: 6, y: 9, heading: directions.get('right') });
      Object.assign(rival, { x: 23, y: 9, heading: directions.get('left') });
      occupied.clear();
      for (const rider of [player, rival]) occupied.set(cellKey(rider.x, rider.y, cols), rider.color);
      next = player.heading;
      clock = -.55;
    }
    function blocked(x, y) {
      return x < 0 || x >= cols || y < 0 || y >= rows || occupied.has(cellKey(x, y, cols));
    }
    function runLength(rider, heading) {
      let length = 0;
      while (length < 5 && !blocked(rider.x + heading.x * (length + 1), rider.y + heading.y * (length + 1))) length++;
      return length;
    }
    round();
    return {
      update(dt, input) {
        const wanted = pointDirection(input, player, size, top);
        if (wanted && player.heading.x * wanted.x + player.heading.y * wanted.y === 0) next = wanted;
        clock += dt;
        if (clock < .132) return;
        clock -= .132;
        player.heading = next;
        if (runLength(rival, rival.heading) < 2 || Math.random() < .05) {
          const options = [...directions.values()].filter(heading => heading.x * rival.heading.x + heading.y * rival.heading.y >= 0);
          options.sort((a, b) => runLength(rival, b) - runLength(rival, a));
          rival.heading = options[0];
        }
        for (const rider of [player, rival]) { rider.x += rider.heading.x; rider.y += rider.heading.y; }
        const tie = player.x === rival.x && player.y === rival.y;
        const playerHit = blocked(player.x, player.y);
        const rivalHit = blocked(rival.x, rival.y);
        if (tie || playerHit || rivalHit) {
          if (!tie && playerHit !== rivalHit) (playerHit ? rival : player).points++;
          if (player.points === 3) return 'You win the duel!';
          if (rival.points === 3) return 'Rival wins the duel';
          round();
          return;
        }
        for (const rider of [player, rival]) occupied.set(cellKey(rider.x, rider.y, cols), rider.color);
      },
      draw(ctx) {
        grid(ctx, size);
        box(ctx, 0, 0, WIDTH, top, '#222f4a');
        for (const [key, color] of occupied) box(ctx, key % cols * size + 3, top + Math.floor(key / cols) * size + 3, size - 6, size - 6, color);
        for (const rider of [player, rival]) circle(ctx, (rider.x + .5) * size, top + (rider.y + .5) * size, 6, colors.white);
        label(ctx, `You ${player.points}`, 16, 23, colors.blue);
        label(ctx, `Rival ${rival.points}`, WIDTH - 16, 23, colors.pink, 17, 'right');
      },
    };
  },
};
