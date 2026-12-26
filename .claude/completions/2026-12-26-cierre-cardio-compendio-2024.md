# 2026-12-26 · Cierre de cardio-compendio-2024

`cardio-compendio-2024` unida a main por fast-forward (1a3b972 → f04c102) y
desplegada a producción. El dueño la probó en el iPhone.

## Pruebas sobre la rama, antes de unir

- Unitarias: 1732 de 1732.
- Tipos (`tsc`) y lint: limpios.
- E2E completo: 60 pasan y 1 se salta (Dietly). Incluye
  `cardio-compendio-2024.spec.ts`: el historial no cambia, el peso por defecto
  solo se usa sin peso registrado y, con peso, gana el último.
- Prettier marca 135 archivos que ya estaban así en main, `docs/DECISIONS.md`
  entre ellos. No es de esta rama.

## Producción

- Vercel: despliegue de producción de f04c102 en `success`;
  https://pancis-hub.vercel.app responde.
- `20261224183540_registro_reglas_2026_12_24_1`: registrada en
  `supabase_migrations.schema_migrations` (se aplicó el 2026-12-24 con el
  respaldo `prod-antes-cardio-20261224-191335`). Comprobado el 2026-12-26, en
  solo lectura: 143 reglas activas en 2026.12.24.1. Producción ya corre el
  código que lee esa versión.

## Respaldos

`respaldos/` (en `.gitignore`) se queda solo con los dos más recientes:
`prod-antes-cardio-20261224-191335.dump` y
`prod-antes-compendio-20261224-132426.dump`. Los otros 15 se borraron a
pedido del dueño. El respaldo semanal cifrado de GitHub Actions sigue aparte.

## Pendiente

- D-CARDIO-01: `META_SEMANAL` a reglas.json la próxima vez que se toque el
  método.
