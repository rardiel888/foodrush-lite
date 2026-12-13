# Contributing to FoodRush Lite

A good change should make one restaurant easier to run. Improvements to the order flow, language, accessibility, error handling, tests and setup documentation are welcome.

1. [Build the app](README.md#run-lite-locally) with the pinned packages. Use a private, disposable data directory. Generate your own temporary credentials.
2. Keep visible interface text in English and Spanish. Check a keyboard, a narrow screen and a desktop browser. Keep prices in integer cents and verify permissions on the server.
3. Run `pnpm test` and `pnpm run build`. For interface changes, install the matching browsers with `pnpm exec playwright install chromium webkit` and run `pnpm run test:e2e`.
4. Describe the user problem, the change, verification steps and any migration effects in the pull request. Use fictitious examples only.

Do not include databases, logins, tokens, private environment files, customer details, generated builds or commercial source. Submit only work you have the right to contribute under [AGPL-3.0-only](LICENSE). Respect the [third-party licenses](THIRD_PARTY_NOTICES.md).

For a normal bug report, include the Lite version, system, browser, steps, expected outcome and actual result. For a possible security issue, [report privately](SECURITY.md).
