# Arcade

A password-gated GitHub Pages arcade. OpenFront single-player, the original mini-games, and the logic puzzles run in the same tab on the arcade's own origin.

## Play

Enter the arcade password and choose a game. Use the Fullscreen button to expand the game and Shift+Esc to return to the windowed game in Chromium browsers with Keyboard Lock. Holding Esc remains Chrome's built-in exit. Browsers without Keyboard Lock use their regular fullscreen exit shortcut. Select Arcade to go back to the game menu.

## Run locally

Run `node tools/preview.mjs` and open `http://127.0.0.1:4173/arcade/`. See [OpenFront source and licenses](OPENFRONT.md) to build its local game folder.

## Update the game menu

Keep the cleartext catalog local as `games.local.json`. Entries need a `name`, `description`, and `url`, with an optional `category` for filtering. Bundled URLs can use a directory like `./openfront/`, a mini-game like `./minis/?game=sprout-swarm`, or a puzzle like `./puzzles/net.html`. HTTPS games must allow framing. Run `node tools/seal.mjs games.local.json` to regenerate `docs/catalog.enc.json` using the arcade password. The menu is encrypted. GitHub Pages serves the bundled game files publicly.

## Games and licenses

- The original mini-games in [`docs/minis`](docs/minis/) are released under the [MIT license](docs/minis/LICENSE.txt).
- The 40 logic games are from [Simon Tatham’s Portable Puzzle Collection](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/). The build uses the MIT-licensed [source release 20261129.8291b01](https://www.chiark.greenend.org.uk/~sgtatham/puzzles/puzzles-20261129.8291b01.tar.gz) and ships its license and instructions with the games.
- OpenFront source and asset licenses are listed in [OPENFRONT.md](OPENFRONT.md).

## Deploy

In the repository's **Settings → Pages**, select **GitHub Actions**. The Pages workflow builds the pinned OpenFront client and puzzle collection, then publishes them alongside the arcade and mini-games. To build the puzzles locally with Emscripten, use the source release and commands in the Pages workflow.
