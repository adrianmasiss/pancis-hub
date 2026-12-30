# Jerarquía de funciones (prototipo, rama ux-prototipo)

29 dic 2026 · Propuesta para las rondas 2, 3 y 4. Se prueba en `/prototipo` (solo vistas previas).

Tres funciones principales: **entrenar hoy y registrar series**, **comer según el plan y marcarlo**
y **ver si voy bien**. Todo lo demás se queda, en uno de dos niveles:

- **Principal**: se ve al abrir la app o la sección, con el único botón naranja relleno de la pantalla.
- **A un toque**: visible en la pantalla de su sección (botón, fila, pestaña) o en una hoja desde el
  encabezado. Se llega con un toque.
- **Guardado**: detrás de un menú (`+`, `⋯`, «Filtrar»), en Explorar o en Tú. Dos toques o más.

> La lista de niveles del mensaje anterior del dueño no estaba en el historial de la sesión; esta tabla
> la propone a partir de la auditoría (navegación B, primer uso C) y queda para su corrección.

| Función | Nivel | Dónde queda |
| --- | --- | --- |
| Empezar el entreno de hoy | Principal | Hoy (botón grande) y Entrenar › Hoy (naranja) |
| Registrar series (peso, reps, RIR) y completarlas | Principal | Sesión |
| Descanso entre series | Principal | Sesión, sale solo al completar |
| Terminar la sesión | Principal | Sesión › «Siguiente» → «Terminar» |
| Marcar la comida («✓ Ya comí») con deshacer | Principal | Hoy (siguiente comida) y Nutrición › Hoy (cada comida) |
| Ver las kcal y macros que quedan | Principal | Hoy (anillo) y Nutrición › Hoy |
| Peso con tendencia | Principal | Hoy (cifra y línea) y Progreso › Resumen |
| Registrar peso | Principal | Progreso (naranja); en Hoy, a un toque |
| Agua | A un toque | Hoy y Nutrición › Hoy, en una fila |
| Cambiar hoy (deporte extra, alcohol, sueño, viaje, comer fuera) | A un toque | Hoy › «Cambiar hoy» (hoja con antes y después) |
| Primeros pasos | A un toque | Hoy, solo en cuenta nueva; desaparece al completarse |
| ✦ Preguntar (copiloto) | A un toque | Encabezado de cada sección, hoja con 3–4 sugerencias |
| ¿Cómo funciona? | A un toque | Bajo el título de cada sección |
| Mi plan de nutrición | A un toque | Nutrición › Mi plan; «Ver mi plan» en Hoy; Tú › Mis planes |
| La semana de entreno | A un toque | Hoy y Entrenar › Hoy |
| Cardio de la semana | A un toque | Entrenar › Hoy |
| Rutinas (lista y activa) | A un toque | Entrenar › Rutinas |
| Historial de entreno | A un toque | Entrenar › Historial |
| Lista de ejercicios de la sesión | A un toque | Sesión › anillo |
| Pausar la sesión | A un toque | Sesión › tocar el tiempo |
| Corregir una serie | A un toque | Sesión › tocar el valor |
| Check-in semanal (por pasos) | A un toque | Progreso › Resumen |
| Escaneos y Fotos | A un toque | Progreso › pestañas |
| Agregar comida fuera del plan (buscar, escanear, foto, comer fuera) | A un toque | Nutrición › Hoy › `+` |
| Historial de comidas | A un toque | Nutrición › Historial |
| Tus datos, objetivo y planes | A un toque | Pestaña Tú |
| Sesión libre | A un toque | Entrenar › Hoy, enlace bajo «Empezar» |
| Crear rutina con IA, armar a mano, importar del coach, modo viaje | Guardado | Entrenar › Rutinas › `+` |
| Filtrar rutinas por origen | Guardado | Entrenar › Rutinas › «Filtrar» |
| Biblioteca de ejercicios | Guardado | Entrenar › Rutinas › Más |
| Cuánto sube la carga | Guardado | Entrenar › Rutinas › Más |
| Cambiar ejercicio solo hoy, ver técnica, preguntar, agregar o saltar | Guardado | Sesión › `⋯` Opciones del ejercicio |
| Descartar sesión | Guardado | Sesión › Volver › «Descartar sesión» |
| Chat del plan, PDF, versiones, crear o subir otro plan | Guardado | Nutrición › Mi plan › Tu plan |
| Cambiar una comida solo hoy | Guardado | Nutrición › Hoy › abrir la comida |
| Biblioteca de alimentos, comparar, escanear, comer fuera, recetas, despensa | Guardado | Nutrición › Explorar |
| Copiar un día | Guardado | Nutrición › Historial |
| Importar InBody, anotar medidas, foto de progreso | Guardado | Progreso › Escaneos o Fotos › `+` |
| «Cómo vas» (tarjetas del método) | Guardado | Progreso › Resumen, al final |
| Perfil del método, dónde y con qué, ajuste automático por entreno | Guardado | Tú |
| Academia, Evidencia científica, créditos del Método AMS | Guardado | Tú › Aprender |
| Tema, acento, unidades, notificaciones | Guardado | Tú › Ajustes |
| Correo, Face ID o huella, exportar datos, historial de cambios, cerrar sesión | Guardado | Tú › Cuenta |
| Racha | Guardado | Tú (cifras de arriba) |

## Reglas que el prototipo aplica

- Barra: Hoy · Entrenar · Nutrición · Progreso · Tú. El avatar del encabezado desaparece: Tú lo reemplaza.
- Un solo control de pestañas por sección (chips), máximo 4.
- El naranja relleno solo en la acción principal de cada pantalla.
- Botones principales abajo y de 48 px o más.
- Sin códigos internos a la vista (reglas, claims).
