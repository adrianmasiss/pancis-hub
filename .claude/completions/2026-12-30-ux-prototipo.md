# Prototipo navegable de la navegación nueva (rama ux-prototipo)

30 dic 2026 · Sin unir a main.

## Qué se hizo

- Ruta `/prototipo` con la app nueva: barra Hoy · Entrenar · Nutrición · Progreso · Tú, «✦ Preguntar» y
  «¿Cómo funciona?» en cada sección, sesión de entreno, primer uso completo (registro, recorrido,
  cuestionario de 6 pasos, bienvenida) y panel de prueba (cuenta nueva/con datos, sin conexión,
  cargando/error/vacío por sección, reiniciar primer uso).
- Código en `src/prototipo/` y `src/app/prototipo/`. Reusa los componentes reales de `src/mobile`.
  Datos de ejemplo y estado en `localStorage` (`pc-prototipo-v1`); no lee ni escribe la base.
- Único archivo existente tocado: `src/proxy.ts`. `/prototipo` responde 404 si `prototipoHabilitado()`
  es falso (producción). Donde está habilitado, `/anatomy/*` pasa sin sesión para el maniquí 3D.
- Habilitado: `VERCEL_ENV=preview`, `next dev` o `PROTOTIPO_UX=1`. Nunca con `VERCEL_ENV=production`.
- `docs/ux/leyes-ux.md` (guía copiada) y `docs/ux/jerarquia.md` (tabla de niveles propuesta).

## Verificado

- tsc, eslint y vitest (1769) limpios.
- Vista previa `pancis-hub-git-ux-prototipo-adrians-projects-12ee11f6.vercel.app/prototipo`: 200 en las
  rutas, 404 en una ruta que no existe, GLB 200. Producción `/prototipo` no lo sirve.
- `vercel curl` crea solo un secreto «Protection Bypass for Automation» en el proyecto; se revocó.

## Entregables

- Capturas lado a lado y revisión: https://claude.ai/artifact/9b5izquTXXUJJgaCq5Gzfe
- La lista de niveles del dueño no estaba en el historial; la tabla es una propuesta para corregir.

## Pendiente

- Prueba con tres personas (último punto de la lista de la guía).
- Controles secundarios por debajo de 48 px (pestañas 42, días 28, agua 38, Ajustes 32–40): decidir en
  ronda 2 si se agrandan, porque cambia su tamaño visible.

## 2027-01-01 · Paso 1 de las decisiones del mockup (antes y después)

Decisiones del dueño en el artifact «Pancis Hub antes y después» (JZY1GmsQNiv8jsWeNF9oSA). Paso 1, ajustes
directos, en `ux-prototipo`:

- Hoy: barra «Pregúntale algo a tu copiloto»; la flecha de Nutrición abre Mi plan; agua y peso vuelven a
  las dos tarjetas de la app (`m-home-pair`).
- Entrenar: figura fija transparente (`src/prototipo/img/cuerpo.png`, sacada del modelo 3D real sin
  fondo) y «Ver en 3D» monta el modelo; sin la lista repetida de la rutina. Rutinas navegables
  (`biblioteca.tsx`): rutina por dentro con días y ejercicios, «Usar esta rutina» con antes y después,
  biblioteca con búsqueda, filtro y favoritos, y la ficha del ejercicio (datos reales del catálogo local).
- Nutrición: resumen como antes, arriba; comidas debajo; agua al final. Al abrir una comida, la tabla de
  alimentos con kcal y anillos de P/C/G, como en la app. Explorar (`explorar.tsx`): búsqueda y recientes
  primero y cada herramienta abre su pantalla (biblioteca, ficha, comparar, escanear, comer fuera,
  recetas, despensa). Valores de alimentos por 100 g de USDA FoodData Central.
- Tú: Face ID con interruptor (ya funciona); los colores, en una hoja desde «Color de acento».
- Registro: el de la app (LoginStage, IconField, PasswordField, registerSchema), con la letra de la app;
  no crea cuentas.
- Check-in «· 2 min».
- Mi plan sin «+»: recomendación, queda a decisión del dueño.

Pendiente: paso 2 (opciones premium de Cambiar hoy, cardio, opciones del ejercicio, Explorar, copiloto con
chat y primer uso).
