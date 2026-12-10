# Ingeniería inversa · Sudoku.com

> **Historia H1.1 (Sprint 1)** · Proyecto n.º 30 (Sudoku) · Sitio de referencia: `https://sudoku.com/`
>
> Estudio realizado con Chrome DevTools (Elements, Styles, Application, Network y Lighthouse) documentando únicamente los datos visibles en las capturas guardadas en `docs/capturas/`.
>
> Reglas: se recrea la experiencia, no la marca. No se descargan archivos del sitio ni se recrean pantallas de inicio de sesión o de pago.

---

## 1. Estructura (pestaña Elements)

### Etiquetas semánticas presentes y ausentes

- **Presentes en las capturas:**
  - `<html lang="en">` con documento estándar `<!DOCTYPE html>`.
  - `<header id="masthead" class="header wide-postcards" role="banner">` para la cabecera principal.
  - `<nav>` (con display `flex`) dentro de `.game-controls-wrapper`, que agrupa `.game_statistics` y `.new-game-button-wrapper`.
  - `<a id="teconsent" hidden aria-hidden="true" tabindex="-1" consent="0|1|2" aria-label="Open Cookie Preferences Modal" class="truste_caIcon_display" role="complementary">` para el acceso al modal de preferencias de cookies.
- **Ausentes o reemplazadas por contenedores genéricos (`<div>`) y `<canvas>`:**
  - No se observa una etiqueta `<main>` envolviendo el área de juego en los fragmentos inspeccionados; la zona central depende de contenedores genéricos (`.game-wrapper`, `#game`, `.game-controls-wrapper`).
  - El tablero principal no utiliza celdas HTML semánticas ni tablas/botones accesibles individuales: se dibuja completamente dentro de un único `<canvas width="2000" height="2000" style="width: 436px; height: 436px;">` ubicado en `<div id="game" class="game">`.

### Organización del layout y capas del DOM

- **Capas externas directas bajo `<body>`:** antes de `#masthead`, el documento incluye un `<svg id="postcards-crown-defs" width="0" height="0" style="position: absolute;">`, dos contenedores flotantes de video (`#vidazoo-container.vidazoo-float` con `style="bottom: 0px;"` y `#own-video-container.own-video.own-video-float`), un bloque en línea `<style>#teconsent { display: none !important; }</style>` y `#consent_blackbar`.
- **Capas auxiliares del tablero (`.game-wrapper`):** junto a `.loading-screen`, el contenedor `.game-wrapper` apila múltiples capas alrededor del tablero:
  - `.best-score-notification` (`flex`)
  - `#pause-overlay.pause-overlay`
  - `#game-smart-message.game-tip.message` y `.game-tip` con el texto `"Select a cell, then tap a number to fill in the cell"`
  - `#sh-canvas.smart-hint_canvas` (capa auxiliar de pistas inteligentes)
  - `#game.game` con el `<canvas>` del tablero
- **Controles con Flexbox:** debajo de `.game-wrapper`, `.game-controls-wrapper.show_control_before` incluye `.smart-hint_carousel` y un `<nav>` con `flex` que contiene `.game_statistics` (`flex`) y `.new-game-button-wrapper`.

![Estructura general en Elements y Styles de Sudoku.com](capturas/Captura%20de%20pantalla%202026-12-09%20224317.png)

![Tablero en canvas y capas auxiliares dentro de game-wrapper](capturas/Captura%20de%20pantalla%202026-12-09%20225101.png)

---

## 2. Sistema de diseño (pestaña Elements → Styles)

> Nota: Las capturas registran la pestaña `Styles` sobre `<body>` y los atributos en línea de `<html>`. Los valores que requieren la pestaña `Computed` (como tamaño base de texto o radios de borde) no aparecen visibles en las capturas y se indican explícitamente como no visibles.

| Elemento | Valor observado en capturas |
| --- | --- |
| Variables de degradado en `<html>` | `--postcards-gradient-start: #3fe2f6` (`rgb: 63, 226, 246`), `--postcards-gradient-end: #008fad` (`rgb: 0, 143, 173`) |
| Color de fondo | No visible en las capturas tomadas |
| Color de resaltado táctil (`body, html`) | `-webkit-tap-highlight-color: rgba(0, 0, 0, .12)` |
| Tipografía base (`body, html`) | `font-family: Hauss, sans-serif` (hoja `ref-game.d48f75b3.css:1`) |
| Tipografía de títulos | No visible en las capturas tomadas |
| Tamaño base del texto | No visible en las capturas tomadas |
| Variables dinámicas de layout en `<html>` | `--vh: 730px`, `--vw: 982px`, `--mg: 0px`, `--coff: 1.55741127348643`, `--hw: 118px`, `--gw: 500px`, `--mobile-menu-bottom: 0px`, `--cmp-banner-bottom: 0px` |
| Reglas base de `body` (`ref-game.d48f75b3.css:1`) | `box-sizing: border-box`, `margin: 0`, `padding-bottom: 0px`, `cursor: default`, `transition: padding .5s ease` |
| Clases de contexto en `<body id="body">` | `sb-activated postcards-activated new-breakpoints device-desktop main-page gamescreen-page lang-en classic` |
| Radio de bordes | No visible en las capturas tomadas |

---

## 3. Red (pestaña Network)

### Resumen general visible

- **Totales en la barra inferior (filtro `All`, sin throttling):** **`999 requests`**, **`1.3 MB transferred`**, **`24.4 MB resources`**.
- **Consola de DevTools en ese instante:** `1178` errores, `212` advertencias y `13` mensajes (en aumento progresivo respecto a las capturas previas: `526` errores en Elements, `664` en el tablero y `865` en Application).

### Peticiones observables en la captura

| Petición (Name) | Status | Type | Initiator | Size | Time | Observación |
| --- | --- | --- | --- | --- | --- | --- |
| `pack` | `200` | `fetch` | `ref-game.ea29739` | `0.1 kB` | `399 ms` | Petición funcional visible iniciada por el bundle del juego |
| `collect?v=2&tid=G-LKCCSV4W...` (3 visibles) | `204` | `fetch` | `js?id=G-LKCCSV4W` | `0.0 kB` | `56 ms`–`248 ms` | Envíos de analítica sin contenido de respuesta (`204`) |
| `bids/?_=1796872632125` … `bids/?_=1796872646465` (16 visibles) | `(blocked...)` | `xhr` | `VM705 sbt.js:2` | `0.0 kB` | `22 ms`–`55 ms` | Ráfaga repetitiva en pares aproximadamente cada 2 segundos |
| `cookie?partnerId=appnexus&...` | `(blocked...)` | *(vacío)* | `getuid` | `0.0 kB` | `1 ms` | Sincronización de cookies de terceros bloqueada |
| `liveView.php?s=117976&cbust...` | `(blocked...)` | `script` | `ref-game.ea29739` | `0.0 kB` | `17 ms` | Script externo bloqueado |

- **Formato de respuesta (JSON):** el cuerpo de respuesta de `pack` no fue expandido en la captura, por lo que no se incluye ejemplo de payload inventado. Tampoco se capturaron interacciones de búsqueda o filtrado.

![Tráfico de red con 999 requests, peticiones bloqueadas, analítica 204 y fetch pack](capturas/Captura%20de%20pantalla%202026-12-09%20231834.png)

---

## 4. Estado (pestaña Application → Local storage)

- **Parámetros de URL, Cookies y Session storage:** no se expandieron en las capturas tomadas (en la barra lateral de `Application` solo aparece seleccionado `Local storage → https://sudoku.com`).
- **Orígenes visibles en `Local storage`:** además de `https://sudoku.com`, aparecen cuatro orígenes externos (`https://eus.rubicon...`, `https://onetag-sys....`, `https://u.openx.net` y `https://www.googl...`).
- **Claves de `https://sudoku.com` visibles en `Local storage`:**
  - **Progreso y estado del juego:**
    - `best_levels`: `{"classic":{"last250Lvls":["e43...`
    - `best_score`: `{"daily":{"score":150,"lastRes...`
    - `daily_streak`: `{"current":0,"lastStreak":0,"la...`
  - **Sesión interna, eventos y control de anuncios:**
    - `can_show_interstitial_ads`: `true`
    - `ets`: `[{"id":"0ad98a48c2597b8","e...`
    - `ets_id`: `"0000000045efb3f20000000...`
    - `ets_session`: `{"date":1796871515.73,"num...`
    - `ets_session_events`: `{"dc_banner":2,"dc_widget_h...`
    - `ets_temp`: `[]`
  - **Claves de terceros / publicidad y rastreo en el mismo origen:**
    - `_GESPSK-esp.criteo.com`, `_GESPSK-rtbhouse`, `_gcl_ls`, `_pubcid`, `_pubcid_exp` (`Fri, 10 Dec 2027 02:55:01 GMT`), `ad_native_waterfall_tier`, tres claves con prefijo `aps:fe919bf4-53c9-430b-a9...` (con datos como `"architecture":"x86"`, `"liveintent","merkle"` y un UUID) y `cto_bundle`.
- **IndexedDB:** aunque no se abrió su panel, el reporte de Lighthouse advierte la posible presencia de datos en `IndexedDB` afectando el rendimiento de carga.

![Claves de Local storage en https://sudoku.com y orígenes externos](capturas/Captura%20de%20pantalla%202026-12-09%20225842.png)

---

## 5. Rendimiento y accesibilidad (pestaña Lighthouse)

Auditoría ejecutada sobre `https://sudoku.com/` (`23:07:26 - sudoku.com`).

| Métrica | Sitio original (`sudoku.com`) | Mi versión |
| --- | --- | --- |
| Performance (Rendimiento) | **33** (rango `0–49`) | Pendiente (H1.3) |
| Accessibility (Accesibilidad) | **87** (rango `50–89`) | Pendiente (H1.3) |
| Best Practices (Buenas prácticas) | **96** (rango `90–100`) | Pendiente (H1.3) |
| SEO | **100** (rango `90–100`) | Pendiente (H1.3) |

### Advertencias e *Insights* visibles en Lighthouse

- **Advertencia de ejecución:** *"There may be stored data affecting loading performance in this location: IndexedDB. Audit this page in an incognito window to prevent those resources from affecting your scores."*
- **Insights críticos (triángulo rojo):**
  - **Render-blocking requests** — `Est savings of 560 ms`
  - **Use efficient cache lifetimes** — `Est savings of 1,587 KiB`
  - **Legacy JavaScript** — `Est savings of 66 KiB`
  - **Forced reflow**
  - **LCP request discovery**
  - **Network dependency tree** — incluye advertencia: *"More than 4 `preconnect` connections were found. These should be used sparingly and only to the most important origins."*
- **Insights secundarios (cuadro naranja / círculo gris):**
  - **Improve image delivery** — `Est savings of 4 KiB`
  - **Modern HTTP**
  - **Layout shift culprits**

![Resumen de puntuaciones de Lighthouse y advertencia de IndexedDB](capturas/Captura%20de%20pantalla%202026-12-09%20230912.png)

![Sección Insights de Lighthouse en Sudoku.com](capturas/Captura%20de%20pantalla%202026-12-09%20230947.png)

---

## 6. Hallazgos

| # | Categoría | Hallazgo | Captura |
| --- | --- | --- | --- |
| 1 | Estructura | **Tablero renderizado en un único `<canvas>` de alta densidad:** dentro de `#game`, el tablero usa `<canvas width="2000" height="2000" style="width: 436px; height: 436px;">` (resolución interna > 4,5x frente al tamaño CSS), lo que prioriza nitidez visual pero deja las celdas fuera del DOM accesible. | [Tablero en canvas](capturas/Captura%20de%20pantalla%202026-12-09%20225101.png) |
| 2 | Estructura | **Semántica parcial y sobrecarga de capas `<div>`:** solo aparecen `<header id="masthead" role="banner">` y `<nav>` en los controles, mientras que el área de juego carece de `<main>` visible y apila múltiples capas (`.loading-screen`, `.best-score-notification`, `#pause-overlay`, `.game-tip`, `#sh-canvas`, `.smart-hint_carousel`). | [Elements general](capturas/Captura%20de%20pantalla%202026-12-09%20224317.png) · [Capas del juego](capturas/Captura%20de%20pantalla%202026-12-09%20225101.png) |
| 3 | Estructura | **Inyección de contenedores externos y ocultación forzada de consentimiento:** bajo `<body>` coexisten contenedores flotantes de video (`#vidazoo-container`, `#own-video-container`), un SVG oculto (`#postcards-crown-defs`) y el enlace `#teconsent` (`hidden`, `aria-hidden="true"`, `tabindex="-1"`) ocultado además con `<style>#teconsent { display: none !important; }</style>`. | [Capas externas y `#teconsent`](capturas/Captura%20de%20pantalla%202026-12-09%20224317.png) |
| 4 | Sistema de diseño | **Tokens dinámicos de dimensiones y paleta en `<html>`:** `<html>` concentra variables CSS en línea para medidas del viewport/tablero (`--vh: 730px`, `--vw: 982px`, `--hw: 118px`, `--gw: 500px`, `--coff: 1.55741127348643`) y colores de degradado (`#3fe2f6` a `#008fad` y sus valores RGB). | [Variables CSS en `<html>`](capturas/Captura%20de%20pantalla%202026-12-09%20224317.png) |
| 5 | Sistema de diseño | **Tipografía base, banderas en `<body>` y uso de Flexbox en controles:** `ref-game.d48f75b3.css` aplica `font-family: Hauss, sans-serif`, `box-sizing: border-box`, `margin: 0` y `transition: padding .5s ease`; `<body>` acumula clases de estado/modo (`device-desktop`, `gamescreen-page`, `lang-en`, `classic`) y bloques como `.best-score-notification`, `<nav>` y `.game_statistics` usan Flexbox. | [Styles en `<body>`](capturas/Captura%20de%20pantalla%202026-12-09%20224317.png) · [Flexbox en controles](capturas/Captura%20de%20pantalla%202026-12-09%20225101.png) |
| 6 | Estado | **Persistencia local del juego en JSON dentro de `localStorage`:** bajo `https://sudoku.com` se almacenan claves funcionales como `best_levels`, `best_score` (`daily.score: 150`) y `daily_streak` (`current: 0`, `lastStreak: 0`), junto a claves de sesión/eventos (`ets`, `ets_id`, `ets_session`, `ets_session_events`, `ets_temp`) y `can_show_interstitial_ads: true`. | [Local storage del juego](capturas/Captura%20de%20pantalla%202026-12-09%20225842.png) |
| 7 | Estado | **Fuerte presencia de almacenamiento publicitario de terceros:** `Local storage` registra otros cuatro orígenes externos (`eus.rubicon...`, `onetag-sys....`, `u.openx.net`, `www.googl...`) y mezcla en `https://sudoku.com` claves publicitarias (`_GESPSK-esp.criteo.com`, `_GESPSK-rtbhouse`, `_gcl_ls`, `_pubcid`, `ad_native_waterfall_tier`, claves `aps:...`, `cto_bundle`). | [Local storage y terceros](capturas/Captura%20de%20pantalla%202026-12-09%20225842.png) |
| 8 | Red | **Volumen elevado de tráfico y acumulación continua de errores en consola:** la pestaña `Network` alcanza `999 requests`, `1.3 MB transferred` y `24.4 MB resources`, mientras los errores de consola crecen progresivamente a lo largo de la inspección (`526` → `664` → `865` → `1178` errores). | [Network 999 requests](capturas/Captura%20de%20pantalla%202026-12-09%20231834.png) |
| 9 | Red | **Bucle constante de subastas publicitarias bloqueadas:** `VM705 sbt.js:2` dispara pares repetidos de peticiones `xhr` a `bids/?_=...` cada ~2 segundos (`22 ms`–`55 ms`), sumadas a `cookie?partnerId=appnexus&...` y `liveView.php?s=117976&cbust...`, todas con estado `(blocked...)`. | [Peticiones `bids/` bloqueadas](capturas/Captura%20de%20pantalla%202026-12-09%20231834.png) |
| 10 | Red | **Contraste entre telemetría `204` y carga mínima del juego (`pack`):** las llamadas `fetch` de analítica (`collect?v=2&tid=G-LKCCSV4W...`) devuelven `204` sin cuerpo (`0.0 kB`), mientras la única petición funcional visible del juego (`pack`, iniciada por `ref-game.ea29739`) responde `200` con apenas `0.1 kB` en `399 ms`. | [Analítica `204` y `pack` `200`](capturas/Captura%20de%20pantalla%202026-12-09%20231834.png) |
| 11 | Lighthouse | **Rendimiento crítico (`33`) frente a SEO (`100`) y Buenas prácticas (`96`), con aviso de `IndexedDB`:** Lighthouse evidencia que el punto más débil del sitio es Performance (`33`), seguido de Accessibility (`87`), y advierte que datos almacenados en `IndexedDB` pueden alterar la medición de carga. | [Lighthouse resumen](capturas/Captura%20de%20pantalla%202026-12-09%20230912.png) |
| 12 | Lighthouse | **Seis cuellos de botella principales en *Insights*:** destacan *Render-blocking requests* (`560 ms`), *Use efficient cache lifetimes* (`1,587 KiB`), *Legacy JavaScript* (`66 KiB`), *Forced reflow*, *LCP request discovery* y *Network dependency tree* (con advertencia por más de 4 conexiones `preconnect`), además de *Improve image delivery* (`4 KiB`), *Modern HTTP* y *Layout shift culprits*. | [Lighthouse Insights](capturas/Captura%20de%20pantalla%202026-12-09%20230947.png) |

---

## 7. Tres mejoras planificadas para mi versión (H1.3)

*(Se documentan las mejoras derivadas de estos hallazgos para implementarlas y verificarlas en H1.3).*

1. **Tablero semántico y accesible en HTML/CSS (Grid) en lugar de un único `<canvas>`:** permitir navegación por teclado, foco visible y lectura clara de cada celda para superar el `87` de Accesibilidad de Sudoku.com y cumplir el requisito del PRD (`≥ 90`).
2. **Interfaz limpia sin scripts publicitarios ni bucles de red (`bids/`):** eliminar contenedores de video flotante, rastreadores de terceros y peticiones repetitivas para mantener `0` errores en consola, reducir drásticamente las `999 requests` y superar con margen el `33` de Performance.
3. **Persistencia de partidas respaldada por API propia y PostgreSQL (sin mezclar estado con claves de terceros):** separar el estado del juego y estadísticas en modelos validados y limpios, evitando dependencias innecesarias en `localStorage` o `IndexedDB`.
