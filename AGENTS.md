<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## Contexto del producto (obligatorio)

- La fuente de verdad del producto es docs/contexto/. Empieza siempre por docs/contexto/00-LEEME.md.
- Jerarquía si dos documentos chocan: 1) seguridad, 2) docs/contexto/01-metodo-y-ia/especificacion.md,
  3) reglas del coach (base.md, plantillas.md), 4) límites de la evidencia (cientifica.md y los claims
  de docs/contexto/03-investigacion; gana el más prudente), 5) decisiones técnicas ya tomadas (docs/DECISIONS.md).
- El alcance del MVP de julio (solo sustituciones, sin generar planes) quedó reemplazado: la app genera
  dieta y rutina personalizadas y conserva las sustituciones "solo por hoy".
- Ningún número sin fuente: las constantes viven en reglas.json o en el registro de reglas de la base de
  datos, no escritas a mano en el código. Los cálculos son código determinista; el modelo explica, no
  inventa números.
- La app usa copias de los documentos del método en src/features/method/ (reglas.json y knowledge/*.md,
  generados con `npm run metodo`). La versión vigente está en docs/contexto/01-metodo-y-ia/; si difieren,
  manda docs/contexto.
- Las escalas 1–10 del catálogo de ejercicios son parámetros internos: nunca se muestran como evidencia.
- Créditos: el Método AMS se basa en el método público de Daniel Solís Fournier (DSF Coaching, @dansolfou).
  Mostrar el crédito y aclarar que no hay afiliación ni aval (especificación, secciones 0 y 10).
- Los documentos técnicos del sistema real están en docs/ (ARCHITECTURE, DATABASE, DECISIONS…) y se
  actualizan junto con el código.
- Todo cambio de plan del usuario se propone con el antes y el después y espera su confirmación.
- Migraciones nuevas, nunca modificar columnas existentes, RLS en toda tabla con datos del usuario.
- Trabajo por pasos: haz solo el paso que te pido, en su propia rama, y al terminar dame un resumen de lo
  que cambiaste y cómo probarlo.
