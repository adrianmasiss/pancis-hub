# Catálogo de ejercicios unificado (2026-11-30)

Pedido: sin duplicados, imagen dinámica para todos, explicaciones en español,
búsqueda en español o inglés. GIFs de hasaneyldrm aceptados por el usuario
(uso personal, no comercial).

## Qué se hizo
- `tools/exercise-dataset/`: revisados los 72 dudosos → 34 en `overrides.json`
  (force). Lógica de emparejamiento separada en `scripts/match.ts`.
- `scripts/unificar-catalogo.mts` (`npm run unificar:catalogo [-- --seco]`):
  agrupa (reporte + `datos/fusiones-manuales.json` + nombre normalizado +
  curados), queda una ficha por grupo, repunta referencias y hace soft delete;
  pone gif_url (jsDelivr, commit fijo), name_en, nombre en español (Gemini lite,
  caché `datos/nombres-es.json`, correcciones en
  `datos/nombres-es-correcciones.json`). Se niega a correr si la base ya está
  unificada: la migración se calcula sobre el catálogo sin unificar.
- Migraciones: 20261130000000 (gif_url, name_en), 000001 (generada: 236
  fusiones, 1.794 fichas), 000002 (search_text generado + índice trigram).
- Búsqueda: `lib/exercise-search.ts`, todas las palabras en cualquier orden,
  sin tildes, en español o inglés (biblioteca, catálogo, herramienta de IA).
- Ficha: GIF primero (escritorio y móvil, con crédito © Gym visual); en móvil,
  sin GIF, las dos fotos alternan con fundido.

## Resultado (local)
2.030 → 1.794 ejercicios; 0 nombres repetidos; 1.259 con GIF, 529 con dos
fotos alternadas, 6 sin imagen (bayesiano, katana, péndulo, 3 kettlebell halo/
overhead). 4 sin instrucciones en la fuente (Navaja lateral, Swing a una mano,
Cruz de hierro, Push press): no se inventaron.

## Pendiente
Hecho: prod con 20261129000000-2 y 20261130000000-4 (000004 sube los 923 de ExerciseDB que prod nunca tuvo); main=faf54bd desplegado. Respaldo previo en ~/.pancis-hub/respaldos/.
