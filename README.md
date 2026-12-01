# Arcade

A small GitHub Pages arcade with a password screen, an encrypted game catalog, and a fullscreen player.

## Run locally

Run `node tools/preview.mjs` and open `http://127.0.0.1:4173/`. Use a modern browser on localhost or HTTPS so Web Crypto is available.

## Change the games or password

Create a local `games.local.json` file. Each item has a `name`, a `description`, an HTTPS `url`, and a `mode`. Use `embedded` for a game that permits framing and `external` for a game that opens on its own website.

Run `node tools/seal.mjs games.local.json` and enter the arcade password at the hidden prompt. Commit the new `docs/catalog.enc.json`. Keep the original game list and password outside the public repository if you want them private.

The browser derives an AES-GCM key from the password. The host serves the encrypted catalog publicly, so someone with a copy can try password guesses offline. A long, unique passphrase helps protect the catalog. A publicly available game can also be opened directly at its original URL.

## Deploy

In the repository’s **Settings → Pages**, select **Deploy from a branch**, then **main** and **/docs**.
