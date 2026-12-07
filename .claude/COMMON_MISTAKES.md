# Common Mistakes

**⚠️ CRITICAL - Read at session start**

---

## Top 5 Critical Mistakes

### 1. Seguir la documentación vieja

**Síntoma**: se citan rutas que ya no existen (`docs/spec`, `docs/investigacion`, `_old-docs`, `Info/`) o se dice que la app "no genera planes".
**Check**: la fuente de verdad es `docs/contexto/00-LEEME.md`.
**Fix**: releer la jerarquía de `docs/contexto/00-LEEME.md` y la sección 0 de `docs/contexto/01-metodo-y-ia/especificacion.md`.

### 2. Números mágicos en el código

**Síntoma**: una constante nutricional o de entrenamiento escrita a mano en un `.ts`.
**Check**: ¿está en `reglas.json` o en el registro de reglas, con su fuente?
**Fix**: moverla allí y citar el claim o la regla.

### 3. Editar los documentos del método en el lugar equivocado

**Síntoma**: cambios en `src/features/method/knowledge/content.generated.ts` a mano, o copias desalineadas.
**Check**: la versión vigente está en `docs/contexto/01-metodo-y-ia/`.
**Fix**: copiar a `src/features/method/knowledge/` y correr `npm run metodo`.

### 4. Cambiar el plan del usuario sin confirmación

**Síntoma**: el copiloto o un ajuste modifica la dieta o la rutina directamente.
**Check**: todo cambio se propone con el antes y el después.
**Fix**: pasar por el flujo de confirmación (especificación, sección 8.4).

### 5. Mostrar parámetros internos como ciencia

**Síntoma**: la interfaz muestra estabilidad, técnica o fatiga 1–10 como evidencia, o una cifra exacta donde la evidencia da un rango.
**Check**: claims BIO-002 y BIO-009; especificación, secciones 5.4 y 5.5.
**Fix**: usar los parámetros solo para ordenar candidatos y mostrar rangos.

---

**Last Updated**: 2026-12-07
