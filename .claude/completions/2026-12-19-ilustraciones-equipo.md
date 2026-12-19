# 2026-12-19 — Ilustraciones del equipo (rama `entreno-mejoras`)

Sin unir a main (lo decide el usuario).

## Qué se hizo
- Estilo de las 6 muestras aprobado por el usuario. Ajustes que pidió:
  - prensa de piernas redibujada (asiento y respaldo, riel inclinado y la
    plataforma naranja separada del carro);
  - caminadora con pasamanos a los dos lados y un soporte firme.
- Las otras 67, por familias. Se revisó cada una a 34 px (el tamaño de la
  miniatura) y se simplificó lo que no se leía. Las piezas parecidas llevan un
  detalle que las distingue:
  - abductores con las almohadillas por fuera y aductores por dentro;
  - tríceps con almohadilla de brazos y fondos con agarres a los lados.
  Ninguna lleva marcas, logos ni texto.
- Fuente: `src/features/method/equipment-art/svg/`. `npm run equipo` genera
  `art.generated.ts` (ya formateado). El componente es `<EquipmentArt>`.
- Dónde aparecen:
  - en el inventario (cuestionario y perfil);
  - en la sección «Equipo» de la ficha del ejercicio (`equipment_required`);
  - en el chip de equipo del editor, solo cuando la pieza es inequívoca.

## Verificación
- 1686 unitarias pasan, incluida la prueba de una ilustración por id; tipos y
  lint limpios.
- e2e completo: 56 pasan y Dietly se salta, en una sola corrida sin fallas.
- Vercel desplegó acfdda4 sin errores.

## Cómo probarlo
- Perfil → «Tu perfil del método» → «Tu rutina» → «Dónde y con qué»: abre
  un grupo.
- Entrenar → Biblioteca → un ejercicio → «Equipo».
- Editar una rutina → cambiar un ejercicio → «Revisa el cambio» (chip).
