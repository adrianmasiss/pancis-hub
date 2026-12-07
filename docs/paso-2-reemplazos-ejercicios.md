# Paso 2 · Reemplazos para los 51 ejercicios descartados

La migración `20261207000100_exercise_catalog_quitar_revisados.sql` aborta si
alguna rutina activa usa uno de los 51. Antes de aplicarla en producción:

1. Correr `scripts/sql/quitados-en-uso.sql` en el SQL Editor de Supabase
   (solo lectura). Lista los usos en rutinas, favoritos y cambios del día.
2. Si sale algo, reemplazar con la propuesta de abajo (o con otro ejercicio
   que el usuario tenga en su equipo) y volver a correr la consulta.
3. Con 0 filas, aplicar la migración.

En la base local no hay usos (0 filas).

Las propuestas son **automáticas**: el ejercicio activo y etiquetado de la
misma familia con mejor calidad (entre corchetes: calidad y equipo). No miran
el equipo de la persona, así que varias cambian de equipo (por ejemplo, los
press en el piso proponen una máquina); revisarlas antes de usarlas.

| Ejercicio quitado | Familia | Propuesta [calidad, equipo] |
|---|---|---|
| Aperturas con Barra EZ (Peso Corporal) | `aperturas` | Aperturas en el piso con barra [C, ["barra_olimpica", "discos"]] |
| Front Lever | `calistenia_avanzada` | — (sin candidato: quitar del plan o elegir a mano) |
| Parada de manos | `calistenia_avanzada` | — (sin candidato: quitar del plan o elegir a mano) |
| Planche completa | `calistenia_avanzada` | — (sin candidato: quitar del plan o elegir a mano) |
| Puentes de Londres | `calistenia_avanzada` | — (sin candidato: quitar del plan o elegir a mano) |
| Stalder Press | `calistenia_avanzada` | — (sin candidato: quitar del plan o elegir a mano) |
| Limpiaparabrisas isométrico | `core_dinamico` | — (sin candidato: quitar del plan o elegir a mano) |
| Estiramiento de bíceps sentado con compañero | `curl_biceps` | Curl de bíceps de pie con peso [B, []] |
| Curl de muñeca sentado con agarre neutro | `curl_muneca` | Curl de muñeca en Smith sentado [C, ["smith"]] |
| Dominadas Rocky (al pecho y tras nuca) | `dominada` | Dominadas [B, ["barra_dominadas"]] |
| Esquiador con barra | `elevacion_frontal` | Sentadilla a alcance vertical [C, []] |
| Elevaciones laterales parciales | `elevacion_lateral` | Elevaciones laterales [B, ["mancuernas"]] |
| Flexión de cadera con banda | `elevacion_piernas` | Elevación de cadera y pierna acostado [B, []] |
| Elevación con brazos rectos en banco inclinado | `elevacion_y` | Elevación en Y con banda [C, ["bandas_elasticas"]] |
| Elevación en plano escapular con mancuernas | `elevacion_y` | Elevación en Y con banda [C, ["bandas_elasticas"]] |
| Cruce de pierna acostado con compañero | `estiramiento` | — (sin candidato: quitar del plan o elegir a mano) |
| Lagartija con patada hacia adentro | `flexion` | Lagartija con manos abiertas [B, []] |
| Lagartija lateral | `flexion` | Lagartija con manos abiertas [B, []] |
| Levantamiento turco con kettlebell (en zancada) | `get_up` | — (sin candidato: quitar del plan o elegir a mano) |
| Marcha sentado contra pared | `isometrico_varios` | — (sin candidato: quitar del plan o elegir a mano) |
| Molinos acostado | `molino` | — (sin candidato: quitar del plan o elegir a mano) |
| Elevación de piernas boca abajo en pelota de estabilidad | `patada_gluteo` | Patadas de nadador [C, []] |
| Peso muerto de cargada | `peso_muerto` | Peso muerto con mancuernas [B, ["mancuernas"]] |
| Peso muerto lateral a una mano | `peso_muerto` | Peso muerto con mancuernas [B, ["mancuernas"]] |
| Peso muerto sumo con bandas | `peso_muerto_sumo` | Peso muerto sumo con barra [B, ["barra_olimpica", "discos"]] |
| Peso muerto sumo con bandas invertidas | `peso_muerto_sumo` | Peso muerto sumo con barra [B, ["barra_olimpica", "discos"]] |
| Peso muerto sumo con cadenas | `peso_muerto_sumo` | Peso muerto sumo con barra [B, ["barra_olimpica", "discos"]] |
| Press martillo declinado a una mano con mancuerna | `press_declinado` | Press declinado en Smith con agarre supino [C, ["banco_declinado", "smith"]] |
| Press inclinado con agarre supino en Smith | `press_inclinado` | Press inclinado a una mano en polea [B, ["polea_doble_crossover"]] |
| Press martillo a una mano en banca inclinada con pelota | `press_inclinado` | Press inclinado a una mano en polea [B, ["polea_doble_crossover"]] |
| Press martillo a una mano en banco inclinado | `press_inclinado` | Press inclinado a una mano en polea [B, ["polea_doble_crossover"]] |
| Press de banca con bandas invertidas | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press de piso a una mano con barra | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press desde soportes | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press en el piso a una mano | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press en el piso con barra | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press en el piso con cadenas | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press en el piso con mancuernas | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press martillo a una mano con mancuerna sobre pelota de estabilidad | `press_plano` | Press de pecho de pie en máquina [B, ["press_pecho_maquina"]] |
| Press lateral con kettlebell | `press_vertical` | Press sobre cabeza con giro en banda [B, ["bandas_elasticas"]] |
| Around the Worlds con mancuernas | `pullover` | Pullover con polea acostado con cuerda [C, ["polea_alta"]] |
| Elevación frontal y pullover con barra | `pullover` | Pullover con polea acostado con cuerda [C, ["polea_alta"]] |
| Pullover con mancuerna circular | `pullover` | Pullover con polea acostado con cuerda [C, ["polea_alta"]] |
| Pullover con mancuerna en pelota de estabilidad | `pullover` | Pullover con polea acostado con cuerda [C, ["polea_alta"]] |
| Pullover con mancuerna sobre pelota de estabilidad | `pullover` | Pullover con polea acostado con cuerda [C, ["polea_alta"]] |
| Pullover declinado con barra y agarre abierto | `pullover` | Pullover con polea acostado con cuerda [C, ["polea_alta"]] |
| Estiramiento de dorsal sobre la cabeza con compañero | `pullover_brazos_rectos` | Extensión de tríceps en polea con brazos rectos [C, ["polea_alta"]] |
| Media langosta | `superman` | — (sin candidato: quitar del plan o elegir a mano) |
| Press de tríceps | `triceps_overhead` | Extensión de tríceps arrodillado (sin equipo) [A, []] |
| Extensión de tríceps a una mano en polea | `triceps_pushdown` | Extensión de tríceps en polea [A, ["polea_alta"]] |
| Extensión de tríceps con cadenas | `triceps_pushdown` | Extensión de tríceps en polea [A, ["polea_alta"]] |
