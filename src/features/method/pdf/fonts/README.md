# Fuentes del PDF del plan

Instancias estáticas TTF de las fuentes de la marca (las mismas de
`src/app/fonts/`), porque react-pdf no lee fuentes variables ni woff2 de
forma fiable. Se generaron con fontTools (`varLib.instancer`) y se les dio a
cada una su nombre propio (si comparten nombre interno, el PDF reusa la
primera y se pierden los pesos).

| Archivo                                    | Origen                 | Peso            |
| ------------------------------------------ | ---------------------- | --------------- |
| Manrope-Regular / SemiBold / ExtraBold.ttf | Manrope-Variable.woff2 | 400 / 600 / 800 |
| Saira-SemiBold / Bold.ttf                  | Saira-Variable.woff2   | 600 / 700       |
| Karrik-Regular.ttf                         | Karrik-Regular.woff2   | 400             |

Licencia: las tres familias se distribuyen con la SIL Open Font License 1.1
(Manrope: Mikhail Sharanda; Saira: Omnibus-Type; Karrik: Velvetyne).

Solo traen el juego latino: no tienen «→», «≈» ni «✓».
