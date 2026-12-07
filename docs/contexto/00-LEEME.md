# Contexto de Pancis Hub: qué manda y en qué orden leer

Actualizado el 7 de diciembre de 2026.

## Créditos

El Método AMS se basa en el método público del coach Daniel Solís Fournier (DSF Coaching, @dansolfou), completado con evidencia científica y adaptado por Adrian Masís Salazar. Pancis Hub no está afiliado a DSF Coaching ni cuenta con su aval. La app debe mostrar este crédito (especificación, secciones 0 y 10).

## Jerarquía cuando dos documentos se contradicen

1. **Seguridad y privacidad:** la sección 9 de `01-metodo-y-ia/especificacion.md` y la sección 7 de `04-julio-vigente.md`. Si chocan, gana la más prudente.
2. **`01-metodo-y-ia/especificacion.md`:** define el alcance y la lógica de los motores. Reemplaza el alcance de julio, que era solo de sustituciones y no generaba planes.
3. **Reglas por defecto del coach:** `01-metodo-y-ia/base.md` y `plantillas.md`.
4. **Límites de la evidencia:** `01-metodo-y-ia/cientifica.md` y los claims de `03-investigacion/`. Si chocan, gana el más prudente.
5. **Decisiones técnicas ya tomadas en el código:** `docs/DECISIONS.md` y `docs/ARCHITECTURE.md` del repositorio.

## Orden de lectura

| # | Archivo | Para qué |
|---|---|---|
| 1 | `01-metodo-y-ia/especificacion.md` | Cómo debe funcionar la app |
| 2 | `01-metodo-y-ia/base.md` | El método (documento principal) |
| 3 | `01-metodo-y-ia/plantillas.md` | Rutinas y comidas de referencia |
| 4 | `01-metodo-y-ia/cientifica.md` | Evidencia, rangos y límites |
| 5 | `01-metodo-y-ia/reglas.json` | Valores y reglas para cargar en el registro de reglas (`formula_versions`) |
| 6 | `02-biblioteca-ejercicios/LEEME_metodologia_etiquetas_v2.md` | Columnas de ejercicios y migraciones |
| 7 | `03-investigacion/README.md` y `claims/` | Auditoría de cada constante: grado, población y limitaciones |
| 8 | `04-julio-vigente.md` | Lo que sigue vigente de julio: sustituciones "solo por hoy", datos de alimentos, biometría, evidencia y RAG, seguridad, esquemas |

## Nombres de archivo

La especificación nombra los archivos del método con sus nombres largos. Aquí equivalen a:

| En la especificación | Aquí |
|---|---|
| `1_Metodo_AMS_Base_de_conocimiento_IA.md` | `01-metodo-y-ia/base.md` |
| `2_Metodo_AMS_Plantillas_rutinas_y_comidas.md` | `01-metodo-y-ia/plantillas.md` |
| `3_Metodo_AMS_Base_cientifica.md` | `01-metodo-y-ia/cientifica.md` |

## Qué no está aquí, a propósito

- **Documentos técnicos del sistema real** (`ARCHITECTURE`, `DATABASE`, `DECISIONS`, `DEFECTOS_CONOCIDOS`, `SECURITY`, `TESTING`, etc.): se quedan en `docs/` del repositorio, donde se actualizan con el código.
- **`AGENTS.md`, `CLAUDE.md`, `PRODUCT.md` y `DESIGN.md`:** se quedan en la raíz del repositorio, donde los leen las herramientas.
- **`evidencia-ams.json` y `evidencia-ams-decisiones.json`** son el resultado ya verificado de las referencias. Si algún script del repositorio usa además `evidencia-ams-verificacion.json`, ese archivo se queda donde está.
- **`03-investigacion/informe_completo_integrado.md`** es una fuente secundaria de consulta: no se lee completo ni se cita en el código.
