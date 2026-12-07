# Biblioteca de ejercicios: etiquetas v2 (Método AMS + evidencia)

**Alcance:** 1791 ejercicios revisados; quedan 1740 activos etiquetados (51 descartados en revisión manual) de `exercise_catalog`, todos etiquetados con el mismo criterio. No se modifica ninguna columna existente: todo va en columnas nuevas.

## Archivos

| Archivo | Para qué |
|---|---|
| `20261206_exercise_catalog_tags_v2.sql` | Migración. Hace `ADD COLUMN IF NOT EXISTS`, carga una tabla temporal y actualiza por `id`. Además crea índices GIN sobre `equipment_required` y `muscles_v2`. |
| `20261207_exercise_catalog_quitar_revisados.sql` | Borrado suave (`deleted_at`) de los 51 ejercicios descartados en la revisión manual. |
| `ejercicios_quitados.csv` | Lista de esos 51. |
| `catalogo_musculos.csv` | 31 músculos finos con su grupo de volumen. |
| `catalogo_equipo.csv` | 73 ids de equipo, alineados con la sección 3.4 de la especificación (inventario). |
| `catalogo_familias.csv` | 124 familias de movimiento con sus valores por defecto y referencias. |
| `exercise_tag_references.csv` | 70 referencias citadas en `tag_sources`. |

## Cómo se etiquetó

1. **Familia de movimiento.** Cada ejercicio se asigna a una familia (por ejemplo `curl_estirado`, `hip_thrust` o `remo_apoyado`) mediante reglas sobre el nombre en inglés, más unos 200 ajustes manuales por nombre exacto.
2. **Músculos por defecto.** Cada familia trae sus músculos con conteo fraccional:
   - **1** = serie directa (cuenta como serie completa).
   - **0.5** = indirecta (cuenta media serie; Pelland 2026).
   - **0.25** = participación menor. Es informativa y **no se suma al volumen**.
3. **Modificadores por variante.** Ajustan músculos, perfil y dificultad según la variante:
   - Postura ancha o sumo → aductores.
   - Agarre supino → bíceps.
   - Remo con agarre ancho → espalda alta.
   - Bandas o cadenas → perfil acortado.
   - Press desde el suelo o desde pines → perfil acortado.
   - Máquina → +2 de estabilidad y −2 de técnica.
   - Superficie inestable → −3 de estabilidad.
   - Tras nuca → carga de hombro 3.
4. **Equipo requerido.** Se infiere del nombre y del equipo original. Un array vacío (`[]`, 393 ejercicios) significa peso corporal.
5. **Rol para la IA (`ai_role`).** Define cómo puede usar la IA cada ejercicio:

   | Rol | Ejercicios | Uso |
   |---|---|---|
   | `principal` | 1176 | Para cubrir los slots de volumen. |
   | `alternativa` | 127 | Sustituto válido: inestable, combinado o con resistencia variable. |
   | `complementario` | 71 | Core, manguito rotador, agarre, etc. |
   | `movilidad` | 181 | Movilidad y estiramientos. |
   | `cardio_acondicionamiento` | 73 | Cardio y acondicionamiento. |
   | `potencia_habilidad` | 163 | No se usa para hipertrofia por defecto. |

6. **Confianza.** Nivel de respaldo de cada etiqueta:
   - **A** (161): hay estudio directo del ejercicio. Por ejemplo, extensión sobre la cabeza para el tríceps (Maeo 2023), curl femoral sentado (Maeo 2021), extensión de cuádriceps para el recto femoral (Maeo 2025) y gemelo de pie vs. sentado (Kinoshita 2023).
   - **B** (594): EMG o biomecánica consistentes.
   - **C** (1036): por analogía con la familia, o marcado para revisión.
7. **Auditoría.** Se revisaron a mano dos muestras aleatorias de 60 filas. Los errores encontrados se corrigieron como reglas, de modo que el arreglo aplica a todos los ejercicios similares y no solo al de la muestra. Ejemplos:
   - Front lever, plancha, L-sit y bandera tenían músculos genéricos.
   - El curl-up de McGill contaba flexores de cadera.
   - El press con pines quedaba como press cerrado.
   - El curl prono inclinado tenía el perfil equivocado.

## Qué es evidencia y qué no

- **Con respaldo científico** (`tag_confidence` y `tag_sources`): los músculos que trabaja cada ejercicio, el conteo fraccional (Pelland 2026) y la preferencia por cargar el músculo estirado. Este último respaldo es más sólido en tren inferior y tríceps.
- **Parámetros del producto, sin fuente científica:** `stability_v2`, `technical_demand_v2` y `systemic_fatigue_v2` (escala 1–10), y `joint_load_v2` (0–3). Ninguna fuente usa estas escalas; son juicios para ordenar candidatos. Sirven solo dentro del código y nunca se muestran al usuario como dato científico. Lo mismo aplica a las columnas antiguas del catálogo `stability`, `range_of_motion`, `technical_demand`, `systemic_fatigue` y `progression_ease` (claims BIO-002 y BIO-009): conviene dejar de usarlas y quedarse con las `_v2`.

## Cómo debe usarlo la app

- **Filtrar por inventario:** `equipment_required <@ '<inventario del usuario>'::jsonb`. Si el inventario incluye `polea_*` o `maquina_especifica`, deben estar en el array del usuario.
- **Contar volumen semanal por grupo:** sumar `muscle_groups_v2` con valor ≥ 0.5 (1 o 0.5). Ignorar 0.25.
- **Elegir para un slot:** priorizar `principal` con `tag_confidence` A o B y el perfil de resistencia buscado (por ejemplo, uno `estirado` por músculo y semana cuando sea posible). Evitar `joint_load_v2` = 3 en articulaciones que el usuario reportó con molestias.
- **Mientras `needs_review = true`:** no usar el ejercicio como primera opción hasta que alguien lo confirme.

## Pendientes de datos de origen (no son de etiquetas)

- Algunos `name_en` tienen problemas de codificación, por ejemplo `Sled 45в° Calf Press`. Conviene limpiarlos en origen.
- En varios nombres en español, "reverse" (agarre prono) se tradujo como "supino". Esas filas quedaron marcadas con `needs_review` y una nota en `tag_notes`.
