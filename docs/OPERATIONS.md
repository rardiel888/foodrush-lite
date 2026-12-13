# Operating FoodRush Lite

[Quick start](../README.md#run-lite-locally) · [Español](ES.md) · [Migration](UPGRADE.md)

## Installation

Use a dedicated, unprivileged account and a local Linux filesystem that supports SQLite locking, private permissions and hard links. Use one Node process per database. The reference runtime is Node.js 24.22.1, pnpm 11.19.0 and a modern browser with cookies, Web Storage and Web Crypto. The SQLite API ships with Node 24.

Run the following in the extracted source directory. The sample option only adds editable dishes. Omit it for an empty menu.

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run setup --sample
pnpm start
```

Keep the dependencies and `dist` together with the runtime files. A static server alone cannot handle accounts or orders. Do not serve the repository as a directory. Only the app's `dist` folder is for static assets. To upgrade Lite later, back up the data, read [the changes](../CHANGELOG.md) and test a restored copy first. Run setup only to create a new restaurant.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `FOODRUSH_LITE_HOME` | `$HOME/.foodrush-lite` | Absolute, private data directory outside this checkout. Use the same value for setup, start and backup. |
| `PORT` | `3030` or `3031` in archive mode | Local loopback port. Use the exact printed address in the browser. |
| `PUBLIC_ORIGIN` | Unset | Exact external HTTPS origin for the reverse proxy, without a path or trailing slash. Leave unset for local use and archives. |

The installation creates `store.sqlite`. Keep the folder at mode `0700` and the database at `0600`, owned by the process user. The directory can also contain short-lived SQLite journal files. Avoid shared drives, sync folders and network mounts. If another project already uses the default location, choose a new directory before setup.

The initial administrator email must remain available to you. There is no mail service, verification of email ownership or self-service password reset in Lite. Use a password manager. Customer addresses are free text. Confirm delivery details with customers through your own process.

## Local use and public hosting

The app listens on `127.0.0.1`. Browse to the displayed URL. Mixing `localhost` with `127.0.0.1` changes the origin. For an internet deployment, plan a dedicated HTTPS host and a same-origin reverse proxy. Here is an example application launch after arranging the proxy and certificate.

```sh
PUBLIC_ORIGIN=https://orders.example.org PORT=3030 pnpm start
```

- Forward traffic only to loopback. Preserve the external Host header, the browser's Origin and cookies. Forward the application headers `X-FoodRush` and `X-Session`. Disable caching for `/api/`.
- Terminate TLS at the proxy and redirect HTTP to HTTPS. Keep the origin dedicated to this installation. The app sends secure cookies and strict transport headers when configured for HTTPS.
- Set per-client request limits at your public edge. The app uses the immediate peer address and ignores forwarded identities. Strip client-supplied forwarding headers. Behind a local reverse proxy, app limits apply collectively to the proxy, so check capacity before opening intake.
- Each minute and per immediate peer the app permits 900 API requests, 120 writes and 30 authentication attempts. The health check is separate. Incoming JSON is capped at 32 KiB. Tickets accept 50 distinct dishes and up to 100 units of each. Prices use integer cents and the total cannot exceed 9999999999.99 in the store currency.
- Check storage, backups and restart behavior. Provide the privacy notice, retention schedule, food information and operational contacts appropriate to your business. Decide how to handle fake orders, outages, cancellations and any requests to delete personal data before taking live orders.
- Make the exact source for your modified network version available through the footer. The default link points to the upstream GitHub source. Update that link in `src/App.vue` and the notices when you customize a deployment. Exclude database files, configuration and credentials.

## Day-to-day checks

`GET /api/health` indicates that the HTTP process responds. Also load the menu, sign in and verify that the kitchen can open a ticket after each installation or restore. An empty menu is normal on a blank installation. Use **Manage → New dish**, select an illustration, set a positive price and leave **Available on the menu** selected.

Customers can browse anonymously. Checkout requires login, a delivery address and a price confirmed by the server. A pending order can be cancelled by its customer. Administrators can cancel any open ticket. **Mark dispatched** means that the food left the kitchen. Delivery, money and returns are handled separately by the restaurant.

The app refreshes visible order lists every 12 seconds, with 10 tickets per page. The kitchen shows the oldest open tickets first. History shows recent tickets first. A changed price or fee requires another confirmation. A rejected stale edit requires reopening the record. Use **Refresh** to check the latest state before repeating a kitchen action after an interruption.

### A missing checkout response

Keep the same tab. Use **Check order** to look up the original reference. After a lost connection the browser can reuse that reference, even if the first lookup has no result. The server deduplicates matching submissions for that customer. The tab retains the reference and dish quantities, so you may have to enter the address again. Check your current orders and history before starting a new checkout from another device or tab. Two independently started checkouts represent different requests.

## Back up and verify

Use an absolute path and a private directory. Choose a fresh filename for every snapshot. Keep copies encrypted, outside the web root and under access controls. Use a separate storage device appropriate for your environment.

```sh
mkdir -m 700 -p "$HOME/foodrush-backups"
pnpm run backup "$HOME/foodrush-backups/monday.sqlite"
pnpm run archive "$HOME/foodrush-backups/monday.sqlite"
```

Visit [the read-only archive](http://127.0.0.1:3031) locally. Sign in with the credentials that existed when you made the snapshot. Check a known ticket and its totals. Stop the archive with **Ctrl+C**. Its login sessions live only in memory. Keep archive access local and short-lived. Backups contain account records, password hashes, addresses, customer names and past tickets. They omit active sessions. Backing up is not encryption.

## Restore into a fresh location

Keep the original installation and snapshot untouched. Pick a new directory that has never held a live store. Test it on a different loopback port with `PUBLIC_ORIGIN` unset.

```sh
export FOODRUSH_LITE_HOME="$HOME/foodrush-recovered"
pnpm run restore "$HOME/foodrush-backups/monday.sqlite"
PORT=3032 pnpm start
```

Check [the restored copy](http://127.0.0.1:3032) against the archive. Stop the trial server. To adopt that copy, stop incoming orders and point the one live process at the recovered directory. Reconcile any tickets newer than the backup separately. If verification fails, leave intake closed and switch back to the original data directory. The restore command refuses to replace an existing database.

## Troubleshooting

| Symptom | First check |
| --- | --- |
| Setup stops | Confirm the data path, ownership and permissions. A second setup cannot reset an existing store. |
| The server will not start | Check the Node version, build output, free port and private data directory. |
| Login fails after a proxy change | Confirm exact HTTPS origin, forwarded Host and cookies. Use a fresh browser session. |
| The browser says the account changed | Tabs in one profile share cookies. Confirm the current account before continuing. |
| Your order is missing | Check the same tab, the account, open orders and history. Contact the restaurant before placing another order. |
| You need proof of delivery or cash records | [Try the full demo](https://foodrush-demo.srv1700408.hstgr.cloud/) and read the [migration guide](UPGRADE.md). |

For technical reports, read [SECURITY.md](../SECURITY.md) first.
