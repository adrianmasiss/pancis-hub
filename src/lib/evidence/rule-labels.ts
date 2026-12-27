/**
 * Nombre legible de cada regla del registro (`ams.*` en `formula_versions`)
 * y qué plan la usa. Pendiente del paso 2, cerrado en el paso 8: Evidencia ya
 * no muestra claves técnicas como «ams.proteina_deficit_g_kg».
 *
 * Aquí no hay números: solo el nombre y el alcance. Los valores viven en
 * reglas.json. Una prueba exige que toda clave de reglas.json tenga nombre,
 * así que una regla nueva sin rotular rompe la suite.
 *
 * `plan` dice qué plan cambia si la regla cambia (aviso «Hay una
 * actualización del método», especificación §2): «dieta», «rutina» o ninguno
 * (suplementos, seguridad del chat, ajustes de un solo día…).
 *
 * `hidden`: parámetros internos que no se muestran en Evidencia: los pesos de
 * puntuación de ejercicios y los umbrales de las fichas, que usan las escalas
 * 1–10 del catálogo (BIO-002: nunca se muestran como evidencia).
 */
export type RulePlan = "dieta" | "rutina" | null;

export type RuleLabel = { label: string; plan: RulePlan; hidden?: true };

export const RULE_LABELS: Record<string, RuleLabel> = {
  proteina_g_kg: { label: "Proteína diaria (valor del método)", plan: "dieta" },
  proteina_max_g_kg: { label: "Tope de proteína", plan: "dieta" },
  grasa_pct: {
    label: "Grasa por defecto (parte de las calorías)",
    plan: "dieta",
  },
  grasa_rango_pct: { label: "Rango permitido de grasa", plan: "dieta" },
  fibra_g_por_1000kcal: { label: "Fibra según las calorías", plan: "dieta" },
  deficit_moderado_kcal: { label: "Déficit moderado", plan: "dieta" },
  deficit_agresivo_kcal: { label: "Déficit agresivo", plan: "dieta" },
  crecimiento_limpio_kcal: {
    label: "Superávit del crecimiento limpio",
    plan: "dieta",
  },
  ritmo_max_pct_peso_semana: {
    label: "Pérdida máxima por semana",
    plan: "dieta",
  },
  ritmo_plan_pct_peso_semana: {
    label: "Ritmo de pérdida planeado",
    plan: "dieta",
  },
  fase_grasa_pct: {
    label: "Fase según el % de grasa (hombres)",
    plan: "dieta",
  },
  agresivo: { label: "Condiciones del déficit agresivo", plan: "dieta" },
  factor_actividad: { label: "Factor de actividad", plan: "dieta" },
  pasos_minimos: { label: "Pasos mínimos al día", plan: null },
  dias_pesas_para_factor: {
    label: "Días de pesas que suben el factor de actividad",
    plan: "dieta",
  },
  redondeo_mantenimiento_kcal: {
    label: "Redondeo del mantenimiento",
    plan: "dieta",
  },
  diet_break_diciembre: { label: "Pausa de dieta en diciembre", plan: "dieta" },
  comidas_minimas: { label: "Comidas mínimas al día", plan: "dieta" },
  proteina_min_por_comida_g: {
    label: "Proteína mínima por comida",
    plan: "dieta",
  },
  agua_ml_kg: { label: "Agua de referencia por kg", plan: "dieta" },
  ajustes: {
    label: "Reglas del ajuste periódico de la dieta",
    plan: "dieta",
  },
  proteina_deficit_g_kg: {
    label: "Proteína en déficit moderado",
    plan: "dieta",
  },
  proteina_deficit_max_g_kg: {
    label: "Tope de proteína en déficit",
    plan: "dieta",
  },
  proteina_agresivo_g_kg: {
    label: "Proteína en déficit agresivo o con poca grasa",
    plan: "dieta",
  },
  pasos_minimos_60: { label: "Pasos mínimos en personas mayores", plan: null },
  series_por_ejercicio: { label: "Series por ejercicio", plan: "rutina" },
  series_semanales_referencia: {
    label: "Series semanales de referencia por músculo",
    plan: "rutina",
  },
  fase_grasa_pct_mujeres: {
    label: "Fase según el % de grasa (mujeres)",
    plan: "dieta",
  },
  comidas_recomendadas: { label: "Comidas recomendadas al día", plan: "dieta" },
  dias_pesas_rango: { label: "Días de pesas por semana", plan: "rutina" },
  dias_5_requiere_meses_experiencia: {
    label: "Experiencia para el máximo de días de pesas",
    plan: "rutina",
  },
  proteina_grasa_alta_pct: {
    label: "% de grasa desde el que la proteína se calcula sobre masa magra",
    plan: "dieta",
  },
  proteina_grasa_alta_g_kg_masa_magra: {
    label: "Proteína por kg de masa magra (mucha grasa)",
    plan: "dieta",
  },
  piso_kcal: { label: "Calorías mínimas", plan: "dieta" },
  disponibilidad_energetica_alerta_kcal_kg_mlg: {
    label: "Alerta de energía disponible baja",
    plan: "dieta",
  },
  bia_error_puntos_grasa: {
    label: "Margen de error de la bioimpedancia",
    plan: null,
  },
  bia_zona_limite_puntos: {
    label: "Zona prudente cerca de un umbral de grasa",
    plan: "dieta",
  },
  series_semanales_max_prudente: {
    label: "Máximo prudente de series semanales por músculo",
    plan: "rutina",
  },
  series_por_sesion_max: {
    label: "Máximo de series por músculo en una sesión",
    plan: "rutina",
  },
  proteina_min_por_comida_g_kg: {
    label: "Proteína mínima por comida (por kg)",
    plan: "dieta",
  },
  proteina_tope_g_kg_masa_magra: {
    label: "Tope de proteína por kg de masa magra",
    plan: "dieta",
  },
  pasos_moderado_min: { label: "Pasos para actividad moderada", plan: "dieta" },
  pasos_ligero_max: {
    label: "Pasos de una persona poco activa",
    plan: "dieta",
  },
  fibra_min_g_dia: { label: "Fibra mínima al día", plan: "dieta" },
  agua_extra_ml_por_hora_entreno: {
    label: "Agua extra por hora de entreno",
    plan: "dieta",
  },
  tolerancias_dieta: { label: "Tolerancias del plan de comida", plan: "dieta" },
  kcal_por_kg_peso: {
    label: "Calorías por kg de peso corporal",
    plan: "dieta",
  },
  ritmo_min_pct_peso_semana: {
    label: "Ritmo mínimo de pérdida por semana",
    plan: "dieta",
  },
  deficit_max_pct_mantenimiento: {
    label: "Déficit máximo frente al mantenimiento",
    plan: "dieta",
  },
  rango_kcal_por_fase_pct: {
    label: "Rango de calorías de cada fase",
    plan: "dieta",
  },
  salida_deficit_kcal_paso: {
    label: "Subida de calorías al salir del déficit",
    plan: "dieta",
  },
  salida_deficit_semanas_paso: {
    label: "Semanas entre subidas al salir del déficit",
    plan: "dieta",
  },
  recalibracion_semanas: {
    label: "Semanas de datos para recalibrar el mantenimiento",
    plan: "dieta",
  },
  promedio_movil_peso_dias: { label: "Días del promedio de peso", plan: null },
  carbohidratos_min_g_kg_alto_volumen: {
    label: "Carbohidratos mínimos con mucho entrenamiento",
    plan: "dieta",
  },
  gasto_extra_cuenta_pct: {
    label: "Parte del gasto extra que se come de vuelta",
    plan: null,
  },
  alcohol_kcal_g: { label: "Calorías por gramo de alcohol", plan: null },
  variedad_max_repeticiones_semana: {
    label: "Veces que se repite un alimento por semana",
    plan: "dieta",
  },
  edad_minima: { label: "Edad mínima para usar la app", plan: null },
  series_semanales_por_experiencia: {
    label: "Series semanales por músculo según experiencia",
    plan: "rutina",
  },
  series_extra_prioridad: {
    label: "Series extra para un músculo prioritario",
    plan: "rutina",
  },
  prioridades_max: {
    label: "Músculos prioritarios como máximo",
    plan: "rutina",
  },
  volumen_ajuste_sueno_estres_pct: {
    label: "Menos volumen con poco sueño o mucho estrés",
    plan: "rutina",
  },
  sueno_bajo_h: {
    label: "Horas de sueño que cuentan como pocas",
    plan: "rutina",
  },
  series_min_no_prioritario: {
    label: "Series mínimas de un músculo no prioritario",
    plan: "rutina",
  },
  series_min_deficit_grupos_grandes: {
    label: "Series mínimas de los grupos grandes en déficit",
    plan: "rutina",
  },
  subir_series_cada_semanas: {
    label: "Cada cuántas semanas se suben series",
    plan: "rutina",
  },
  subir_series_cantidad: {
    label: "Series que se suben cada vez",
    plan: "rutina",
  },
  minutos_por_serie: {
    label: "Minutos por serie (con descanso)",
    plan: "rutina",
  },
  sesion_tolerancia_pct: {
    label: "Margen sobre el tiempo de la sesión",
    plan: "rutina",
  },
  reps: { label: "Rango de repeticiones", plan: "rutina" },
  rir: { label: "Repeticiones en reserva (RIR)", plan: "rutina" },
  descanso_seg: { label: "Descanso entre series", plan: "rutina" },
  tempo_equivalente_seg: {
    label: "Velocidad por repetición que rinde igual",
    plan: "rutina",
  },
  tempo_aviso_seg: { label: "Repetición demasiado lenta", plan: "rutina" },
  progresion: { label: "Reglas de progresión y descarga", plan: "rutina" },
  variacion_semilla_pct: {
    label: "Variación entre personas parecidas",
    plan: "rutina",
  },
  bloque_semanas: {
    label: "Duración de un bloque de entrenamiento",
    plan: "rutina",
  },
  rotacion_ejercicios_por_sesion: {
    label: "Ejercicios que rotan entre bloques",
    plan: "rutina",
  },
  frecuencia_min_por_musculo: {
    label: "Veces por semana que se entrena cada músculo",
    plan: "rutina",
  },
  musculo_descuidado_pct: { label: "Aviso de músculo descuidado", plan: null },
  tarjetas_inicio_max: {
    label: "Tarjetas en el inicio como máximo",
    plan: null,
  },
  ajuste_dieta_cada_semanas: {
    label: "Cada cuántas semanas se ajusta la dieta",
    plan: null,
  },
  hambre_alta_semanas: {
    label: "Semanas con hambre alta antes de ajustar",
    plan: null,
  },
  pausa_dieta_tras_semanas_deficit: {
    label: "Pausa de dieta tras semanas de déficit",
    plan: null,
  },
  creatina_g_dia: { label: "Creatina al día", plan: null },
  creatina_g_kg: { label: "Creatina por kg", plan: null },
  cafeina_max_mg_kg: { label: "Cafeína máxima antes de entrenar", plan: null },
  cafeina_max_mg_dia: { label: "Cafeína máxima al día", plan: null },
  cafeina_corte_h_antes_dormir: {
    label: "Corte de cafeína antes de dormir",
    plan: null,
  },
  vitamina_d_ui_dia: { label: "Vitamina D al día", plan: null },
  vitamina_d_max_ui_dia: { label: "Máximo de vitamina D al día", plan: null },
  magnesio_suplemento_max_mg: {
    label: "Máximo de magnesio en suplemento",
    plan: null,
  },
  met: { label: "Gasto de cada actividad (MET)", plan: null },
  met_codigos: { label: "Códigos del Compendio de actividades", plan: null },
  met_aproximados: {
    label: "Actividades que el Compendio no tiene",
    plan: null,
  },
  cardio_registro: {
    label: "Gasto de cada actividad del registro de cardio",
    plan: null,
  },
  reloj_cuenta_pct: {
    label: "Parte del gasto del reloj que se cuenta",
    plan: null,
  },
  masa_magra_estimada_resta_puntos_grasa: {
    label: "Margen al estimar la masa magra",
    plan: "dieta",
  },
  volumen_fraccion_cuenta_min: {
    label: "Serie indirecta que cuenta para el volumen",
    plan: "rutina",
  },
  ejercicios_por_musculo_dia_max: {
    label: "Ejercicios por músculo en un día",
    plan: "rutina",
  },
  sesion_corta_min: { label: "Sesión corta", plan: "rutina" },
  grupos_grandes: { label: "Grupos musculares grandes", plan: "rutina" },
  seleccion_ejercicio: {
    label: "Pesos internos para ordenar ejercicios",
    plan: "rutina",
    hidden: true,
  },
  dificultad_avanzada_desde_experiencia: {
    label: "Experiencia para ejercicios avanzados",
    plan: "rutina",
  },
  tarjetas_ventana_semanas: {
    label: "Semanas que miran las tarjetas del inicio",
    plan: null,
  },
  crecimiento_ritmo_pct_por_nivel: {
    label: "Ritmo de ganancia según el nivel",
    plan: "dieta",
  },
  crecimiento_kcal_paso: {
    label: "Subida de calorías en el crecimiento",
    plan: null,
  },
  checkin_escala_alta: {
    label: "Respuesta alta en la revisión semanal",
    plan: null,
  },
  checkin_min_registros_semana: {
    label: "Días con datos para la revisión semanal",
    plan: null,
  },
  rir_toque_max: { label: "Botones de RIR en la sesión", plan: null },
  rir_sobre_objetivo_sugerir_subir: {
    label: "RIR de sobra que sugiere subir la carga",
    plan: null,
  },
  incrementos_carga: { label: "Escalones de carga por equipo", plan: null },
  regreso_sin_escalon: {
    label: "Regreso tras una pausa sin escalón de carga",
    plan: null,
  },
  pausa_dieta_semanas: { label: "Duración de la pausa de dieta", plan: null },
  pausa_dieta_semanas_max: {
    label: "Duración máxima de la pausa de dieta",
    plan: null,
  },
  pausa_dieta_grasa_inicial_pct: {
    label: "Grasa al empezar el déficit para proponer pausas periódicas",
    plan: null,
  },
  pausa_dieta_continuo_max_semanas: {
    label: "Semanas seguidas en déficit para proponer una pausa",
    plan: null,
  },
  ritmo_max_semanas_iniciales: {
    label: "Semanas iniciales con pérdida más rápida permitida",
    plan: "dieta",
  },
  proteina_renal_max_sin_indicacion_g_kg: {
    label: "Proteína máxima con enfermedad renal (sin indicación médica)",
    plan: "dieta",
  },
  proteina_renal_kdoqi_g_kg: {
    label: "Proteína con enfermedad renal según KDOQI",
    plan: "dieta",
  },
  sodio_max_mg_dia_hipertension: {
    label: "Sodio máximo con presión alta",
    plan: "dieta",
  },
  fruta_min_g_dia: { label: "Fruta mínima del día", plan: "dieta" },
  vegetales_comidas_min: {
    label: "Comidas con vegetales como mínimo",
    plan: "dieta",
  },
  plantilla_dieta: {
    label:
      "Cuándo usar las plantillas de muchas calorías o de entreno en la tarde",
    plan: "dieta",
  },
  pasos_60_desde_edad: {
    label: "Edad de la meta de pasos reducida",
    plan: "dieta",
  },
  frecuencia_max_por_musculo: {
    label: "Veces por semana como máximo por músculo",
    plan: "rutina",
  },
  frecuencia_rango_hasta_dias: {
    label: "Días de pesas hasta los que se pide el rango de frecuencia",
    plan: "rutina",
  },
  frecuencia_no_aplica_hasta_dias: {
    label: "Días de pesas en los que la frecuencia la da el split",
    plan: "rutina",
  },
  full_body_grupos_min_por_lado: {
    label: "Grupos de torso y de pierna para contar un día de cuerpo completo",
    plan: "rutina",
  },
  carga_articular: {
    label: "Carga articular que excluye o pide cuidado con molestias",
    plan: "rutina",
  },
  cardio_semana: { label: "Cardio de la semana (duraciones)", plan: "rutina" },
  dolor: { label: "Regla de dolor al entrenar", plan: null },
  reps_brazos: { label: "Repeticiones de brazos", plan: "rutina" },
  avisos_proactivos: {
    label: "Cuándo salen los avisos del inicio",
    plan: null,
  },
  agua_glucogeno_inicio_kg: {
    label: "Peso de agua y glucógeno al empezar un plan",
    plan: null,
  },
  tarjetas_dias_minimos: {
    label: "Días de datos para las tarjetas de tendencia",
    plan: null,
  },
  comida_pre_entreno_h: { label: "Comida antes de entrenar", plan: null },
  crecimiento_ajuste: {
    label: "Ajustes durante el crecimiento limpio",
    plan: null,
  },
  cambio_minimo_porcion: {
    label: "Cambio mínimo de una porción para proponerlo",
    plan: null,
  },
  edad_max_valida: { label: "Edad máxima aceptada en el registro", plan: null },
  sesion_minutos_opciones: {
    label: "Opciones de duración de la sesión",
    plan: null,
  },
  busqueda_tema_menciones_min: {
    label: "Menciones para sumar un tema en la búsqueda",
    plan: null,
  },
  ajuste_porciones: {
    label: "Ajuste automático de porciones al cambiar un alimento",
    plan: null,
  },
  cargas_bajan: { label: "Cuándo cuenta que bajaron las cargas", plan: null },
  cardio_meta_semanal: {
    label: "Sesiones de cardio por semana",
    plan: null,
  },
  viaje: { label: "Modo viaje (rutina y duración)", plan: null },
  valoracion_ejercicio: {
    label: "Umbrales internos de las fichas de ejercicio (escalas 1–10)",
    plan: null,
    hidden: true,
  },
};

/** Nombre de una clave del registro, con o sin el prefijo «ams.». */
export function ruleLabel(key: string): RuleLabel | null {
  return RULE_LABELS[key.replace(/^ams\./, "")] ?? null;
}
