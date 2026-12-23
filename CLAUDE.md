# CLAUDE.md

Frontend de Aljawas (React 19, Vite, TypeScript, Tailwind CSS 4, TanStack Query, openapi-fetch). El backend es
`rbnicodev/aljawas-backend`: su `CLAUDE.md` y su `AGENTS.md` tienen las decisiones de negocio y las normas comunes.

**Habla con el usuario en español.**

## Para quién es

Socios de un local social que lo usan **casi siempre desde el móvil**. Diseño *mobile-first*: pantallas de 390 px,
botones grandes, hojas que suben desde abajo (`Hoja`), textos de andar por casa (nada de jerga técnica ni claves
internas a la vista). Cada pantalla nueva o cambiada se revisa en tamaño móvil; si el entorno puede hacer capturas,
se le pasan al usuario.

## Producción y despliegue

- `master` = producción: cada push a master se publica solo en https://aljawas-app.web.app (Firebase, workflow CD).
- **Antes de publicar en master algo que usa endpoints nuevos, el backend tiene que estar ya desplegado.** Si no, la
  app pública falla. Si no puedes comprobarlo, pregunta al usuario.
- **Nunca** se toca la rama `main` (es la app antigua). El proyecto de Firebase `aljawas-a3504` (la dirección de la
  app antigua) es ahora la **demo pública**: la publica el segundo trabajo del CD con `VITE_DEMO=true` (decisión del
  usuario, 2026-12-21). Todo lo de la demo en la app depende de `ES_DEMO` (`src/lib/demo.ts`).
- No vigiles el CI/CD salvo que el siguiente paso dependa de él; pero **no des por publicada una versión sin ver que
  el CI pasó** (una vez se publicó una que no compilaba y no llegó a salir).

## Git y versiones

Git Flow como en el backend: `feature/…` desde develop, merge `--no-ff` a develop, nunca commits directos en develop ni
master. Release: `release/X.Y.Z` desde develop → `npm version X.Y.Z --no-git-tag-version` → merge `--no-ff` a master +
tag `vX.Y.Z` → merge a develop. Conventional Commits en español; los de un asistente, con su `Co-Authored-By`.

## Comprobar antes de mergear

`npm ci && npm run build` (hace `tsc -b` y el build de Vite). Tiene que terminar sin errores: no hay más tests.

## Tipos de la API

`src/api/esquema.d.ts` se genera del contrato OpenAPI del backend; no se edita a mano.

- Con el backend en local: `npm run api:types`.
- Sin backend (p. ej. Claude Code en la nube), desde la rama del backend que tenga los cambios:
  ```bash
  git clone --depth 1 -b develop https://github.com/rbnicodev/aljawas-backend /tmp/backend
  bash /tmp/backend/scripts/entorno-claude.sh            # JDK 25 y Maven (una vez)
  (cd /tmp/backend && mvn -B -ntp -q install -DskipTests) # deja app/target/openapi/openapi.json
  OPENAPI=/tmp/backend/app/target/openapi/openapi.json npm run api:types
  ```
- Después, `npm run build` tiene que pasar.

## Cómo está hecho

- `src/api/cliente.ts`: `pedir(api.GET(...))` devuelve el `data` o lanza `ErrorApi` (código y mensaje del backend).
  Renueva la sesión sola con 401, y con 403 `SIN_PERMISOS` (permisos nuevos), una vez.
- `src/auth`: `useAuth()` → `yo` y `tiene(...permisos)` (cualquiera de ellos; el god, ninguno). Constantes en
  `permisos.ts`. Las pantallas y botones se muestran según permisos, pero quien decide es el backend.
- El god (`yo.es_god`) tiene su propia navegación en `/plataforma` (`src/paginas/plataforma/`) y no entra en las
  secciones de los socios: el backend le responde 403. Lo separa `ConSesion` (`src/app/Estructura.tsx`).
- `src/app/modulos.tsx`: las tarjetas de Inicio y sus permisos. Las rutas, en `src/main.tsx`.
- `src/componentes/ui.tsx`: `Boton`, `Campo`, `Tarjeta`, `Aviso`, `Cargando`, `FilaEnlace`; `Hoja` y `Cabecera`
  aparte. Usa estos antes de crear otros.
- Colores del tema (en `styles.css`): `tinta` (texto, oscuro), `papel` (fondos claros), `azafran` (acento),
  `alhena` (errores, peligro), `oliva` (días comunes).
- Modo claro y oscuro: sigue al sistema y se cambia con el botón de Inicio (`src/lib/tema.ts`, solo en el dispositivo y
  hasta cerrar sesión). En oscuro las variables se dan la vuelta (`styles.css`): usa siempre los colores del tema, nunca
  `dark:` ni colores sueltos, y `color-fijo` en lo que deba verse igual en los dos. Se revisa cada pantalla en ambos.
- `public/sw.js` es **solo** para las notificaciones push: sin `fetch` ni cachés, para que nadie se quede con una versión
  antigua. Lo demás está en `src/lib/push.ts`, `src/paginas/Notificaciones.tsx` y `src/componentes/InvitacionPush.tsx`
  (tarjeta de Inicio). El permiso se pide siempre al pulsar un botón, nunca solo.
- El icono de la app es la última «a» del logotipo (`aljawas-logo.svg`), dorada sobre tinta. Si cambia, cambian todos los
  tamaños de `public/` (favicon, `icono-*`, `apple-touch-icon`); el adaptable y el de iPhone van sin esquinas redondeadas.
- La versión (`package.json`) se ve en Cuenta, y `AvisoVersion` ofrece actualizar si `/version.json` trae otra: cada
  publicación necesita subirla. Una barra fija nueva sobre las pestañas lleva la clase `barra-accion`.
- Cada sección en `src/paginas/<seccion>/` con su `api.ts` (hooks de TanStack Query) y sus pantallas.
- Los nombres de quien reserva son públicos a propósito: no se ocultan.
