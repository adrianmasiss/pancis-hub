# Paso 2 · Decisiones del método, sincronía y datos base (2026-12-07)

Rama `paso-2`. Decisiones en `docs/DECISIONS.md` (2026-12-07).

- reglas.json 2026.12.07.2: 97 valores con `registro` (unidad, nivel, tipo,
  fuente, claim), MET del Compendio 2024, CALC-RECAL-01, SEG-DE-01 y
  CALC-FACTOR-01 reescritas; sin `proteina_delgado_grasa_pct`.
- App sincronizada (`npm run metodo`); fuera `personalizacion.md`.
- Proteína en déficit moderado: 2,0 g/kg para todos; mínimo 3 comidas.
- Registro sembrado en `formula_versions` (`ams.*`, `kb_version`), 16 v1
  desactivadas; `activeFormulaKey` para el copiloto; prueba de coincidencia.
- Migraciones 20261207000000–300 aplicadas en local con psql (la CLI falla con
  LegacyMigrationMissingRemoteError).
- Pendiente en producción: control 1740, `scripts/sql/quitados-en-uso.sql`,
  aplicar las 4 migraciones.
