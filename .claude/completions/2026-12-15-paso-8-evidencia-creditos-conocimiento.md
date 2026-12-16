# Paso 8 — Evidencia, créditos y base de conocimiento (especificación §2 y §10)

Rama `paso-8` (sin unir a main). Migraciones aplicadas solo en local.

## Qué se hizo

1. **Créditos**: texto de la especificación §10 en `method/credits.ts`; se
   muestra en Evidencia, `/evidencia/ciencia` y «Acerca de» (Configuración en
   escritorio, perfil en el teléfono), con la versión y la fecha de la base.
2. **Evidencia**: `/evidencia/ciencia` con fichas por tema (§1–§9) y «Método
   frente a la ciencia» (§11) con filtro por veredicto. Nivel del documento;
   población, limitaciones y DOI/PMID del catálogo. Nombres legibles de las
   118 reglas (`lib/evidence/rule-labels.ts`); `seleccion_ejercicio` oculta.
3. **Base de conocimiento**: migración `20261217000100`, fragmentos en
   `knowledge-chunks.ts`, servicio en `knowledge-store.ts` (indexa al primer
   uso, búsqueda en PostgreSQL con respaldo en memoria). Copiloto: núcleo con
   las secciones críticas, contexto recuperado por pregunta y herramienta
   `search_knowledge`. `npm run metodo` copia desde docs/contexto y versiona.
4. **Aviso de actualización**: `method-update.ts` + `method-update-query.ts`;
   en Nutrición → Plan y Entrenar (escritorio y teléfono). Recalcular abre el
   chat de la rutina o el generador de dieta, con antes y después.
5. **Ejercicios**: músculos y respaldo en las dos fichas; fuera la puntuación
   /10 de la ficha de escritorio.
6. **Sodio**: `sodio-alimentos.json` (USDA FDC), migración `20261217000200`,
   `limitSodium` y DIET-SODIO-01 en el generador.

## Pruebas nuevas

`credits.test.ts`, `knowledge-chunks.test.ts`, `method-update.test.ts`,
`rule-labels.test.ts`, `science-topics.test.ts`, `muscle-backing.test.ts`,
`diet-sodium.test.ts`, `e2e/paso-8.spec.ts`.

## Pendiente del dueño

- Aprobar las dos migraciones para producción (respaldo antes).
- Población y limitaciones faltan en casi todo el catálogo.
- 63 de 70 referencias de etiquetas de ejercicios no traen DOI ni PMID.
- Whey, frutos rojos y ensalada sin sodio; la sal de cocina no se cuenta.
