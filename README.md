# Arcade

A password-gated GitHub Pages arcade with an in-tab OpenFront single-player build.

## Play

Enter the arcade password, then choose OpenFront on the game menu. The standalone Fullscreen button expands the game across the screen. Press Esc to return to the windowed game. Select Arcade to go back to the game menu.

## Run locally

Run `node tools/preview.mjs` and open `http://127.0.0.1:4173/arcade/`. See [OpenFront source and licenses](OPENFRONT.md) to build its local game folder.

## Update the game menu

Keep the cleartext catalog local as `games.local.json`. Entries need a name, description, and relative game path or embeddable HTTPS URL. Run `node tools/seal.mjs games.local.json` to regenerate `docs/catalog.enc.json` using the arcade password. The public repository contains only the encrypted menu. GitHub Pages serves the bundled game files publicly.

## Deploy

In the repository’s **Settings → Pages**, select **GitHub Actions**. The Pages workflow assembles and deploys the arcade and the pinned OpenFront client.
