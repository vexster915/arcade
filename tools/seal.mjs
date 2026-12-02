import { readFile, writeFile } from 'node:fs/promises';
import { text } from 'node:stream/consumers';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import { sealCatalog } from '../docs/crypto.js';

const input = process.argv[2];
if (!input) throw new Error('Usage: node tools/seal.mjs path-to-private-game-list.json');

async function readPassword() {
  if (!process.stdin.isTTY) return (await text(process.stdin)).replace(/\r?\n$/, '');

  process.stdout.write('Arcade passphrase (hidden): ');
  const silent = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const prompt = createInterface({ input: process.stdin, output: silent, terminal: true });
  try {
    return await prompt.question('');
  } finally {
    prompt.close();
    process.stdout.write('\n');
  }
}

const password = process.env.ARCADE_PASSPHRASE ?? await readPassword();
if (!password.trim() || password.length > 256) throw new Error('Provide a nonempty arcade passphrase of up to 256 characters.');

const catalog = JSON.parse(await readFile(input, 'utf8'));
const envelope = await sealCatalog(catalog, password);
await writeFile(new URL('../docs/catalog.enc.json', import.meta.url), JSON.stringify(envelope) + '\n');
console.log('Encrypted game catalog saved.');
