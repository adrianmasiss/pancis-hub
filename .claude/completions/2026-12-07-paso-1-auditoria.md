# Paso 1: lectura y auditoría (2026-12-07)

Rama `paso-1`. Sin cambios en el código de la app.

## Entregable

`docs/auditoria-paso-1.md`:

- Diferencias entre las copias de la app y `docs/contexto/01-metodo-y-ia`: `reglas.json` `2026.12.06` → `2026.12.07` y los `.md`.
- Relación entre los dos motores de nutrición y la propuesta para unificarlos.
- Auditoría contra la §14.1 de la especificación, constantes en conflicto, plan para los pasos 2 a 9 y 11 decisiones pendientes.

## Hallazgos clave

- `cientifica.md` del contexto tiene el mismo contenido pero perdió los `###`: rompería `scripts/evidencia-ams-parse.mjs`.
- El motor de julio (`calculateInitialTargets`, `DEFAULT_FORMULAS`, `getNutritionFormulas`) es código muerto. Pero `formula_versions` v1 sigue alimentando Evidencia y el copiloto con números distintos a los del cálculo.
- `energy-availability.ts` está probado, pero ninguna parte de la app lo usa.
- No hay semilla, 5 días, columnas `_v2` ni validador único de la §9.
- Casi todos los claims de `03-investigacion` siguen «pendientes de aprobación humana».

## Estado

414 pruebas pasan (method, onboarding, training). El informe espera las decisiones del usuario antes del paso 2.
