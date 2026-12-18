# Arquitectura de la app de escritorio

```mermaid
flowchart LR
  subgraph PC["Computadora (Windows)"]
    subgraph R["Renderer (interfaz)"]
      UI["Módulos POS<br/>core · vender · turnos · postventa · módulos · acceso · desk"]
      BR["bridge.js<br/>misma API de datos e IA"]
      UI --> BR
    end
    subgraph MN["Proceso principal (Node)"]
      IPC["IPC seguro<br/>preload + contextIsolation + sandbox"]
      ST["store.js<br/>SQLite (better-sqlite3, WAL)"]
      PKG["Paquetes .enkil<br/>gzip + SHA-256"]
      PR["Impresión térmica<br/>80/58 mm"]
      BK["Respaldos diarios<br/>últimos 30"]
      AI["Cliente API Anthropic<br/>llave cifrada (safeStorage)"]
    end
    BR --> IPC --> ST
    IPC --> PKG --> ST
    IPC --> PR
    ST --> BK
    IPC --> AI
  end
  PKG <-. archivo por USB / correo / WhatsApp .-> OTRA["Matriz u otra sucursal"]
```

## Decisiones
- **Un solo código de interfaz.** El POS web y el de escritorio comparten los módulos. `bridge.js` ofrece la misma API de datos (`collection`, `doc`, `onSnapshot`, `where`, `orderBy`, `limit`) sobre SQLite. Esa misma capa permite conectar después un servidor en línea sin reescribir la interfaz.
- **SQLite con un documento JSON por registro**, con un índice por `ts` y columnas `suc`, `upd` y `deleted` para la sincronización. Usa WAL para que una escritura no bloquee la lectura y la base sobreviva a cortes de luz.
- **Seguridad del proceso**: `contextIsolation`, `sandbox` y política de contenido que solo carga archivos locales. La interfaz no tiene acceso a Node: solo a las funciones del `preload`.
- **Sin dependencias de internet**: las fuentes y los íconos van dentro de la app. Solo el asistente IA usa internet.
- **Una caja por sucursal** en la fase 1. Para varias cajas en la misma sucursal se requiere la fase 2 o una base compartida en la red local.

## Límites conocidos de la fase 1
- La información entre computadoras tarda lo que tarde en moverse el paquete.
- La Matriz ve las existencias de una sucursal tal como estaban en su último paquete.
- Los PIN y perfiles se validan en la computadora; la protección física del equipo y el usuario de Windows siguen siendo importantes.
- El instalador no está firmado (aviso de SmartScreen).
