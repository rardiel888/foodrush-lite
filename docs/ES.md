# FoodRush Lite en español

Recibe pedidos para un restaurante, actualiza el menú y organiza el trabajo de cocina desde el navegador. Tu servidor guarda los datos en SQLite. El restaurante coordina el reparto y el cobro por su cuenta.

[English](../README.md) · [Probar el reparto en la demo completa](https://foodrush-demo.srv1700408.hstgr.cloud/) · [Comprar la versión completa en Codester](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs)

![Menú real de Lite con ocho platos de ejemplo y botones para añadirlos a la bolsa.](images/menu.png)

## Instalar y abrir

Necesitas Git, Node.js desde 24.22.1 dentro de la serie 24, pnpm 11.19.0 y un navegador actual. Usa una cuenta normal de Linux con disco local. La descarga de dependencias requiere internet. Después puedes usar la instalación en tu equipo sin servicios externos.

```sh
git clone https://github.com/rardiel888/foodrush-lite.git
cd foodrush-lite
pnpm install --frozen-lockfile
pnpm run build
pnpm run setup --sample
pnpm start
```

1. En la configuración escribe el nombre del local y elige USD o DOP. La moneda se fija para toda la instalación.
2. Introduce tu nombre de administrador y tu correo. Elige una contraseña única de al menos 12 caracteres y hasta 72 bytes. La terminal oculta lo que escribes. Guárdala en tu gestor de contraseñas. Lite no envía correos de recuperación.
3. Abre [http://127.0.0.1:3030](http://127.0.0.1:3030) y pulsa **ES** si hace falta. Al cambiar el idioma se traducen los controles. El texto de cada plato se queda como lo escribió el restaurante.
4. Pulsa **Entrar** con los datos que acabas de elegir. Abre **Gestionar** para editar precios, disponibilidad, ilustraciones, nombre del local, contacto público y costo de envío.

Si quieres empezar sin platos de ejemplo, usa `pnpm run setup` en lugar de `pnpm run setup --sample` la primera vez. Para abrir de nuevo tu restaurante solo necesitas `pnpm start`. Para detenerlo usa **Ctrl+C** en la terminal.

## Probar un pedido

<img src="images/mobile.png" align="right" width="215" alt="Un pedido en preparación visto desde el teléfono del cliente">

1. Deja abierta la **Cocina** del administrador.
2. Abre la misma dirección en una **ventana privada** o en otro perfil del navegador. Dos pestañas del mismo perfil comparten la sesión.
3. Elige platos con **+**, abre la bolsa y pulsa **Entra para pedir**. Crea una cuenta de cliente con otro correo. Usa datos ficticios para la prueba.
4. Escribe una dirección de ejemplo, revisa el importe y pulsa **Hacer pedido**. Si el menú cambió tendrás que revisar el total y confirmarlo de nuevo.
5. En **Cocina**, pulsa **Aceptar pedido** y después **Empezar a preparar**. Cuando la comida salga del local, pulsa **Marcar despachado** y confirma. Puedes consultar los pedidos cerrados en **Historial**.

El cliente puede cancelar mientras el pedido esté pendiente. La cocina puede cancelar antes del despacho. Si la red se corta al confirmar, conserva la misma pestaña y pulsa **Comprobar pedido**. Si debes reintentar, usa la misma referencia. Si cerraste la pestaña, mira primero **Mis pedidos** y **Historial**.

<br clear="right">

![Cocina de Lite con tres pedidos de ejemplo en distintos estados.](images/kitchen.png)

## Cuándo conviene pasar a la versión completa

Lite sirve para un local que se encarga del reparto por fuera de la app. El último paso indica que el paquete salió de cocina. Si quieres saber quién lo llevó, confirmar la entrega y registrar cuánto cobró el repartidor, prueba la edición de Codester.

| Necesidad | Lite | Completa |
| --- | --- | --- |
| Locales | Uno | Varios bajo el mismo operador |
| Menú, clientes, bolsa e historial | Sí | Sí, con selección de restaurante |
| Último paso del pedido | Salida de cocina | Entrega confirmada con código de seis dígitos |
| Repartidores y asignaciones | Gestión externa | Cuentas y asignación por restaurante |
| Cobro contra entrega | Gestión externa | Registro del efectivo y recibo interno |
| Entrega fallida | Gestión externa | Devolución y reasignación |
| Base de datos | SQLite | PostgreSQL 16 |
| Código | [AGPL versión 3](../LICENSE) | [Licencia de Codester](https://www.codester.com/info/licenses) |

**[Prueba el recorrido completo](https://foodrush-demo.srv1700408.hstgr.cloud/)**. Haz un pedido ficticio, anota el código, cambia a cocina, asigna un repartidor y usa su vista para registrar el efectivo y confirmar la entrega. El cambio de rol rápido es exclusivo de la demo.

**[Compra FoodRush en Codester](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs)** si necesitas ese flujo. La ficha muestra el precio vigente. La versión completa se instala por separado. El registro de efectivo no procesa tarjetas, no mueve dinero y no sustituye una factura fiscal. El alojamiento y el seguimiento GPS quedan fuera del producto.

## Copias y paso a la versión completa

Los datos se guardan en `~/.foodrush-lite/store.sqlite` por defecto. Mantenlos fuera de Git y de cualquier carpeta publicada. Para guardar una copia privada, elige un destino nuevo cada vez.

```sh
mkdir -m 700 -p "$HOME/foodrush-backups"
pnpm run backup "$HOME/foodrush-backups/first.sqlite"
pnpm run archive "$HOME/foodrush-backups/first.sqlite"
```

El archivo de consulta abre en [http://127.0.0.1:3031](http://127.0.0.1:3031). Usa tus credenciales originales. Las sesiones del navegador se excluyen de las copias. Los datos personales y los hashes de las contraseñas siguen siendo privados. Protege y cifra las copias fuera del equipo.

La [guía de migración](UPGRADE.md#guía-en-español) explica cómo llevarte la configuración, las cuentas y el menú a una instalación nueva con licencia de FoodRush 1.0.0. Conserva los pedidos anteriores en Lite para consultar lo que ocurrió sin registrarlos como cobrados.

Antes de ofrecer el servicio en internet, revisa [las instrucciones de operación](OPERATIONS.md), instala HTTPS y limita el acceso a la carpeta privada. Para compartir una versión modificada por red, ofrece su código fuente correspondiente a los usuarios conforme a la [AGPL](../LICENSE).

[Probar la demo completa](https://foodrush-demo.srv1700408.hstgr.cloud/) · [Ver la edición comercial](https://www.codester.com/items/79695/multi-restaurant-food-delivery-nodejs)
