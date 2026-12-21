# Aljawas · app

Frontend de [aljawas-backend](https://github.com/rbnicodev/aljawas-backend). Pensado ante todo para el móvil.

**Stack:** React 19, Vite, TypeScript, Tailwind CSS 4, TanStack Query, React Router. El cliente de la API
(`openapi-fetch`) se tipa con el contrato OpenAPI del backend.

## Demo

https://aljawas-a3504.web.app: una peña inventada para probar la app, con botones para entrar como socio o como
junta. También con credenciales: `socio@demo` / `demo` o `junta@demo` / `demo`. Cada entrada tiene sus propios datos
de ejemplo, que se borran a la hora; no se envían correos.

Es la build con `VITE_DEMO=true` (ver `src/lib/demo.ts`) contra el backend de demo. La publica el CD en cada push a
master. En local: `VITE_DEMO=true npm run dev` con el backend arrancado con `-Daljawas.demo.activa=true`.

## Arrancar

```bash
npm install
npm run dev          # http://localhost:4321 (el backend debe estar en :8080)
```

En desarrollo, Vite redirige `/api` al backend local, así que no hay CORS. En producción la URL del backend se
indica con `VITE_API_URL`.

## Tipos de la API

`src/api/esquema.d.ts` se genera; no se edita a mano. Tras cambiar el backend:

```bash
npm run api:types                                   # desde el backend arrancado
OPENAPI=../aljawas-backend/app/target/openapi/openapi.json npm run api:types   # o desde un fichero
```

El backend deja ese fichero al compilar (`mvn install -DskipTests`); ver CLAUDE.md para hacerlo sin el backend en
local.

`pedir(api.GET(...))` devuelve el `data` de la respuesta o lanza `ErrorApi` con el código y el mensaje del
backend.

## Estructura

```
src/
  api/          cliente HTTP, renovación del token, tipos generados
  auth/         sesión, AuthProvider (useAuth), permisos
  app/          estructura (barra inferior), módulos y sus permisos
  componentes/  UI común y marca (logo, celosía, ornamento)
  paginas/      pantallas
```

## Diseño

- Colores: tinta (negro cálido del logo), papel (marfil), azafrán (acento) y alheña (errores). Definidos en
  `src/styles.css`.
- Tipografías: Fraunces para títulos y Manrope para el texto.
- Motivo: celosía de estrellas de ocho puntas (`Patron` en `componentes/marca.tsx`).
- Móvil primero: barra de pestañas abajo, botones de 48 px como mínimo, campos de 16 px (iOS no hace zoom)
  y márgenes de zona segura.
