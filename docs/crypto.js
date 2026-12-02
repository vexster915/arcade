const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', { fatal: true });
const version = 1;
const iterations = 600000;
const context = encoder.encode('arcade-catalog/v1');

function toBase64(bytes) {
  return btoa(String.fromCharCode(...bytes));
}

function fromBase64(value) {
  return Uint8Array.from(atob(value), character => character.charCodeAt(0));
}

async function deriveKey(password, salt, usage) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    material,
    { name: 'AES-GCM', length: 256 },
    false,
    [usage],
  );
}

export function validateCatalog(catalog) {
  if (!Array.isArray(catalog) || catalog.length === 0 || catalog.length > 100) {
    throw new Error('Expected one to 100 games.');
  }

  return catalog.map(game => {
    if (!game || typeof game.name !== 'string' || !game.name.trim() ||
        typeof game.description !== 'string' || typeof game.url !== 'string') {
      throw new Error('Every game needs a name, description, and URL.');
    }

    const local = /^\.\/(?:[a-z0-9-]+\/)+$/i.test(game.url) ||
      /^\.\/minis\/\?game=[a-z0-9-]+$/.test(game.url) ||
      /^\.\/puzzles\/[a-z0-9-]+\.html$/.test(game.url);
    const url = local ? null : new URL(game.url);
    if (url && (url.protocol !== 'https:' || url.username || url.password)) {
      throw new Error('Game URLs must be a supported local path or HTTPS without embedded credentials.');
    }
    const gameRecord = { name: game.name, description: game.description, url: url?.href ?? game.url };
    if (game.category !== undefined) {
      if (typeof game.category !== 'string' || !/^[A-Za-z][A-Za-z &-]{0,27}$/.test(game.category)) {
        throw new Error('Expected a short game category.');
      }
      gameRecord.category = game.category;
    }
    return gameRecord;
  });
}

export async function sealCatalog(catalog, password) {
  const payload = encoder.encode(JSON.stringify(validateCatalog(catalog)));
  if (payload.length > 60000) throw new Error('Game catalog is too large.');

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt, 'encrypt');
  const ciphertext = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: context }, key, payload);

  return { version, salt: toBase64(salt), iv: toBase64(iv), data: toBase64(new Uint8Array(ciphertext)) };
}

export async function openCatalog(envelope, password) {
  if (envelope?.version !== version) throw new Error('Unsupported catalog version.');
  const salt = fromBase64(envelope.salt);
  const iv = fromBase64(envelope.iv);
  const ciphertext = fromBase64(envelope.data);
  if (salt.length !== 16 || iv.length !== 12 || ciphertext.length < 16 || ciphertext.length > 60016) {
    throw new Error('Invalid catalog.');
  }

  const key = await deriveKey(password, salt, 'decrypt');
  const payload = await crypto.subtle.decrypt({ name: 'AES-GCM', iv, additionalData: context }, key, ciphertext);
  return validateCatalog(JSON.parse(decoder.decode(payload)));
}
