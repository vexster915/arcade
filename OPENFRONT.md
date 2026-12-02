# OpenFront single-player build

OpenFront and Contributors created the code and game assets used here. The arcade bundles the upstream browser client and local simulation at [revision `31b4766`](https://github.com/openfrontio/OpenFrontIO/tree/31b47662464598cf0420fe859694e7938bb20039).

- [Source code license](https://github.com/openfrontio/OpenFrontIO/blob/31b47662464598cf0420fe859694e7938bb20039/LICENSE), GNU AGPL v3.
- [Asset license](https://github.com/openfrontio/OpenFrontIO/blob/31b47662464598cf0420fe859694e7938bb20039/LICENSE-ASSETS), CC BY-SA 4.0 for `resources/`. The build uses that open asset directory and excludes proprietary assets.
- [Arcade source changes](tools/prepare-openfront.mjs) adjust the asset paths, keep the solo and tutorial controls, and disable online services for this build. The original simulation and renderer run in the browser.

## Rebuild

Check out the revision above beside this repository as `OpenFrontIO`. In the OpenFront checkout, install the dependencies from its lockfile using `npm ci --ignore-scripts` with Node 24 and npm 12. Then run `node ../arcade/tools/prepare-openfront.mjs .`. Set `VITE_ARCADE_SINGLEPLAYER=1` and `CDN_BASE=/arcade/openfront`, then run `npx --no-install vite build --mode development --base=/arcade/openfront/`.

Copy OpenFront's `static/` output into `docs/openfront/` to preview the complete arcade. The deployment workflow performs that build and copies the upstream license files into the published output.
