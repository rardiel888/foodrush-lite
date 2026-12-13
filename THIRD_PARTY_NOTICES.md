# Third-party notices

FoodRush Lite source and the included FoodRush illustrations and restaurant mark are provided by rardiel888 under [AGPL-3.0-only](LICENSE). Product and restaurant names used in examples are illustrative. No real customer records are shipped.

The browser uses Vue 3 under MIT and two locally bundled typefaces, DM Sans and Barlow Condensed, under the SIL Open Font License 1.1. The [runtime notices](public/notices.txt) contain their copyright and license texts. Keep these notices with browser builds.

The repository distributes source and a lockfile. Dependencies are installed separately under their own licenses. See [package.json](package.json) and [pnpm-lock.yaml](pnpm-lock.yaml) for the exact versions and the installed packages for their full notices.

| Package | Use | License |
| --- | --- | --- |
| Vue and its runtime | Interface | MIT |
| @fontsource/dm-sans | Body type | OFL-1.1 |
| @fontsource/barlow-condensed | Display type | OFL-1.1 |
| Express | HTTP server | MIT |
| express-rate-limit | Request budgets | MIT |
| Helmet | HTTP response headers | MIT |
| bcryptjs | Password hashing | BSD-3-Clause |
| Vite and @vitejs/plugin-vue | Build | MIT |
| Playwright | Browser tests | Apache-2.0 |

The licensed full edition, its implementation and its PostgreSQL migration files are separate. This project supplies only the Lite side of the [upgrade procedure](docs/UPGRADE.md).
