# Documentación de Pancis Hub

Reorganizada el 7 de diciembre de 2026. Hay dos capas. La documentación anterior (paquete `spec/` de julio, documentos del 26 de julio, `Info/`, los numerados `01`–`10` y la auditoría de julio) se eliminó: lo vigente está en `contexto/04-julio-vigente.md` y `contexto/03-investigacion/`, y el resto queda en el historial de git.

## Qué manda cuando dos documentos se contradicen

La jerarquía completa está en **`contexto/00-LEEME.md`**. En resumen:

1. **Seguridad y privacidad** (`contexto/01-metodo-y-ia/especificacion.md`, sección 9, y `contexto/04-julio-vigente.md`, sección 7).
2. **`contexto/01-metodo-y-ia/especificacion.md`**: alcance y lógica de los motores. La app genera dieta y rutina personalizadas; el alcance de julio (solo sustituciones) quedó reemplazado.
3. **Reglas del coach:** `contexto/01-metodo-y-ia/base.md` y `plantillas.md`.
4. **Límites de la evidencia:** `contexto/01-metodo-y-ia/cientifica.md` y los claims de `contexto/03-investigacion/`. Gana el más prudente.
5. **Decisiones técnicas ya tomadas:** `DECISIONS.md`.

## Las dos capas

### `contexto/`: producto, método y ciencia

Fuente de verdad del producto. Empieza por `contexto/00-LEEME.md`.

### `docs/*.md`: el sistema real

`ARCHITECTURE.md`, `DATABASE.md`, `DECISIONS.md`, `DEFECTOS_CONOCIDOS.md`, `DEPLOYMENT.md`, `SECURITY.md`, `SETUP.md`, `TESTING.md`, `respaldo.md` y los documentos de cada función (`ACCESO_BIOMETRICO`, `ADAPTACION_VISUAL_V11`, `BIBLIOTECA_DIETLY`, `COPILOTO_PRODUCTOS_WEB`, `IDENTIDAD_PANCIS`, `design/`). Describen **lo que existe y por qué se construyó así**, y se actualizan junto con el código.

## Documentos de trabajo

- **`DEFECTOS_CONOCIDOS.md`**: defectos detectados y todavía sin corregir, con su reproducción y el motivo de haberlos pospuesto.
