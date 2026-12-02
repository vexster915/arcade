import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const games = [
  'blackbox', 'bridges', 'cube', 'dominosa', 'fifteen', 'filling', 'flip', 'flood',
  'galaxies', 'guess', 'inertia', 'keen', 'lightup', 'loopy', 'magnets', 'map',
  'mines', 'mosaic', 'net', 'netslide', 'palisade', 'pattern', 'pearl', 'pegs',
  'range', 'rect', 'samegame', 'signpost', 'singles', 'sixteen', 'slant', 'solo',
  'tents', 'towers', 'tracks', 'twiddle', 'undead', 'unequal', 'unruly', 'untangle',
];

if (process.argv[2] === '--targets') {
  console.log(games.join(' '));
} else {
  const [sourceDir, buildDir, destDir] = process.argv.slice(2);
  if (!sourceDir || !buildDir || !destDir) {
    throw new Error('Usage: node tools/prepare-puzzles.mjs PUZZLE_SOURCE PUZZLE_BUILD OUTPUT');
  }
  const source = resolve(sourceDir);
  const build = resolve(buildDir);
  const dest = resolve(destDir);
  await mkdir(dest, { recursive: true });
  await copyFile(resolve(source, 'LICENCE'), resolve(dest, 'LICENSE.txt'));

  // The upstream generator provides the controls and each game's instructions.
  execFileSync('perl', [
    resolve(source, 'html/jspage.pl'),
    resolve(source, 'LICENCE'),
    ...games.map(game => resolve(source, 'html', `${game}.html`)),
  ], { cwd: dest, stdio: 'inherit' });

  for (const game of games) {
    const pagePath = resolve(dest, `${game}.html`);
    const page = await readFile(pagePath, 'utf8');
    const board = /<div id="resizable">[\s\S]*?<\/svg>\s*<\/div>/;
    if (!board.test(page)) throw new Error(`Could not find the board for ${game}`);
    const html = page
      .replace('</head>', '<meta name="viewport" content="width=device-width, initial-scale=1">\n<link rel="stylesheet" href="./arcade-puzzles.css">\n</head>')
      .replace(board, '<div id="puzzlecanvascontain"><canvas id="puzzlecanvas" tabindex="0" aria-label="Puzzle board"></canvas></div>\n  <div id="statusbar"></div>')
      .replace(/<p>\s*Link to this puzzle:[\s\S]*?<\/p>/, '<span hidden><a id="permalink-desc"></a><a id="permalink-seed"></a></span>')
      .replace(/<h1 align=center>[^<]+<\/h1>\s*<h2 align=center>[^<]+<\/h2>\s*<hr>/, '')
      .replace('<hr>\n\n', '<details class="puzzle-help"><summary>How to play</summary>\n')
      .replace(/<p align="center">\s*<a href="\.\.\/doc\/[\s\S]*?<\/body>/, '<p>Simon Tatham&apos;s Portable Puzzle Collection. <a href="./LICENSE.txt">License</a></p>\n</details>\n</body>');
    if (!html.includes('<details class="puzzle-help">') || !html.includes('</details>\n</body>')) {
      throw new Error(`Could not format the instructions for ${game}`);
    }
    await writeFile(pagePath, html);
    await copyFile(resolve(build, `${game}.js`), resolve(dest, `${game}.js`));
    const wasm = await readFile(resolve(build, `${game}.wasm`));
    if (!WebAssembly.validate(wasm)) throw new Error(`Invalid puzzle binary for ${game}`);
    await writeFile(resolve(dest, `${game}.wasm`), wasm);
  }
  console.log(`Packed ${games.length} puzzles with their instructions and MIT license.`);
}
