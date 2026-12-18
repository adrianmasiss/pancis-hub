# 2026-12-17 — Entreno mejoras, ronda 2 (rama `entreno-mejoras`)

Sin unir a main (lo decide el usuario).

## Pendiente de la ronda 1

- **Migración `20261218000100_rutina_manual` en producción.** Primero el respaldo
  `respaldos/prod-antes-entreno-mejoras-20261217-213301.dump` (pg_dump completo,
  109 tablas con datos). Luego aplicada en una transacción con `ON_ERROR_STOP` y
  registrada en `supabase_migrations.schema_migrations`. Comprobado: la
  restricción acepta `coach`, `ia` y `manual`, y los datos no cambiaron (ia 5,
  coach 2).
- **Ilustraciones de equipo (opción A):** 6 SVG de muestra en
  `docs/propuestas/equipo-svg/`. Son de línea, con `currentColor` y acento
  `--eq-accent`, sin marcas. Todavía no se usan en la app. **Las otras 67 esperan
  la aprobación del estilo.**
- ESLint ignora `desing-reference/` y `output/`: el lint da 0 errores
  (commit 11bc241, junto con el cierre anterior).

## Cambios

1. **«Usar … hoy»** (`swap-sheet.tsx`): es el botón principal, fijo abajo de la
   hoja (`.m-sheet-sticky-foot`) y con el nombre del ejercicio. Está desactivado
   hasta elegir uno; al usarlo sale el aviso «Listo: hoy haces …». En el editor
   (`routine-edit-kit.tsx`, «Revisa el cambio») pasa lo mismo: botón fijo
   abajo (`.m-replace-foot`) con «Usar X» o «Agregar X» y su aviso.
2. **El RIR salía dos veces** (`active-workout.tsx`). Era un duplicado real:
   la casilla RIR de cada serie mostraba el objetivo en gris y se podía editar,
   y además estaba la fila de un toque (paso 6). Las dos cambiaban el mismo
   valor. Ahora:
   - la indicación dice «RIR objetivo: X», o el rango;
   - la única entrada es la fila de un toque;
   - la columna solo muestra el RIR de las series hechas, que se puede corregir.
3. **«Preguntar a la IA»** en la sesión, en la cabecera de la rutina activa y en
   las rutinas, incluidas las etiquetas aria. Revisado a 360 px:
   - en la cabecera de la rutina, los botones pasan a otra línea;
   - en la sesión, las acciones también pasan a otra línea si no caben;
   - los filtros de Rutinas quedan en una línea y se desplazan.

## Verificación

- Unitarias 1683/1683, tipos y lint limpios; e2e completo (ver resumen al
  usuario).
- Capturas a 360 px del antes y el después en la página del artifact
  33bbFmsPDvmGgN4H27GpGw.
