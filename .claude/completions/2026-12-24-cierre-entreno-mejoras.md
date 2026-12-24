# 2026-12-24 · Cierre de la rama `entreno-mejoras`

El usuario la probó en el iPhone y pidió unirla a `main`. Son 15 commits,
desde `327e02a` hasta el que trae este documento. La unión es un
fast-forward, así que `main` queda en ese mismo commit.

## Qué trae la rama

Cada ronda tiene su propio documento con el detalle.

1. **Mejoras del entrenamiento** (`2026-12-17-entreno-mejoras.md`,
   `-ronda-2.md`):
   - sesión libre: se puede volver a un ejercicio, saltar a otro o corregir
     una serie hecha;
   - otro músculo, «Preguntar a la IA» y «Usar X hoy» fijo abajo;
   - RIR una sola vez por serie;
   - rutina a mano, con guía e imágenes.
2. **Ilustraciones propias de las 73 piezas de equipo**, en SVG
   (`2026-12-19-ilustraciones-equipo.md`).
3. **Ronda 4 del entreno en el teléfono**, probada a 390 px
   (`2026-12-19-entreno-ronda-4.md`):
   - pausa tocando el tiempo;
   - el anillo abre la lista de ejercicios;
   - las citas del copiloto se abren en una hoja.
4. **Evidencia: cada estudio respalda solo lo que estudió**
   (`2026-12-19-evidencia-citas-por-parte.md`):
   - auditoría en `claims.ts` y `claim-topics.ts`, con `yearOf` y
     `DESEMPATE`;
   - corte de cafeína según la dosis: 9 h con hasta ~110 mg y 13,5 h con
     más (Gardiner 2023);
   - la proteína en déficit queda como regla del coach;
   - 10 fuentes nuevas y luego Herrmann 2024, con lo que la biblioteca llega
     a 94 estudios;
   - reverse diet: «sin ensayos publicados»; Trexler 2014 respalda solo que
     la adaptación metabólica existe;
   - pasos con los códigos de caminar en la calle (17190 y 17200); la
     subida dice «6 a 10 % de pendiente»;
   - quedan 4 partes sin fuente verificada, marcadas como tales.

## Migraciones (las 8, en producción y registradas)

| Versión | Nombre | Respaldo previo |
|---|---|---|
| 20261218000100 | rutina_manual | prod-antes-entreno-mejoras-20261217-213301 |
| 20261219000100 | evidencia_citas_por_parte | el de su ronda |
| 20261220000100 | evidencia_cafeina_proteina | prod-antes-reglas-2026-12-20-20261220-015014 |
| 20261220011541 | registro_reglas_2026_12_20 | el mismo |
| 20261220000200 | evidencia_fuentes_nuevas | prod-antes-fuentes-nuevas-20261222-093026 |
| 20261222000100 | evidencia_trexler_reverse_diet | prod-antes-trexler-20261224-124118 |
| 20261224000100 | evidencia_compendio_2024 | prod-antes-compendio-20261224-132426 |
| 20261224124332 | registro_reglas_2026_12_24 | el mismo |

El 2026-12-24 se comprobó en producción, en solo lectura, que las 8 están en
`supabase_migrations.schema_migrations`.

## Pruebas antes de unir

- Unitarias: 1728 de 1728.
- Tipos (`tsc`) y lint: limpios.
- E2E completo: 58 pasan y 1 se salta (Dietly).
- **Arreglo en la prueba «tema, cierre de sesión y persistencia».** Fallaba
  a veces, también con la Mac sin carga: el campo llegaba vacío al enviar
  («Ingresa tu correo o tu usuario»). Tras cerrar sesión, la prueba escribía
  antes de que el formulario se hidratara, y la hidratación borraba lo
  escrito. Ahora espera la hidratación (`esperarHidratado`) y comprueba los
  valores antes de enviar. Con el arreglo pasó 3 veces seguidas el archivo
  entero (17 de 17) y luego la suite completa. No es un fallo de la app: una
  persona no escribe tan rápido.

## Pendiente

- **Rama aparte: el registro de cardio a `reglas.json`.**
  `src/features/cardio/lib/met.ts` tiene los MET del Compendio 2011 escritos
  en el código. Se esperan los valores que verifique el usuario; la tabla de
  códigos propuestos está en la conversación del 2026-12-24.
  - Según la memoria del Compendio 2011, sin verificar: el remo «suave»
    usaría el código 02070 en vez de 02071, y la cuerda tendría los códigos
    15551 y 15552 cruzados.
- **D-P9-09**, en `docs/DEFECTOS_CONOCIDOS.md`.
- **E2E inestables cuando la Mac está cargada.** Con un load average de 24
  falló otra prueba («cambiar de objetivo»).
