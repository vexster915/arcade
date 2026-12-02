import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Apply the arcade changes to the exact upstream revision named in OPENFRONT.md.
const root = process.argv[2];
if (!root) throw new Error('Usage: node tools/prepare-openfront.mjs path-to-openfront');

async function modify(path, edits) {
  const file = resolve(root, path);
  let content = (await readFile(file, 'utf8')).replace(/\r\n/g, '\n');
  for (const [before, after] of edits) {
    if (!content.includes(before)) {
      if (content.includes(after)) continue;
      throw new Error(`Upstream code changed at ${path}. Check the pinned revision.`);
    }
    content = content.replaceAll(before, after);
  }
  await writeFile(file, content);
}

const offline = 'import.meta.env.VITE_ARCADE_SINGLEPLAYER === "1"';
const policy = "default-src 'self'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' blob:; media-src 'self' blob:; worker-src 'self' blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'";

await modify('index.html', [[
  '<head>\n',
  `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />\n    <style>\n      desktop-nav-bar, mobile-nav-bar, homepage-promos, purchase-nudge-modal, marketing-consent-toast { display: none !important; }\n    </style>\n`,
]]);

await modify('packages/shared/src/AssetPaths.ts', [[
  '  return `/${encodeAssetPath(normalizedPath)}`;',
  '  const root = baseUrl.replace(/\\/+$/, "");\n  if (root && path.startsWith(`${root}/`)) return path;\n  return `${root}/${encodeAssetPath(normalizedPath)}`;',
]]);

await modify('src/client/ApiBase.ts', [[
  'export function getApiBase() {\n',
  `export function getApiBase() {\n  if (${offline}) return new URL("__offline__", new URL(import.meta.env.BASE_URL, location.origin)).href;\n`,
]]);

await modify('src/client/Auth.ts', [[
  '): Promise<UserAuth> {\n  try {\n    const jwt = __jwt;',
  `): Promise<UserAuth> {\n  if (${offline}) return false;\n  try {\n    const jwt = __jwt;`,
]]);

await modify('src/client/Main.ts', [
  ['    startServerListPolling();', `    if (!(${offline})) startServerListPolling();`],
  ['      !isSteamShell() &&\n      !isReplayShellHost(window.location.hostname)', `      !(${offline}) &&\n      !isSteamShell() &&\n      !isReplayShellHost(window.location.hostname)`],
  ['history.replaceState(null, "", "/");', 'history.replaceState(null, "", import.meta.env.BASE_URL);'],
  ['assetUrl("fonts/OpenFront.ttf")', `assetUrl(${offline} ? "fonts/overpass-bold.woff" : "fonts/OpenFront.ttf")`],
]);

await modify('src/client/Utils.ts', [[
  'export function homeHref(): string {\n',
  `export function homeHref(): string {\n  if (${offline}) return import.meta.env.BASE_URL;\n`,
]]);

await modify('src/client/GameModeSelector.ts', [
  ['    this.start();\n    document.addEventListener(', `    if (!(${offline})) this.start();\n    document.addEventListener(`],
  ['  render() {\n    const ffa', `  render() {\n    if (${offline}) {\n      return html\`\n        <section class="max-w-md mx-auto p-6 flex flex-col gap-4">\n          <h1 class="text-3xl font-bold text-center">OpenFront</h1>\n          <div class="h-14">\${this.renderSmallActionCard(translateText("main.solo"), this.openSinglePlayerModal, PRIMARY_ACTION)}</div>\n          <div class="h-14">\${this.renderSmallActionCard(translateText("main.tutorial"), this.startTutorial, TUTORIAL_ACTION)}</div>\n          <p class="text-center text-sm">© OpenFront and Contributors</p>\n        </section>\n      \`;\n    }\n    const ffa`],
]);

console.log('Prepared the licensed OpenFront single-player client.');
