# Paso 8 — Evidencia, créditos y base de conocimiento (especificación §2 y §10)

Unido a main (493bdaa), push y Vercel success. En producción:
`20261217000100` y `000200` (respaldo `prod-antes-paso-8-20261216-235618.dump`)
y `20261217000300` tras revisar a mano 5 estudios al azar contra su resumen
(respaldo `prod-antes-poblacion-limitaciones-20261217-001940.dump`).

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

## Respuestas del dueño (2026-12-16)

7. **Población y limitaciones**: `scripts/datos/poblacion-limitaciones.json`
   (solo del resumen de Europe PMC o Crossref) y migración `20261217000300`
   (solo llena lo vacío). Local: 77 de 96 con población y 44 con limitaciones.
8. **Referencias de ejercicios**: `scripts/etiquetas-ejercicios-verificar.mjs`
   (Crossref + PubMed); enlace solo si coinciden autor, título, año y
   revista. Ahora 46 de 70 tienen enlace; escamilla2006 se rechazó (era un
   resumen de congreso).
9. **Sodio**: frutos rojos y ensalada con un equivalente de USDA; la whey
   queda «sin dato» salvo la etiqueta de la persona. Con presión alta hay un
   aviso de que el total no incluye la sal de cocina.
10. **D-E2E-08** (ajustes-del-dia): bug de React (`pingSuspendedRoot`, react
    #35821 / PR #36134) parcheado con `patches/next+16.2.10.patch`. Ver
    `docs/DEFECTOS_CONOCIDOS.md`.
11. **Revisión visual**: ficha de escritorio (filo que se desplazaba y figura
    sobre los rótulos), `/evidencia/ciencia` en el marco móvil, aviso de
    actualización con solo lo que cambió y con tildes.

## Pruebas nuevas

`credits.test.ts`, `knowledge-chunks.test.ts`, `method-update.test.ts`,
`rule-labels.test.ts`, `science-topics.test.ts`, `muscle-backing.test.ts`,
`diet-sodium.test.ts`, `tag-reference-verify.test.ts`,
`react-ping-patch.test.ts`, `mobile/routes.test.ts`, `e2e/paso-8.spec.ts`.

## Pendiente del dueño

- 24 de 70 referencias de ejercicios siguen sin enlace (ninguna coincidió).
