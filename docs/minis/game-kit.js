export const WIDTH = 720;
export const HEIGHT = 480;
export const TAU = 2 * Math.PI;
export const colors = {
  night: '#0d172b', grid: '#192842', white: '#f4f8ff', muted: '#a1b5d8',
  lime: '#d9fa72', blue: '#7dcfff', pink: '#ff85ad', orange: '#ffc57a',
  purple: '#b5a0ff', green: '#63e6bb', red: '#ff7584',
};

export const clamp = (value, low, high) => Math.max(low, Math.min(high, value));
export const random = (low, high) => low + Math.random() * (high - low);
export const wrap = (value, size) => ((value % size) + size) % size;
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

export function circle(ctx, x, y, radius, color) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
}

export function box(ctx, x, y, width, height, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, width, height);
}

export function line(ctx, from, to, color, width = 2) {
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

export function label(ctx, text, x, y, color = colors.white, size = 17, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `700 ${size}px system-ui, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x, y);
}

export function grid(ctx, size = 40) {
  box(ctx, 0, 0, WIDTH, HEIGHT, colors.night);
  for (let x = size; x < WIDTH; x += size) box(ctx, x, 0, 1, HEIGHT, colors.grid);
  for (let y = size; y < HEIGHT; y += size) box(ctx, 0, y, WIDTH, 1, colors.grid);
}

export function steer(input, player, speed, dt, margin = 16) {
  let x = input.x;
  let y = input.y;
  if (input.pointer.down) {
    x = input.pointer.x - player.x;
    y = input.pointer.y - player.y;
  }
  const length = Math.hypot(x, y);
  if (length === 0) return;
  const step = input.pointer.down ? Math.min(length, speed * dt) : speed * dt;
  player.x = clamp(player.x + x / length * step, margin, WIDTH - margin);
  player.y = clamp(player.y + y / length * step, margin, HEIGHT - margin);
}
