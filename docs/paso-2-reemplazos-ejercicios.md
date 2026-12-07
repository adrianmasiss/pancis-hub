# Paso 2 · Reemplazos para los 51 ejercicios descartados

La migración `20261207000100_exercise_catalog_quitar_revisados.sql` aborta si
alguna rutina activa usa uno de los 51. Antes de aplicarla en producción:

1. Correr `scripts/sql/quitados-en-uso.sql` (solo lectura). Lista los usos en
   rutinas, favoritos y cambios del día.
2. Si sale algo, reemplazar con la propuesta de abajo, con el sí del usuario.
3. Con 0 filas en rutinas, aplicar la migración.

## Cómo se elige el reemplazo (decisión del 2026-12-07)

`scripts/sql/reemplazos-quitados.sql` (solo lectura) lo calcula así:

1. **Mismo ejercicio o familia, con el mismo equipo o menos.** Dentro de eso,
   primero los que usan el mismo implemento principal (mancuernas por
   mancuernas, barra por barra) y el nombre más parecido. Los bancos cuentan
   como mobiliario básico: press en el piso con mancuernas → press plano con
   mancuernas, no una máquina.
2. Si no hay, **misma familia con peso corporal o mancuernas**.
3. Si tampoco hay, **elegir a mano**.

Solo se proponen ejercicios activos y etiquetados (v2). Las propuestas
siguen siendo automáticas: en calistenia avanzada, por ejemplo, «mismo equipo»
no garantiza la misma dificultad. Hay que revisarlas antes de usarlas.

## Propuestas

Tabla generada con
`psql -A -F '|' -t < scripts/sql/reemplazos-quitados.sql | python3 scripts/sql/reemplazos-a-md.py`.

**Producción, 2026-12-07 (los 51).** Calculada con las etiquetas v2 en una
tabla temporal de la sesión y `ROLLBACK`, sin tocar el catálogo. «Equipo antes»
vacío = el ejercicio no tenía equipo cargado, y se trata como peso corporal.

Revisar a mano, aunque tengan propuesta: «Parada de manos» → «Straddle
Maltese» y «Puentes de Londres» → «Repeticiones de front lever» (misma
familia, otra dificultad); «Press en el piso a una mano» → «Press al cuello»
(otro ejercicio).

**En uso en producción (2026-12-07):** solo «Extensión de tríceps a una mano
en polea», en la rutina inactiva «Rutina de Fuerza y Musculación PPLPP» (día
«Pecho, Hombros y Tríceps», posición 7). Propuesta: «Extensión de tríceps en
polea» (`00000000-0000-4000-8000-000000000111`, mismo equipo). Sin sesiones ni
series registradas con el ejercicio quitado.

| Ejercicio quitado | Equipo antes | Familia | Nivel | Propuesta | Equipo de la propuesta |
|---|---|---|---|---|---|
| Aperturas con Barra EZ (Peso Corporal) | barra | `aperturas` | 1 · mismo equipo o menos | Aperturas en el piso con barra | barra_olimpica, discos |
| Front Lever | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Repeticiones de front lever | peso corporal |
| Parada de manos | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Straddle Maltese | peso corporal |
| Planche completa | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Frog planche | peso corporal |
| Puentes de Londres | — | `calistenia_avanzada` | 1 · mismo equipo o menos | Repeticiones de front lever | peso corporal |
| Stalder Press | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Straddle Planche | peso corporal |
| Limpiaparabrisas isométrico | peso corporal | `core_dinamico` | 1 · mismo equipo o menos | Bicho muerto | peso corporal |
| Estiramiento de bíceps sentado con compañero | peso corporal | `curl_biceps` | 1 · mismo equipo o menos | Curl de bíceps de pie con peso | peso corporal |
| Curl de muñeca sentado con agarre neutro | mancuernas | `curl_muneca` | 1 · mismo equipo o menos | Curl de muñeca neutro sentado a una mano | mancuernas |
| Dominadas Rocky (al pecho y tras nuca) | — | `dominada` | **elegir a mano** | — | — |
| Esquiador con barra | barra | `elevacion_frontal` | 1 · mismo equipo o menos | Elevación frontal con barra | barra_olimpica, discos |
| Elevaciones laterales parciales | mancuernas | `elevacion_lateral` | 1 · mismo equipo o menos | Elevaciones laterales | mancuernas |
| Flexión de cadera con banda | banda | `elevacion_piernas` | 1 · mismo equipo o menos | V-Up con banda | bandas_elasticas |
| Elevación con brazos rectos en banco inclinado | barra | `elevacion_y` | 2 · peso corporal o mancuernas | Elevación en T inclinado con mancuernas | banco_ajustable, mancuernas |
| Elevación en plano escapular con mancuernas | mancuernas | `elevacion_y` | 1 · mismo equipo o menos | Elevación en T inclinado con mancuernas | banco_ajustable, mancuernas |
| Cruce de pierna acostado con compañero | peso corporal | `estiramiento` | 1 · mismo equipo o menos | Estiramiento de ingle acostado con compañero | peso corporal |
| Lagartija con patada hacia adentro | peso corporal | `flexion` | 1 · mismo equipo o menos | Lagartija con patada hacia afuera | peso corporal |
| Lagartija lateral | peso corporal | `flexion` | 1 · mismo equipo o menos | Lagartija a plancha lateral | peso corporal |
| Levantamiento turco con kettlebell (en zancada) | kettlebell | `get_up` | 1 · mismo equipo o menos | Levantamiento turco con kettlebell (en sentadilla) | kettlebell |
| Marcha sentado contra pared | peso corporal | `isometrico_varios` | **elegir a mano** | — | — |
| Molinos acostado | — | `molino` | **elegir a mano** | — | — |
| Elevación de piernas boca abajo en pelota de estabilidad | balon | `patada_gluteo` | 1 · mismo equipo o menos | Elevación de pierna atrás de pie | peso corporal |
| Peso muerto de cargada | barra | `peso_muerto` | 1 · mismo equipo o menos | Peso muerto de arrancada | barra_olimpica, discos |
| Peso muerto lateral a una mano | barra | `peso_muerto` | 1 · mismo equipo o menos | Peso muerto lateral a una mano con barra | barra_olimpica, discos |
| Peso muerto sumo con bandas | barra | `peso_muerto_sumo` | 1 · mismo equipo o menos | Peso muerto sumo con barra | barra_olimpica, discos |
| Peso muerto sumo con bandas invertidas | barra | `peso_muerto_sumo` | 1 · mismo equipo o menos | Peso muerto sumo con barra | barra_olimpica, discos |
| Peso muerto sumo con cadenas | barra | `peso_muerto_sumo` | 1 · mismo equipo o menos | Peso muerto sumo con barra | barra_olimpica, discos |
| Press martillo declinado a una mano con mancuerna | mancuernas | `press_declinado` | 1 · mismo equipo o menos | Press de pecho declinado a una mano con mancuerna | banco_declinado, mancuernas |
| Press inclinado con agarre supino en Smith | maquina | `press_inclinado` | 1 · mismo equipo o menos | Press inclinado en Smith | press_pecho_maquina, smith |
| Press martillo a una mano en banca inclinada con pelota | mancuernas | `press_inclinado` | 1 · mismo equipo o menos | Press inclinado a una mano con mancuerna | banco_ajustable, mancuernas |
| Press martillo a una mano en banco inclinado | mancuernas | `press_inclinado` | 1 · mismo equipo o menos | Press inclinado a una mano con mancuerna | banco_ajustable, mancuernas |
| Press de banca con bandas invertidas | barra | `press_plano` | 1 · mismo equipo o menos | Press de banca con barra agarre abierto invertido | banco_plano, barra_olimpica, discos |
| Press de piso a una mano con barra | barra | `press_plano` | 1 · mismo equipo o menos | Press de banca con barra | banco_plano, barra_olimpica, discos |
| Press desde soportes | barra | `press_plano` | 1 · mismo equipo o menos | Press de banca | banco_plano, barra_olimpica, discos |
| Press en el piso a una mano | barra | `press_plano` | 1 · mismo equipo o menos | Press al cuello | banco_plano, barra_olimpica, discos |
| Press en el piso con barra | barra | `press_plano` | 1 · mismo equipo o menos | Press de banca con barra | banco_plano, barra_olimpica, discos |
| Press en el piso con cadenas | barra | `press_plano` | 1 · mismo equipo o menos | Press de banca con pines | banco_plano, barra_olimpica, discos |
| Press en el piso con mancuernas | mancuernas | `press_plano` | 1 · mismo equipo o menos | Press de banca con mancuernas | banco_plano, mancuernas |
| Press martillo a una mano con mancuerna sobre pelota de estabilidad | mancuernas | `press_plano` | 1 · mismo equipo o menos | Press de banca a una mano con mancuerna | banco_plano, mancuernas |
| Press lateral con kettlebell | kettlebell | `press_vertical` | 1 · mismo equipo o menos | Bent press con kettlebell | kettlebell |
| Around the Worlds con mancuernas | mancuernas | `pullover` | 1 · mismo equipo o menos | Pullover con mancuerna | banco_plano, mancuernas |
| Elevación frontal y pullover con barra | barra | `pullover` | 1 · mismo equipo o menos | Pullover con barra | banco_plano, barra_olimpica, discos |
| Pullover con mancuerna circular | mancuernas | `pullover` | 1 · mismo equipo o menos | Pullover con mancuerna | banco_plano, mancuernas |
| Pullover con mancuerna en pelota de estabilidad | mancuernas | `pullover` | 1 · mismo equipo o menos | Pullover con mancuerna | banco_plano, mancuernas |
| Pullover con mancuerna sobre pelota de estabilidad | mancuernas | `pullover` | 1 · mismo equipo o menos | Pullover con mancuerna | banco_plano, mancuernas |
| Pullover declinado con barra y agarre abierto | barra | `pullover` | 1 · mismo equipo o menos | Pullover declinado con barra | banco_plano, barra_olimpica, discos |
| Estiramiento de dorsal sobre la cabeza con compañero | — | `pullover_brazos_rectos` | **elegir a mano** | — | — |
| Media langosta | — | `superman` | 1 · mismo equipo o menos | Extensión lumbar en el piso | peso corporal |
| Press de tríceps | peso corporal | `triceps_overhead` | 1 · mismo equipo o menos | Extensión de tríceps arrodillado (sin equipo) | peso corporal |
| Extensión de tríceps a una mano en polea | polea | `triceps_pushdown` | 1 · mismo equipo o menos | Extensión de tríceps en polea | polea_alta |
| Extensión de tríceps con cadenas | — | `triceps_pushdown` | **elegir a mano** | — | — |
