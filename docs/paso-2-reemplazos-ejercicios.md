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

**Base local (20 de los 51):** la base local no tiene los otros 31 ni los
nombres de 814 ejercicios etiquetados. Esta tabla se regenera con producción
antes de aplicar la migración.

| Ejercicio quitado | Equipo antes | Familia | Nivel | Propuesta | Equipo de la propuesta |
|---|---|---|---|---|---|
| Front Lever | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Repeticiones de front lever | peso corporal |
| Parada de manos | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Straddle Maltese | peso corporal |
| Planche completa | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Frog planche | peso corporal |
| Stalder Press | peso corporal | `calistenia_avanzada` | 1 · mismo equipo o menos | Straddle Planche | peso corporal |
| Curl de muñeca sentado con agarre neutro | mancuernas | `curl_muneca` | 1 · mismo equipo o menos | Curl de muñeca neutro sentado a una mano | mancuernas |
| Esquiador con barra | barra | `elevacion_frontal` | 1 · mismo equipo o menos | Elevación frontal con barra | barra_olimpica, discos |
| Lagartija con patada hacia adentro | peso corporal | `flexion` | 1 · mismo equipo o menos | Lagartija con patada hacia afuera | peso corporal |
| Lagartija lateral | peso corporal | `flexion` | 1 · mismo equipo o menos | Lagartija de arquero | peso corporal |
| Marcha sentado contra pared | peso corporal | `isometrico_varios` | **elegir a mano** | — | — |
| Elevación de piernas boca abajo en pelota de estabilidad | balon | `patada_gluteo` | 1 · mismo equipo o menos | Patadas de nadador | peso corporal |
| Press martillo declinado a una mano con mancuerna | mancuernas | `press_declinado` | 1 · mismo equipo o menos | Press de pecho declinado a una mano con mancuerna | banco_declinado, mancuernas |
| Press inclinado con agarre supino en Smith | maquina | `press_inclinado` | 2 · peso corporal o mancuernas | Press inclinado con mancuernas y agarre neutro | banco_ajustable, mancuernas |
| Press martillo a una mano en banca inclinada con pelota | mancuernas | `press_inclinado` | 1 · mismo equipo o menos | Press inclinado a una mano con mancuerna | banco_ajustable, mancuernas |
| Press martillo a una mano en banco inclinado | mancuernas | `press_inclinado` | 1 · mismo equipo o menos | Press inclinado a una mano con mancuerna | banco_ajustable, mancuernas |
| Press de piso a una mano con barra | barra | `press_plano` | 1 · mismo equipo o menos | Press de banca con barra | banco_plano, barra_olimpica, discos |
| Press martillo a una mano con mancuerna sobre pelota de estabilidad | mancuernas | `press_plano` | 1 · mismo equipo o menos | Press con mancuerna a una mano acostado | banco_plano, mancuernas |
| Pullover con mancuerna circular | mancuernas | `pullover` | **elegir a mano** | — | — |
| Pullover con mancuerna en pelota de estabilidad | mancuernas | `pullover` | **elegir a mano** | — | — |
| Pullover con mancuerna sobre pelota de estabilidad | mancuernas | `pullover` | **elegir a mano** | — | — |
| Press de tríceps | peso corporal | `triceps_overhead` | 1 · mismo equipo o menos | Extensión de tríceps arrodillado (sin equipo) | peso corporal |
