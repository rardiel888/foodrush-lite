# Move from FoodRush Lite to FoodRush 1.0.0

[Guía en español](#guía-en-español) · [Try the delivery demo](https://foodrush-demo.srv1700408.hstgr.cloud/) · [Get the full source on Codester](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs)

Keep your menu and logins when you add restaurants or delivery staff. The importer runs locally and reads a private Lite backup. You need your own licensed, installed copy of FoodRush **1.0.0**. This repository includes the importer only.

| Source | Destination |
| --- | --- |
| Restaurant name, accent, contact and flat delivery fee | One new restaurant under the existing platform owner |
| Dishes, descriptions, exact prices, illustrations and availability | That restaurant's catalog, including paused dishes |
| Lite kitchen administrator | Restaurant administrator with the same login |
| Customer accounts | Platform customer logins with the same password hashes |
| Closed and cancelled tickets, addresses and state changes | Preserved in the Lite snapshot, accessible in read-only mode |
| Sessions | Excluded. Sign in again after the move. |

The new operator's login stays separate. The importer leaves platform settings in place. A dispatched ticket is evidence of kitchen activity only. There is no way to infer who delivered it or whether it was paid. The importer never turns these tickets into financial or delivery records.

## Before starting

- Use Linux with Node 24, PostgreSQL 16 on a private local socket, and the same unprivileged system account for Lite, the licensed backend and its configuration. Keep both applications offline to the public during the change.
- Follow the full package's installation guide. Use a **new**, normal installation, the **same currency** and a platform owner email that is **different from every Lite account**. Skip examples. Leave the destination empty except for the original platform settings and its owner. Don't sign in to that installation yet.
- Back up the destination using its own guide and retain it separately. The importer is a one-time initialization tool. It cannot merge data into a service already in use.
- Use a trusted, unmodified copy of the licensed backend. The importer loads its database connector as local code. It checks the package, schema and connector versions and uses the installed application's database role. Never pass a downloaded third-party connector or database URL.

## 1. Close intake and take a snapshot

Close public access at the proxy. Confirm every outstanding order or cancellation with the kitchen. Once all tickets are dispatched or cancelled, stop both app processes. These commands run in the **Lite** checkout. Use unused paths and your real installation directories.

```sh
mkdir -m 700 -p "$HOME/foodrush-backups"
export SNAPSHOT="$HOME/foodrush-backups/before-upgrade.sqlite"
pnpm run backup "$SNAPSHOT"
```

If you used a custom `FOODRUSH_LITE_HOME`, keep it set to your original data directory. The backup contains sensitive data. Keep a second protected copy. Do not upload either copy to a repository or support form.

## 2. Check without writing

Set `FOODRUSH_HOME` to the private configuration folder used by your **full** installation. This differs from `FOODRUSH_LITE_HOME`. Set `BACKEND` to the folder containing the licensed backend's `package.json`. Use absolute paths without symlinks. The example locations are placeholders.

```sh
export FOODRUSH_HOME="$HOME/foodrush-full/private"
export BACKEND="$HOME/foodrush-full/backend"
pnpm run upgrade "$SNAPSHOT" "$BACKEND"
```

Review the numbers of accounts, dishes and archived orders, and check the currency. The read-only check prints a fingerprint after `--apply`. It ties the next step to this snapshot and destination. If either changes, run the check again.

## 3. Import once and verify

Keep both sites closed. Replace the placeholder below with the fingerprint from your own dry run. The write transaction locks the target tables, repeats the checks, imports the records and checks their values before commit.

```sh
pnpm run upgrade "$SNAPSHOT" "$BACKEND" --apply REPLACE_WITH_CHECKED_FINGERPRINT
```

Start the full edition privately. Confirm the following in separate sessions.

1. The platform owner still signs in and sees one new restaurant.
2. The former Lite administrator can open its kitchen. Check the fee, active and paused dishes, and at least one price.
3. A consenting test customer can sign in and see the active menu. Never ask a customer to send a password.
4. To consult past orders, run `pnpm run archive "$SNAPSHOT"` from Lite with `PUBLIC_ORIGIN` unset. Use [the local archive](http://127.0.0.1:3031) and the original logins. Stop it after use.

Only then switch traffic to the new service. Keep the original Lite site offline so the two installations do not collect conflicting orders.

## Interrupted import or rollback

If the dry run fails, correct the reported condition and repeat it. An error inside the write transaction rolls back the imported rows. PostgreSQL sequence numbers can still advance. If the connection drops near commit, inspect the destination before you retry. An already populated destination blocks another import.

Before reopening intake, you can revert by returning traffic to the untouched Lite installation and keeping the new site offline. If you want to repeat the migration, provision a fresh full destination or use the backup and recovery instructions included with the purchase. Once the new service takes live orders, pause and reconcile those records separately before any rollback. Do not erase or overwrite a live database.

## Guía en español

**Qué se conserva.** Se trasladan el nombre, el color, el contacto, la tarifa, todos los platos y sus precios, incluso si están pausados. Se mantienen los accesos de los clientes. El administrador de Lite se convierte en administrador del restaurante. El propietario de la plataforma completa mantiene su cuenta independiente. Los pedidos históricos se consultan en Lite y no se registran como entregados o cobrados.

1. **Prepara el destino.** Instala la [edición completa 1.0.0](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs) en Linux con Node 24 y PostgreSQL 16 local. Usa el mismo usuario del sistema, sin permisos de administrador del equipo. Elige la misma moneda y un correo de propietario que nadie use en Lite. Usa el modo normal sin ejemplos. No abras sesión todavía. Guarda una copia del destino según la guía de compra.
2. **Cierra la recepción de pedidos.** Termina o cancela los que estén abiertos y detén ambas aplicaciones. Desde el directorio de Lite ejecuta los comandos del paso 1 para guardar una copia privada. Si cambiaste `FOODRUSH_LITE_HOME`, conserva ese valor. Mantén otra copia protegida fuera del equipo.
3. **Comprueba sin escribir.** Sustituye las rutas del paso 2 por las de tu instalación comercial. `FOODRUSH_HOME` contiene su configuración privada y `BACKEND` apunta a su carpeta de servidor. Usa únicamente el paquete original de confianza porque la herramienta ejecuta el conector instalado. Revisa los totales y la moneda.
4. **Importa una sola vez.** Con los sitios todavía cerrados, usa el comando del paso 3 y cambia `REPLACE_WITH_CHECKED_FINGERPRINT` por la huella que acaba de mostrar la comprobación. Si cambias el destino o la copia, vuelve a comprobarlos.
5. **Verifica los accesos.** Abre la edición completa en privado. Comprueba el propietario, la cocina y un cliente de prueba en perfiles separados. Revisa los precios y la visibilidad de los platos antes de abrir al público. Para ver pedidos antiguos usa `pnpm run archive "$SNAPSHOT"` desde Lite sin `PUBLIC_ORIGIN` y abre [el archivo local](http://127.0.0.1:3031).
6. **Si se interrumpe**, revisa primero si los datos ya llegaron al destino. Un fallo dentro de la transacción revierte las filas, aunque pueda saltarse algún número interno. Si aún no has abierto al público, puedes volver a la instalación original de Lite. Si la edición completa ya recibió pedidos, detén la entrada y revisa esos pedidos antes de volver atrás.

[Volver a la guía de Lite](ES.md) · [Probar el reparto completo](https://foodrush-demo.srv1700408.hstgr.cloud/)
