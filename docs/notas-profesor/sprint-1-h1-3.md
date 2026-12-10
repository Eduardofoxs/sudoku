# Notas para el Profesor · Sprint 1 (H1.3)

**Alumno:** Carlos Solórzano  
**Proyecto:** Ciber Sudoku 2077 (`sudoku`, N.º 30)  
**Sitio de referencia:** Sudoku.com  

## Contexto sobre las mejoras y medición en H1.3

Durante el desarrollo de la historia **H1.2** (creación de las 3 pantallas en `clon/`), se implementaron desde el inicio las correcciones a las principales deficiencias detectadas en `Sudoku.com` durante la ingeniería inversa (**H1.1**). Debido a esto, las mejoras solicitadas en **H1.3** ya venían integradas en la base de código aprobada de `clon/`, por lo que no se tomó una captura de auditoría previa sin optimizar.

## 3 Mejoras implementadas frente a Sudoku.com

1. **Tablero semántico y accesible (Reemplazo de `<canvas>`):**
   - *Problema original:* `Sudoku.com` renderiza la cuadrícula dentro de un elemento `<canvas>`, lo que oculta la estructura de celdas a lectores de pantalla y dificulta la navegación nativa por teclado.
   - *Solución:* Se construyó una cuadrícula 9×9 mediante HTML y CSS Grid (`role="grid"`), con etiquetas ARIA dinámicas y soporte completo de atajos de teclado (flechas de dirección, teclas `1–9`, `Backspace`, `N` para notas, `Z` para deshacer y `H` para pistas).

2. **Eliminación de rastreadores, publicidad y barreras de acceso:**
   - *Problema original:* El sitio de referencia carga múltiples scripts de terceros, rastreadores, anuncios intrusivos y ventanas de inicio de sesión o suscripción.
   - *Solución:* `Ciber Sudoku 2077` opera con **0 scripts externos**, **0 rastreadores** y sin muros de pago o registro, priorizando una carga instantánea y limpia.

3. **Modo Cubo multicara y persistencia local propia:**
   - *Problema original:* La experiencia estándar se limita a tableros planos 9×9 y vincula estadísticas avanzadas a cuentas externas.
   - *Solución:* Se incorporó el **Modo Cubo** (6 caras navegables con estados, notas e historial de deshacer independientes) junto al modo clásico, guardando las estadísticas en una única clave local (`ciber_sudoku_2077_stats`) en `localStorage`.

## Resultados de Auditoría Lighthouse

La auditoría se ejecutó sirviendo la carpeta `clon/` mediante servidor HTTP local (`http://localhost:3000/`):

| Categoría | Puntaje Obtenido | Meta del Sprint |
| :--- | :---: | :---: |
| **Performance (Rendimiento)** | **100** | — |
| **Accessibility (Accesibilidad)** | **100** | ≥ 90 |
| **Best Practices (Buenas prácticas)** | **100** | ≥ 90 |
| **SEO** | **100** | — |

*(Nota: Las capturas de respaldo del reporte Lighthouse 100/100/100/100 y la vista responsive a 375 px y 1280 px se adjuntan en la evidencia del Pull Request y en el video de entrega del Sprint 1).*