# FoodRush Lite

**Take orders for one restaurant and manage the kitchen from a browser.** Customers pick dishes, confirm the address and total, and follow the order until dispatch. Run it on your own server with Node.js, Vue and SQLite.

[Guía en español](docs/ES.md) · [Run Lite locally](#run-lite-locally) · [Compare editions](#which-edition-fits-your-restaurant)

**Need several restaurants or your own couriers?** [Try a delivery in the full demo](https://foodrush-demo.srv1700408.hstgr.cloud/) · [Buy the full source on Codester](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs)

![FoodRush Lite at Pier Seven. A customer can search eight illustrated dishes, sort by price and add them to a bag.](docs/images/menu.png)

## Run Lite locally

Use **Node.js 24.22.1 or a later 24.x**, **pnpm 11.19.0** and a current browser. The reference setup is Linux on a local filesystem. Use a regular account. No separate database installation or API keys are needed.

```sh
git clone https://github.com/rardiel888/foodrush-lite.git
cd foodrush-lite
pnpm install --frozen-lockfile
pnpm run build
pnpm run setup --sample
pnpm start
```

Open [http://127.0.0.1:3030](http://127.0.0.1:3030). Setup asks for a restaurant name, USD or DOP, and your own administrator details. Choose a unique password of at least 12 characters and at most 72 bytes. There are no default credentials.

- **Starting with your own dishes?** Use `pnpm run setup` without `--sample` for an empty menu. Setup runs once. Use `pnpm start` on later visits.
- **Trying a change?** In **Manage**, edit a dish, pause it or change the delivery fee. The eight sample dishes are editable. Switch the interface with **ES** or **EN**. Menu text stays in the language you enter.
- **Planning to go online?** First read [operations and backups](docs/OPERATIONS.md). The default server listens on this computer only. Keep the private data directory out of the checkout.

## Try a real order in two windows

1. Sign in as the administrator and open **Kitchen**.
2. Open the same URL in a **private window** or separate browser profile. Add a dish, open **Bag**, choose **Sign in to order** and create a customer account with a different email.
3. Enter a sample address and confirm the order. Change a price before checkout to see how the app asks the buyer to review a new total.
4. Back in **Kitchen**, accept the ticket, start preparation and mark it dispatched when the food leaves. The queue refreshes while visible. Use **Refresh** to check immediately.
5. Open **History** in either window. The original quantities and prices stay on the ticket even after you edit the menu.

![Three kitchen tickets, each with a different next action. The oldest order is ready for dispatch.](docs/images/kitchen.png)

## Which edition fits your restaurant?

Lite covers the work from **menu to kitchen dispatch**. The restaurant coordinates delivery and payment directly. For a team that needs to know **who took the order, who delivered it and how much cash was collected**, use the full edition.

| Workflow | Lite on GitHub | Full on Codester |
| --- | --- | --- |
| Restaurant operations | One restaurant and one kitchen administrator | One operator, multiple restaurants and separate kitchens |
| Menu and checkout | Editable dishes, availability, bag, address and flat delivery fee | Customers choose a restaurant and place a separate order for each one |
| Customer accounts and history | Included | Included |
| Kitchen | Accept, prepare, cancel or close at dispatch | Prepare orders and assign couriers |
| After dispatch | Handled by the restaurant | Courier accounts, assignments and delivery tracking |
| Delivery confirmation | Handled outside Lite | Customer's six-digit code |
| Cash on delivery | Handled outside Lite | Cash record and internal receipt |
| Failed delivery | Handled outside Lite | Record a return and reassign the order |
| Storage | Embedded SQLite | PostgreSQL 16 |
| Source license | [AGPL-3.0-only](LICENSE) | [Commercial license selected at checkout](https://www.codester.com/info/licenses) |

### Follow a delivery all the way to the door

[**Open the full FoodRush demo**](https://foodrush-demo.srv1700408.hstgr.cloud/). Choose a restaurant, place a fictional order and note its code. Switch to **Kitchen**, assign a courier, then open **Courier** to record the cash and confirm delivery. The demo uses simulated orders. A purchased installation uses separate logins for those roles.

[**Get FoodRush on Codester**](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs) for the multi-restaurant Node.js source, installation instructions and current price. The full product records cash on delivery. It does not process cards, issue tax invoices or track GPS positions. Hosting is separate.

### Take your menu with you

The [migration guide](docs/UPGRADE.md) walks through a checked transfer into a fresh, licensed FoodRush **1.0.0** installation. Keep your dishes, availability, restaurant settings and customer logins. The Lite administrator becomes the new restaurant's administrator. Historical tickets stay in a private, read-only Lite archive. A dispatch alone cannot establish that an order was delivered or paid.

## What runs on your server

<img src="docs/images/mobile.png" width="225" align="right" alt="Spanish customer order view on a phone, showing the kitchen stage and original prices.">

- Vue 3, original food illustrations and locally served fonts.
- Express 5 and Node's built-in SQLite, with one app process and one database file.
- Server-calculated totals in integer cents, fresh price checks and a retry reference per customer checkout.
- Customer-only access to personal tickets and administrator access to the kitchen queue.
- English and Spanish, USD or DOP per installation.
- No expiry, analytics or per-order activation. Capacity depends on your host. Each ticket can contain up to 50 distinct dishes and 100 units per dish.

[Operations](docs/OPERATIONS.md) · [Upgrade](docs/UPGRADE.md) · [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md) · [Changes](CHANGELOG.md)

```sh
pnpm test
pnpm exec playwright install chromium webkit
pnpm run test:e2e
```

Browser tests require the built app and the matching Playwright browsers and system libraries. Tests use temporary stores and generated credentials. Do not use customer details in examples or reports.

<br clear="right">

## License

FoodRush Lite is available under [GNU AGPL version 3 only](LICENSE). See [third-party notices](THIRD_PARTY_NOTICES.md). For a modified network deployment, offer users the corresponding source for the version they use. The separate [FoodRush product on Codester](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs) is distributed under its own terms.
