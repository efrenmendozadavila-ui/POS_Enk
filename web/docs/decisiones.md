# Registro de decisiones de arquitectura

Formato corto: contexto, decisión y consecuencias.

## ADR-001 · Una sola página sin framework ni build
- **Contexto:** se necesitaba iterar rápido y desplegar sin infraestructura.
- **Decisión:** un solo `index.html` con JavaScript puro.
- **Consecuencias:** se despliega al instante y cualquier persona puede leer el código. A cambio, es un archivo grande, sin pruebas automatizadas, y para escalar en equipo habrá que pasar a componentes.

## ADR-002 · Base de documentos de la plataforma, en tiempo real
- **Contexto:** varias sucursales deben ver existencias y traspasos al momento.
- **Decisión:** usar la base que da claude.ai a la página, con suscripciones `onSnapshot`.
- **Consecuencias:** el tiempo real no cuesta trabajo extra. A cambio, no hay transacciones entre clientes, hay tope de documentos y se depende de la plataforma.

## ADR-003 · Existencia como un documento por sucursal y SKU
- **Contexto:** reducir los choques de escritura entre sucursales.
- **Decisión:** `inventario/{SUC}__{SKU}`, actualizado con lectura, cambio y escritura en una cola serializada en cada cliente.
- **Consecuencias:** las sucursales no chocan entre sí. Dentro de la misma sucursal, dos cajas simultáneas sí pueden perder una escritura. En producción se resuelve con un libro de movimientos y transacciones (ver arquitectura objetivo).

## ADR-004 · Copia de datos en cada venta, entrada y traspaso
- **Contexto:** el histórico no debe cambiar si se edita el catálogo.
- **Decisión:** cada renglón guarda nombre, precio de lista, descuento, precio unitario neto y costo del momento.
- **Consecuencias:** la utilidad histórica es correcta, a cambio de guardar información duplicada.

## ADR-005 · Las ventas normales no generan movimiento
- **Contexto:** el tope de documentos de la base.
- **Decisión:** `movimientos` solo registra entradas, ajustes, traspasos, cancelaciones e importaciones. El kárdex une movimientos y ventas.
- **Consecuencias:** la mitad de documentos por venta; el kárdex de ventas se limita a las ventas cargadas en memoria.

## ADR-006 · Cierres calculados al consultar y guardados como foto fija
- **Contexto:** se necesitan cierres flexibles (día, semana, quincena, mes; una sucursal o todas) y además una evidencia que no cambie.
- **Decisión:** calcular por rango de `ts` al consultar y, al guardar, escribir el resultado y el texto en `cierres/`.
- **Consecuencias:** cualquier periodo se puede recalcular. El cierre guardado no cambia aunque luego se cancele una venta; si se vuelve a guardar el mismo periodo, se reemplaza.

## ADR-007 · Asistente IA de solo lectura con herramientas en el cliente
- **Contexto:** dar al tendero respuestas basadas en datos reales sin riesgo de que la IA modifique información.
- **Decisión:** *tool calling* con herramientas que solo leen el estado cargado. El *prompt* exige no inventar cifras.
- **Consecuencias:** es seguro y no requiere backend. A cambio, la IA ve lo cargado en memoria (los cierres sí consultan por rango), y en producción debería moverse al servidor.

## ADR-008 · Saldo de cliente como contador
- **Contexto:** el saldo calculado desde las ventas sería incorrecto, porque solo se cargan las ventas recientes.
- **Decisión:** el campo `saldo` del cliente se ajusta con `adjSaldo` en ventas a crédito, abonos y cancelaciones.
- **Consecuencias:** se lee al instante. Para auditarlo se suman las ventas a crédito y se restan los abonos; en producción conviene calcularlo desde un libro de cuentas por cobrar.

## ADR-009 · Usuarios con PIN y perfiles de permisos en el cliente
- **Contexto:** distintas personas operan la caja y no todas deben ver costos, configurar o cancelar ventas.
- **Decisión:** usuarios con PIN (hash SHA-256 con sal) y perfiles con matriz de módulos y acciones. La interfaz oculta lo no permitido y las funciones sensibles validan el permiso antes de actuar.
- **Consecuencias:** separa responsabilidades y deja rastro de quién hizo cada operación, con una experiencia de caja tipo POS comercial. **No es seguridad fuerte**: la validación ocurre en el navegador y cualquier persona con permiso de edición de la página puede leer los datos. En producción la autorización debe vivir en el servidor (roles + RLS, ver arquitectura objetivo).
