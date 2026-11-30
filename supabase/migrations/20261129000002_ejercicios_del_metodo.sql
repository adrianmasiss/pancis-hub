-- Ejercicios que el Método DSF nombra y el catálogo no tenía (bayesian curl,
-- katana, sentadilla péndulo, pushdown cruzado y aperturas inversas con
-- poleas cruzadas), más tres máquinas comunes que sólo existían sin foto
-- ni ficha (elevación lateral en máquina y talones sentado y de pie).
--
-- Curados a mano con id fijo (como 101–115), para que valgan igual en local
-- y en producción. Llevan biomecánica escrita, así que la generación de
-- rutinas los ofrece aunque todavía no tengan foto. Las funciones DSF salen
-- de la sección 8 y del glosario del documento.
insert into public.exercise_catalog (
  id, name, primary_muscle, secondary_muscles, movement_pattern, equipment,
  difficulty, joints, resistance_profile, hardest_point, stability,
  range_of_motion, technical_demand, systemic_fatigue, progression_ease,
  is_unilateral, common_errors, technique_cues, setup_notes, execution_notes,
  summary, source, dsf_function, dsf_secondary, dsf_kind, dsf_profile
) values
(
  '00000000-0000-4000-8000-000000000116', 'Curl bayesiano en polea',
  'biceps', '{antebrazo}', 'flexion de codo', 'polea', 'intermedio',
  '{codo}', 'descendente',
  'Al inicio, con el brazo atrás y el bíceps estirado.',
  7, 9, 3, 2, 8, true,
  '{"Llevar el codo hacia adelante al subir","Acortar el recorrido abajo y perder el estiramiento","Balancear el torso"}',
  '{"Deja el brazo atrás del cuerpo todo el recorrido","Baja hasta estirar el brazo por completo","Sube sin mover el codo"}',
  'Polea baja a tu espalda, agarre en una mano. Da un paso adelante para que el cable tire del brazo hacia atrás.',
  'Con el brazo estirado detrás del cuerpo, flexiona el codo sin moverlo hacia adelante y baja lento hasta el estiramiento.',
  'Curl a una mano de espaldas a la polea baja, con el brazo detrás del cuerpo: carga el bíceps estirado, donde más crece.',
  'curado', 'biceps', '{}', 'aislado', 'estirado'
),
(
  '00000000-0000-4000-8000-000000000117', 'Extensión katana en polea',
  'triceps', '{}', 'extension de codo', 'polea', 'intermedio',
  '{codo,hombro}', 'descendente',
  'Al inicio, con el codo doblado detrás de la cabeza y la cabeza larga estirada.',
  6, 9, 4, 2, 7, true,
  '{"Abrir el codo hacia afuera","Mover el hombro en vez del codo","Cortar el recorrido al fondo"}',
  '{"Codo arriba y apuntando al frente","Baja hasta sentir el tríceps estirado","Extiende en diagonal, como sacando una katana"}',
  'Polea baja o media al lado contrario del brazo que trabaja; toma el agarre por detrás de la cabeza, cruzando el cuerpo.',
  'Con el brazo arriba, extiende el codo en diagonal hacia arriba y afuera, y vuelve lento hasta el estiramiento.',
  'Extensión de tríceps con el brazo por encima de la cabeza, cruzando como si sacaras una katana: trabaja la cabeza larga estirada.',
  'curado', 'triceps_larga', '{}', 'aislado', 'estirado'
),
(
  '00000000-0000-4000-8000-000000000118', 'Sentadilla péndulo',
  'cuadriceps', '{gluteos,aductores}', 'sentadilla', 'maquina', 'intermedio',
  '{cadera,rodilla,tobillo}', 'descendente',
  'Abajo, al invertir el movimiento con las rodillas muy flexionadas.',
  9, 9, 3, 6, 9, false,
  '{"Despegar los talones de la plataforma","Bajar poco por cargar demasiado","Rebotar abajo"}',
  '{"Pies al centro de la plataforma, al ancho de hombros","Baja hasta que la rodilla pase la punta del pie","Sube empujando con todo el pie"}',
  'Espalda contra el respaldo y hombros bajo las almohadillas; pies al centro de la plataforma.',
  'Baja en arco controlando hasta el fondo de tu rango y sube sin bloquear las rodillas arriba.',
  'Sentadilla en máquina de péndulo: recorrido en arco que carga el cuádriceps estirado con la espalda apoyada.',
  'curado', 'cuadriceps_compuesto', '{gluteo_extension}', 'compuesto', 'estirado'
),
(
  '00000000-0000-4000-8000-000000000119', 'Pushdown cruzado en polea',
  'triceps', '{}', 'extension de codo', 'polea', 'principiante',
  '{codo}', 'constante',
  'Al final, con el codo extendido.',
  8, 7, 2, 2, 8, true,
  '{"Despegar el codo del costado","Empujar con el hombro","Subir demasiado y perder tensión"}',
  '{"Codo pegado al costado","Extiende cruzando hacia abajo y afuera","Aprieta un segundo abajo"}',
  'Polea alta del lado contrario; toma el cable sin agarre o con un estribo, cruzando frente al cuerpo.',
  'Con el codo fijo, extiende el brazo hacia abajo y hacia afuera hasta estirarlo y vuelve controlando.',
  'Extensión de tríceps a una mano con la polea alta del lado contrario: el pushdown del método para la cabeza lateral.',
  'curado', 'triceps_lateral', '{}', 'aislado', 'acortado'
),
(
  '00000000-0000-4000-8000-000000000120', 'Aperturas inversas con poleas cruzadas',
  'hombros', '{trapecio,espalda}', 'abduccion horizontal de hombro', 'polea', 'intermedio',
  '{hombro}', 'constante',
  'A la mitad, cuando los brazos se abren a la altura de los hombros.',
  7, 8, 3, 2, 7, false,
  '{"Juntar los omóplatos y convertirlo en remo","Doblar los codos","Usar impulso"}',
  '{"Codos casi estirados","Abre los brazos hacia atrás a la altura de los hombros","No juntes los omóplatos"}',
  'Dos poleas altas a la altura de los hombros; toma el cable izquierdo con la mano derecha y el derecho con la izquierda.',
  'Abre los brazos hacia afuera y atrás con los codos casi estirados, y vuelve hasta cruzarlos frente al pecho.',
  'Reverse fly con poleas cruzadas, el del coach para el deltoide posterior: tensión pareja en todo el recorrido.',
  'curado', 'deltoide_posterior', '{trapecio}', 'aislado', 'medio'
),
(
  '00000000-0000-4000-8000-000000000121', 'Elevación lateral en máquina',
  'hombros', '{trapecio}', 'abduccion de hombro', 'maquina', 'principiante',
  '{hombro}', 'constante',
  'Arriba, con los brazos a la altura de los hombros.',
  9, 6, 2, 2, 9, false,
  '{"Encoger los hombros al subir","Subir por encima de los hombros","Soltar el peso de golpe"}',
  '{"Hombros abajo y lejos de las orejas","Empuja con los codos, no con las manos","Baja lento"}',
  'Ajusta el asiento para que el eje de la máquina quede a la altura del hombro; codos contra las almohadillas.',
  'Abre los brazos hacia los lados hasta la altura de los hombros y baja controlando.',
  'Elevación lateral guiada por la máquina: la variante estable que el método pide para progresar en deltoide medio.',
  'curado', 'deltoide_medio', '{}', 'aislado', 'medio'
),
(
  '00000000-0000-4000-8000-000000000122', 'Elevación de talones sentado en máquina',
  'gemelos', '{}', 'flexion plantar', 'maquina', 'principiante',
  '{tobillo}', 'descendente',
  'Abajo, con el talón bajo y la pantorrilla estirada.',
  9, 7, 2, 2, 9, false,
  '{"Rebotar abajo","Recorrido corto","Empujar con las rodillas"}',
  '{"Baja el talón todo lo que puedas","Pausa de un segundo abajo","Sube hasta la punta de los pies"}',
  'Sentado, almohadilla sobre los muslos justo arriba de las rodillas y la punta de los pies en el borde.',
  'Baja los talones hasta el estiramiento, pausa, y sube lo más alto posible.',
  'Pantorrilla sentado: con la rodilla doblada trabaja sobre todo el sóleo.',
  'curado', 'soleo', '{}', 'aislado', 'estirado'
),
(
  '00000000-0000-4000-8000-000000000123', 'Elevación de talones de pie en máquina',
  'gemelos', '{}', 'flexion plantar', 'maquina', 'principiante',
  '{tobillo}', 'descendente',
  'Abajo, con el talón bajo y la pantorrilla estirada.',
  8, 7, 2, 3, 9, false,
  '{"Doblar las rodillas para ayudarse","Rebotar abajo","Recorrido corto"}',
  '{"Rodillas estiradas","Pausa de un segundo abajo","Sube hasta la punta de los pies"}',
  'De pie, hombros bajo las almohadillas y la punta de los pies en el borde del escalón.',
  'Con las rodillas estiradas, baja los talones hasta el estiramiento, pausa y sube lo más alto posible.',
  'La «calves machine» del coach: con la rodilla estirada trabaja sobre todo el gemelo.',
  'curado', 'gemelo', '{soleo}', 'aislado', 'estirado'
)
on conflict (id) do nothing;
