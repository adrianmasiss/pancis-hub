# Arreglo de los defectos D-E2E-01…06 (2026-12-12, rama arreglo-defectos)

Los seis resueltos; detalle de causa y solución en `docs/DEFECTOS_CONOCIDOS.md`.
Sin migraciones.

| Defecto | Causa | Arreglo |
|---|---|---|
| 01 búsqueda | El buscador nuevo de OFF manda `categories`/`brands` como listas (`en:…`) | `text()`/`tags()` en `open-food-facts.ts`; normalizar nunca lanza; proveedor que lanza = caído |
| 03 kcal | `searchFoods` no aplicaba la corrección; `insertMealItem` sí | `applyCorrection` en `searchFoods` |
| 05 historial | `swapDietItemForDay` sin `recordChange` | acción `alimento_sustituido_por_dia` |
| 02 Slot failed | Hijo de `Button asChild` desde servidor llega como lazy→lazy; Radix desenvuelve uno | `useSlotChild` en `Button`/`Badge` |
| 04 mediciones | Orden solo por fecha sin hora | `created_at`, `id` en la consulta; `oldestFirst` |
| 06 Escape | Radix engancha el oyente de Escape al renderizar: carrera al abrir | `FocusCardContent` filtra por foco y atiende `onKeyDown` |

Pruebas: `e2e/defectos-conocidos.spec.ts` sin `test.fail`/`fixme`; rodeos
quitados de `flujo-minimo` y `alternative-explorer`.

Trampas para la próxima vez:
- Un error de SSR sin pila de componentes: registrar en el componente
  sospechoso el tipo del hijo (`$$typeof`, `_payload.status`) desde el
  servidor; el registro de Next está en `.next/dev/logs/next-development.log`.
- Para distinguir una carrera de un defecto lógico: repetir con y sin una
  espera de 300 ms, y con y sin el arreglo.

## Estado al cerrar

- Unitarias 1029/1029, tipos limpios, lint igual que main (5 errores ajenos en
  `desing-reference/` y `output/`).
- Recorrido completo: las 6 pruebas de defectos pasan; fallan de forma
  intermitente 1–3 pruebas por **D-E2E-07** (previo: dos copias de la página
  un instante tras entrar; 5/20 en main, 2/20 en la rama). Por eso NO se unió
  a main: la condición era «si todo pasa».
- Una pista falsa que costó tiempo: se culpó a `use()` del arreglo de Slot;
  medir main con la misma sonda lo descartó. Medir antes de culpar.
