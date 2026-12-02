# Arcade

A public GitHub Pages arcade with an in-tab OpenFront single-player build.

## Play

Choose OpenFront on the game menu. The standalone Fullscreen button expands the game across the screen. Press Esc to return to the windowed game. Select Arcade to go back to the game menu.

## Run locally

Run `node tools/preview.mjs` and open `http://127.0.0.1:4173/arcade/`. See [OpenFront source and licenses](OPENFRONT.md) to build its local game folder.

## Add games

Add a game card to `docs/index.html` with an embedded game URL and a `game-name` label. Use a relative path for a bundled game.

## Deploy

In the repository’s **Settings → Pages**, select **GitHub Actions**. The Pages workflow assembles and deploys the arcade and the pinned OpenFront client.
