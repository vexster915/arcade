# Arcade

A small GitHub Pages arcade with a password screen, an encrypted game catalog, and a fullscreen player.

## Run locally

Run `node tools/preview.mjs` and open `http://127.0.0.1:4173/arcade/`. Use a modern browser on localhost or HTTPS so Web Crypto is available. See [OpenFront source and licenses](OPENFRONT.md) to build its local game folder.

## Change the games or password

Create a local `games.local.json` file. Each item has a `name`, a `description`, and a `url`. Use a relative folder such as `./openfront/` for a bundled game, or an HTTPS URL for a game that permits framing.

Run `node tools/seal.mjs games.local.json` and enter the arcade password at the hidden prompt. Commit the new `docs/catalog.enc.json`. Keep the original game list and password outside the public repository if you want them private.

The browser derives an AES-GCM key from the password. The host serves the encrypted catalog and bundled game files publicly, so someone with a copy can try password guesses offline. A long, unique passphrase helps protect the catalog.

## Deploy

In the repository’s **Settings → Pages**, select **GitHub Actions**. The Pages workflow assembles and deploys the arcade and the pinned OpenFront client.
