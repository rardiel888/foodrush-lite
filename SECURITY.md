# Security and responsible reporting

Use this repository for **FoodRush Lite** only. Send reports about the separate commercial package through your [Codester purchase](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs).

## Report privately

Use **Security → Report a vulnerability** on GitHub when available. If the button is unavailable, use the private message option on the [seller's profile](https://www.codester.com/rardiel888/) to request a private channel for a FoodRush Lite report. Avoid including sensitive details in the initial message.

Include your Lite version, platform, a short impact description and a minimal example using fictitious accounts on your own local copy. Avoid public issues for security findings. Never send passwords, cookies, private configuration, database files, customer data, screenshots of live tickets or code from a licensed purchase.

## Running a restaurant

- Run as a dedicated unprivileged user. Use one local database and one application process.
- Use a dedicated HTTPS origin before accepting public orders. Apply per-client throttling and storage monitoring. Read [the operational checklist](docs/OPERATIONS.md).
- Keep data folders, snapshots and credentials outside Git and your web root. Backups contain sensitive personal data even after sessions have been removed.
- Customers create accounts without email verification. There is no built-in password reset, automated identity check, payment processor or delivery verification in Lite. Plan your local procedures before taking orders.
- Keep Node and installed packages current. Check a restored backup and run the test suite before replacing a working installation.

The maintained release line is 1.x. This source project offers no guaranteed response time or hosted service.
