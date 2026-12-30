# Guía de leyes de UX para crear aplicaciones centradas en el usuario

29 dic 2026 · @Adrian

Una buena aplicación deja que la persona logre lo que vino a hacer rápido, sin pensar de más y sin equivocarse. Las 12 leyes que explica Soy Dalto en [este video](https://www.youtube.com/watch?v=ABggYX2jOsM) son reglas prácticas para conseguirlo, y no hace falta saber diseño para usarlas.

## Cómo usar esta guía

1. Lee la tabla resumen para conocer las 12 leyes.
2. Consulta el detalle de cada ley cuando diseñes una pantalla.
3. Sigue el paso a paso para armar tu aplicación.
4. Pasa la lista de revisión antes de publicar.

Dos términos aparecen en toda la guía:

- **UX (experiencia de usuario):** qué tan fácil y agradable es usar la aplicación.
- **UI (interfaz de usuario):** lo que se ve y se toca, como botones, textos, colores y formularios.

Los párrafos marcados como **Más allá del video** son precisiones añadidas en esta guía; Dalto no las menciona.

## Las 12 leyes de un vistazo

Cada ley se resume en una pregunta que puedes hacerle a cualquier pantalla. El minuto abre el video en esa explicación.

| Ley | Idea central | Pregunta para tu pantalla | Minuto |
| --- | --- | --- | --- |
| Prägnanz | La mente simplifica lo complejo | ¿Se entiende de una mirada? | [6:09](https://www.youtube.com/watch?v=ABggYX2jOsM&t=369s) |
| Hick | Más opciones, más tiempo para decidir | ¿Puedo mostrar menos opciones? | [8:49](https://www.youtube.com/watch?v=ABggYX2jOsM&t=529s) |
| Tesler | Hay una complejidad mínima que no se puede quitar | ¿Quité algo indispensable? | [14:26](https://www.youtube.com/watch?v=ABggYX2jOsM&t=866s) |
| Proximidad | Lo que está junto parece relacionado | ¿Está junto lo que va junto? | [16:29](https://www.youtube.com/watch?v=ABggYX2jOsM&t=989s) |
| Posición serial | Se recuerda mejor lo primero y lo último | ¿Qué puse en los extremos? | [19:39](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1179s) |
| Fitts | Lo grande y cercano se toca más fácil | ¿El botón principal es grande y está a mano? | [23:18](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1398s) |
| Parkinson | Una tarea ocupa todo el tiempo que se le dé | ¿Se puede terminar en menos tiempo? | [25:14](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1514s) |
| Von Restorff | Se recuerda lo que es distinto | ¿Destaca solo lo más importante? | [27:24](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1644s) |
| Pareto | Pocas causas producen casi todo el resultado | ¿Cuál es la función que más se usa? | [28:32](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1712s) |
| Zeigarnik | Lo inconcluso se queda en la mente | ¿Se ve cuánto falta para terminar? | [31:05](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1865s) |
| Miller | La memoria a corto plazo es limitada | ¿Pido demasiado de una sola vez? | [33:02](https://www.youtube.com/watch?v=ABggYX2jOsM&t=1982s) |
| Jakob | Se prefiere lo que ya se conoce | ¿Funciona como otras apps parecidas? | [35:28](https://www.youtube.com/watch?v=ABggYX2jOsM&t=2128s) |

## Simplificar lo que la persona ve y decide

Cuatro leyes ayudan a reducir el esfuerzo mental: Prägnanz, Hick, Tesler y Miller.

### Ley de Prägnanz: que se entienda de una mirada

Ante algo complejo, el cerebro busca la forma más simple de interpretarlo. Si la pantalla ya llega ordenada, le ahorras ese trabajo.

- **Aplícala así:** usa formas simples, pocos colores y un solo objetivo por pantalla.
- **Ejemplo del video:** dos versiones del mismo formulario. La recargada obliga a analizar; la limpia va al grano.
- **Error común:** agregar adornos, textos o bordes que no ayudan a completar la tarea.

### Ley de Hick: menos opciones, decisiones más rápidas

Elegir entre café y té es inmediato. Elegir entre quince cafés parecidos cansa y deja dudas.

- **Aplícala así:** muestra pocas opciones a la vez, agrupa el resto en categorías y recomienda una.
- **Ejemplo del video:** un menú con 3 combos funciona, y uno con 9 bien presentados también. Con unos 30, elegir se vuelve un desastre.
- **Error común:** creer que la ley exige dejar 3 o 4 elementos. Pide la menor cantidad que siga siendo útil.
- **Ten en cuenta:** quien ya conoce tu app decide más rápido que quien entra por primera vez. Diseña pensando en el nuevo.

### Ley de Tesler: simplifica hasta donde siga funcionando

Todo sistema tiene una complejidad mínima. Si quitas más, deja de servir.

- **Aplícala así:** revisa cada campo y pregunta qué deja de funcionar si lo eliminas. Si la respuesta es «nada», quítalo.
- **Ejemplo del video:** el buscador de vuelos pasó de un formulario larguísimo a cuatro datos: origen, destino, cuándo y cuántos. Sin uno de ellos, ya no puede buscar.
- **Error común:** esconder información necesaria para que la pantalla se vea más limpia.

**Más allá del video:** la complejidad que queda [se puede trasladar](https://lawsofux.com/es/) de la persona al sistema. Por ejemplo, la app puede detectar la ciudad o recordar los datos de la última compra.

### Ley de Miller: presenta la información por partes

La memoria de trabajo retiene alrededor de 7 elementos, más o menos 2. Si pides demasiado de golpe, la persona se abruma y se va.

- **Aplícala así:** divide los formularios largos en pasos cortos con un tema cada uno.
- **Ejemplo del video:** un formulario extenso se convierte en tres pantallas: datos básicos, datos adicionales y mensaje.
- **Error común:** partir en pasos un formulario de tres campos. Solo agrega clics.

**Más allá del video:** el 7 no es un límite para menús ni listas. [Laws of UX](https://lawsofux.com/millers-law/) advierte que no se use para justificar restricciones innecesarias; lo útil es agrupar.

## Organizar y destacar lo importante

Tres leyes definen qué se percibe junto, qué se recuerda y qué llama la atención.

### Ley de proximidad: junta lo que va junto

La mente agrupa los elementos cercanos y separa los distantes.

- **Aplícala así:** deja poco espacio entre un título y su contenido, y más espacio entre un bloque y el siguiente.
- **Ejemplo del video:** unos rectángulos iguales se ven como cinco grupos solo por la distancia entre ellos. El color y la forma también agrupan, pero la distancia es el recurso principal.
- **Error común:** usar el mismo espacio entre todo, de modo que no se sabe qué texto corresponde a qué campo.

### Efecto de posición serial: cuida el principio y el final

En una lista se recuerdan mejor los primeros y los últimos elementos; los del medio se olvidan.

- **Aplícala así:** pon lo más importante al inicio o al final de menús, listas y catálogos.
- **Ejemplo del video:** en una tienda de sillas, se recuerdan la primera (multicolor) y la última (blanca).
- **Error común:** dejar la acción clave perdida en medio del menú.

### Efecto Von Restorff: haz distinto solo lo que importa

Entre varios elementos parecidos, se recuerda el diferente.

- **Aplícala así:** da al botón principal un color, tamaño o forma que no uses en nada más, dentro de tu paleta.
- **Ejemplo:** en una tabla con tres planes, resalta solo el recomendado.
- **Error común:** destacar cinco cosas a la vez. Si todo resalta, nada resalta.

## Facilitar cada toque y cada clic

Dos leyes evitan errores al interactuar: Fitts y Jakob.

### Ley de Fitts: botones grandes y cercanos

Cuanto más lejos y más pequeño es un botón, más se tarda en alcanzarlo y más fácil es fallar.

- **Aplícala así:** coloca el botón principal justo después del último campo, con buen tamaño.
- **Ejemplo del video:** tras escribir nombre, correo y edad, un botón «Enviar» diminuto y alejado obliga a buscarlo. Uno grande debajo del último campo se presiona de inmediato.
- **Error común:** pegar «Eliminar» a «Guardar». La cercanía también facilita los errores.

**Más allá del video:** la norma de accesibilidad WCAG 2.2 pide que lo que se toca mida [al menos 24 × 24 píxeles CSS](https://www.w3.org/WAI/WCAG22/understanding/target-size-minimum.html), con algunas excepciones. Su nivel más exigente usa 44 × 44, una buena meta para los botones principales en celulares.

### Ley de Jakob: usa lo que la gente ya conoce

Las personas esperan que tu app funcione como las que ya usan. Cambiar una costumbre sin motivo las incomoda.

- **Aplícala así:** antes de diseñar, revisa tres apps populares de tu mismo tipo y anota lo que repiten.
- **Ejemplo del video:** las tiendas en línea ponen las fotos a la izquierda y la compra a la derecha. También dicen «carrito», así que llamarlo «bolsa» sin una razón confunde.
- **Error común:** usar rojo para confirmar un éxito o verde para avisar de un error.

**Más allá del video:** no comuniques un estado solo con color, porque hay personas que no distinguen el rojo del verde. Acompáñalo con un texto o un ícono.

## Priorizar y ayudar a terminar

Tres leyes orientan dónde poner tu esfuerzo y cómo lograr que la persona complete la tarea.

### Principio de Pareto: mejora primero lo que más pesa

Cerca del 80 % de los resultados viene del 20 % de las causas.

- **Aplícalo así:** identifica las dos o tres funciones que más se usan y púlelas antes de agregar otras.
- **Ejemplos del video:** la navegación, el formulario donde se concreta la venta, los retrasos que provocan abandonos y las barreras para personas con discapacidad.
- **Error común:** repartir el mismo esfuerzo entre todas las pantallas. El 80/20 es una aproximación, así que confirma con datos de uso cuál es tu 20 %.

### Ley de Parkinson: acorta el camino

Una tarea se alarga hasta ocupar todo el tiempo disponible. Si es corta y directa, es más probable que se complete.

- **Aplícala así:** elimina pasos, rellena datos que ya tienes y ofrece valores por defecto.
- **Ejemplo:** indicar «Te tomará 2 minutos» y que sea cierto.
- **Error común:** dejar una tarea abierta, sin un final claro.

**Más allá del video:** acortar la tarea no es presionar. Un contador que borra lo escrito perjudica a quien lee o escribe más despacio.

### Efecto Zeigarnik: muestra lo que falta

Lo que queda a medias se recuerda más que lo terminado, y eso motiva a completarlo.

- **Aplícalo así:** muestra una barra de progreso, un porcentaje o «Paso 2 de 3», y guarda el avance.
- **Ejemplos del video:** formularios parcialmente llenos, avisos de tareas pendientes, y juegos o desafíos por completar.
- **Error común:** inventar pendientes para que la persona vuelva. Es engañoso y cuesta su confianza.

## Paso a paso para crear tu aplicación

El orden importa: primero la tarea de la persona, después la pantalla y al final los detalles. Este recorrido es una propuesta de esta guía basada en las leyes del video, con una app de citas para una barbería como ejemplo.

1. **Define a la persona y su tarea.** Escríbelo en una frase: «Un cliente quiere reservar un corte desde el celular en menos de 2 minutos».
2. **Elige lo esencial (Pareto).** Anota todas las funciones que imaginas y marca las dos o tres que resuelven esa tarea. Aquí son reservar y ver o cancelar la cita.
3. **Observa apps parecidas (Jakob).** Anota dónde ponen el menú, cómo llaman a los botones y qué pasos siguen.
4. **Recorta los datos (Tesler, Parkinson).** Para reservar bastan servicio, fecha, hora, nombre y teléfono. El correo, la dirección y los comentarios no hacen falta.
5. **Divide en pasos (Miller, Zeigarnik).** Paso 1, la cita; paso 2, los datos; paso 3, confirmar. Muestra «Paso 1 de 3».
6. **Limita las opciones (Hick, posición serial).** Presenta pocos servicios, con el más pedido primero, y solo las horas libres.
7. **Dibuja la pantalla en papel (Prägnanz, proximidad).** Un objetivo por pantalla y los campos relacionados juntos.
8. **Destaca una sola acción (Von Restorff, Fitts).** Un botón grande, de color distinto y justo después del último campo.
9. **Pruébala con personas reales.** Pide a tres o cinco que hagan una reserva sin ayudarles. Anota dónde dudan, se equivocan o abandonan.
10. **Corrige lo que más estorba y repite.** Empieza por el problema que afectó a más personas.

### Ejemplo: una pantalla antes y después

![Diagram: La misma reserva pide menos en cada paso y muestra cuánto falta (Ejemplo inventado · pantalla de reserva antes y después)](images/chart-73b930e4cf2bf19b.png)

+ Antes · Después
+ Reservar una cita · Enviar
  + Nombre completo
  + Hora
  + Correo
  + Dirección
  + Servicio
  + Teléfono
  + Fecha
  + Comentarios
+ Paso 1 de 3 · Elige tu cita · Servicio · Fecha y hora
  + Corte de cabello
  + Viernes 15
  + 10:00
  + Continuar (highlighted)
+ 8 campos de una sola vez · Datos mezclados, sin grupos · No se sabe cuánto falta · Botón pequeño y sin destacar
+ 3 datos en este paso (Miller) · Fecha y hora juntas (proximidad) · Avance visible (Zeigarnik) · Botón grande y único (Fitts, Von Restorff)

La segunda versión no cambia el servicio: elimina correo, dirección y comentarios, reparte el resto en tres pasos y deja una sola acción evidente.

## Lista de revisión antes de publicar

Revisa cada pantalla con esta lista. Si no puedes marcar un punto, vuelve a la ley indicada.

- [ ] Alguien que no la conoce entiende para qué sirve en pocos segundos (Prägnanz)
- [ ] Solo aparecen las opciones necesarias en este momento (Hick)
- [ ] Cada dato que pido es indispensable, y no falta ninguno (Tesler)
- [ ] Los formularios largos están divididos en pasos (Miller)
- [ ] Lo relacionado está junto y lo distinto está separado (proximidad)
- [ ] Lo más importante está al inicio o al final de cada lista (posición serial)
- [ ] Hay una sola acción destacada (Von Restorff)
- [ ] Los botones se tocan sin fallar en un celular (Fitts)
- [ ] Los nombres, íconos y colores significan lo que la gente espera (Jakob)
- [ ] La tarea principal se completa sin pasos de sobra (Parkinson)
- [ ] La persona ve cuánto le falta y sabe cuándo terminó (Zeigarnik)
- [ ] La función más usada es también la mejor resuelta (Pareto)
- [ ] Tres personas o más completaron la tarea sin ayuda

## Fuentes

- [Las 12 leyes que todo desarrollador debería conocer | UX & UI](https://www.youtube.com/watch?v=ABggYX2jOsM), Soy Dalto, 12 de febrero de 2023. Fuente principal, consultada mediante su transcripción automática.
- [Laws of UX](https://lawsofux.com/es/): definiciones de las leyes y traslado de la complejidad.
- [Ley de Miller en Laws of UX](https://lawsofux.com/millers-law/): advertencia sobre el número 7.
- [WCAG 2.2, tamaño mínimo del objetivo](https://www.w3.org/WAI/WCAG22/understanding/target-size-minimum.html): medidas de los botones.
