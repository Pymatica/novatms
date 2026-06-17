# NovaTMS — Prototipo Visual

TMS Enterprise (demo navegable) — React 19 + Vite + Tailwind v4 + shadcn/ui.
Datos mock en memoria; **sin backend**.

## Ejecutar

```bash
npm install
npm run dev      # http://localhost:5173
```

## Login (demo)

Usa los botones de **acceso rápido**, o ingresa con:

| Email                   | Rol           |
|-------------------------|---------------|
| admin@tms.local         | Super Admin   |
| operador@tms.local      | Operador      |
| planificador@tms.local  | Planificador  |

Contraseña: cualquiera (referencia: `Admin123*`). Es una demo: no hay autenticación real.

## Módulos

**Operaciones**
- **Dashboard ejecutivo** — KPIs (OTIF, Fill Rate, coste/km…), gráficos, alertas, últimas órdenes.
- **Órdenes** — lista con filtros + búsqueda; detalle con timeline, paradas, carga, documentos y costos.
- **Viajes** — lista con progreso y ETA; detalle con paradas y mapa de ruta.
- **Tracking GPS** — mapa Leaflet con vehículos que se mueven en vivo (mock).
- **Torre de Control** — contadores de viajes, mapa en vivo e incidencias activas.
- **Incidencias** — KPIs y filtros por severidad/estado; enlace al viaje.

**Administración (maestros)**
- **Clientes**, **Transportistas**, **Vehículos / Flota**, **Conductores** — lista + ficha, interconectados con órdenes y viajes.

**Comercial**
- **Tarifas** — tarifario por ruta/tipo de vehículo, con cálculo de ejemplo.
- **Contratos** — acuerdos con cliente/transportista y sus tarifas asociadas.

**Finanzas**
- **Facturación** — facturas derivadas de órdenes entregadas (neto + IVA), con desglose.

**Flota (operación)**
- **Mantenimiento**, **Combustible**, **Neumáticos**, **Peajes** — registros con KPIs, enlazados al vehículo.

**Sistema**
- **Reportería / BI** — analítica gerencial (ingresos vs costos, OTIF, top clientes, costos por categoría, flota por sucursal).
- **Configuración** — empresa, sucursales, apariencia, preferencias.
- **Seguridad** — usuarios y matriz de permisos por rol.
- **Auditoría** — historial de acciones con filtros.

Tema claro/oscuro con toggle (persistente), sidebar colapsable con grupos, breadcrumbs.

## Arquitectura

- Todas las pantallas leen datos a través de `src/lib/api` (mock API con latencia simulada) vía TanStack Query.
  Migrar a un backend real solo requiere cambiar esa capa.
- Datos semilla en `src/mocks/`. Features autocontenidas en `src/features/`.

## Tests

```bash
npm test     # Vitest: mock api, auth, theme, status badge, live positions
```

## Stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · shadcn/ui · React Router ·
TanStack Query · React Hook Form · Zod · Leaflet/react-leaflet · Recharts.
