-- GENERADO por scripts/sembrar-reglas.mts desde src/features/method/reglas.json
-- (versión 2026.12.27). No editar a mano: cambiar reglas.json y volver a generar.
--
-- Siembra el registro de reglas (especificación §2) en formula_versions con
-- clave «ams.<valor>», kb_version, fuente y grado. Por cada clave:
-- si la fila activa ya tiene el mismo valor y la misma kb_version, no hace
-- nada; si no, desactiva la activa (no la borra) y crea la versión siguiente.
-- Las filas v1 que el registro reemplaza (REPLACED_V1) se desactivan y sus
-- fuentes científicas pasan a la fila nueva.

ALTER TABLE public.formula_versions ADD COLUMN IF NOT EXISTS kb_version text;
COMMENT ON COLUMN public.formula_versions.kb_version IS
  'Versión de reglas.json (base de conocimiento) que sembró la fila. Null en las filas anteriores al registro.';

DO $do$
DECLARE
  r record;
  activa public.formula_versions%ROWTYPE;
  nueva uuid;
  vieja text;
  habia boolean;
BEGIN
  FOR r IN
    SELECT * FROM jsonb_to_recordset($registro$[
 {
  "key": "ams.agresivo",
  "value": {
   "requiere_contar_macros": true,
   "sueno_min_h": 7,
   "estres_que_bloquea": "alto",
   "semanas": 8
  },
  "unit": "condiciones",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §3; Especificación §9.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.agua_extra_ml_por_hora_entreno",
  "value": [
   500,
   1000
  ],
  "unit": "ml por hora de entreno",
  "claim_ref": "NUT-007",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.3.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.agua_glucogeno_inicio_kg",
  "value": [
   0.5,
   1.5
  ],
  "unit": "kg",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Base §5 (al subir carbohidratos el peso sube por agua y glucógeno); el rango es de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.agua_ml_kg",
  "value": 35,
  "unit": "ml/kg/día",
  "claim_ref": "NUT-007",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.3.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": [
   "water_ml_per_kg"
  ]
 },
 {
  "key": "ams.ajuste_dieta_cada_semanas",
  "value": 2,
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §7.4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.ajuste_porciones",
  "value": {
   "iteraciones": 6,
   "kcal_min_para_rol": 5,
   "rol_proteina_pct": 0.3,
   "rol_grasa_pct": 0.6,
   "proteina_de_otros_max_g": 40,
   "grasa_margen_pct": 0.22,
   "escala": {
    "proteina": [
     0.4,
     2
    ],
    "grasa": [
     0.2,
     5
    ],
    "carbo": [
     0.3,
     3
    ]
   }
  },
  "unit": "iteraciones; kcal; fracción; g",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Parámetros del ajuste automático de porciones al cambiar un alimento (especificación §8: se propone con el antes y el después); no son reglas del método.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.ajustes",
  "value": {
   "ritmo_min_pct_semana": 0.25,
   "kcal_paso": 150,
   "pasos_extra": 2500,
   "adherencia_min": 0.85,
   "crecimiento_ritmo_pct": [
    0.1,
    0.5
   ],
   "crecimiento_tope_grasa": 15,
   "sueno_alarma_h": 7,
   "perdida_alarma_kg": 1
  },
  "unit": "varios",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §9; Especificación §7.4 (ritmo mínimo del déficit en % del peso: «menos de ~0,25 % del peso por semana», §7.4).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.alcohol_kcal_g",
  "value": 7,
  "unit": "kcal/g",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.6.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.avisos_proactivos",
  "value": {
   "diet_break_dias_antes": 3,
   "plan_nuevo_dias": 2,
   "sueno_dias_ventana": 4,
   "sueno_dias_bajo": 3,
   "pasos_dias_bajo": 3,
   "acostarse_antes_min": 30,
   "caminata_cena_min": [
    20,
    30
   ],
   "caminata_cena_pasos": [
    2500,
    3500
   ]
  },
  "unit": "días; minutos; pasos",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Guía §14.5; Especificación §7.2 («intenta acostarte 30 min antes»).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.bia_error_puntos_grasa",
  "value": [
   3,
   4
  ],
  "unit": "puntos de % de grasa",
  "claim_ref": "BIA-001",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.1 y §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "bia_individual_error"
  ]
 },
 {
  "key": "ams.bia_zona_limite_puntos",
  "value": 3,
  "unit": "puntos de % de grasa",
  "claim_ref": "BIA-001",
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.1.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.bloque_semanas",
  "value": [
   8,
   12
  ],
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §6.2 y §7.5.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.busqueda_tema_menciones_min",
  "value": 3,
  "unit": "menciones",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §2 (búsqueda en la base: un tema extra necesita varias menciones).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cafeina_corte_h_antes_dormir",
  "value": {
   "cafe_h": 9,
   "cafe_max_mg": 110,
   "dosis_alta_h": 13.5
  },
  "unit": "horas antes de dormir, según la dosis (mg)",
  "claim_ref": null,
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Gardiner 2023, Sleep Med Rev 69:101764 (PMID 36870101): un café de 107 mg, al menos 8,8 h antes de dormir; un pre-entreno de 217,5 mg, al menos 13,2 h. Hasta ~110 mg (un café): 9 h; más de 110 mg: 13,5 h, para no quedar por debajo de las 13,2 h. Umbral y redondeo: decisión del dueño (2026-12-20).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cafeina_max_mg_dia",
  "value": 400,
  "unit": "mg/día",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cafeina_max_mg_kg",
  "value": 6,
  "unit": "mg/kg antes de entrenar",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cambio_minimo_porcion",
  "value": {
   "g": 10,
   "pct": 0.1
  },
  "unit": "gramos; fracción",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §8 (cambios con el antes y el después: no se proponen cambios mínimos).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.carbohidratos_min_g_kg_alto_volumen",
  "value": 2,
  "unit": "g/kg de peso",
  "claim_ref": null,
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.3; Base científica §3.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cardio_meta_semanal",
  "value": {
   "min": 2,
   "max": 3
  },
  "unit": "sesiones de cardio por semana",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §10 («cardio 2–3 veces» por semana) y RUT-CARDIO-01 (1 sesión de intervalos y 1 de zona 2). Antes estaba escrito en el código (D-CARDIO-01).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cardio_registro",
  "value": {
   "caminar": {
    "suave": {
     "codigo": "17190",
     "met": 3.8,
     "descripcion": "Walking, 2.8 to 3.4 mph, level, moderate pace, firm surface",
     "detalle": "4,5–5,5 km/h, plano",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "17200",
     "met": 4.8,
     "descripcion": "Walking, 3.5 to 3.9 mph, level, brisk, firm surface, walking for exercise",
     "detalle": "5,6–6,3 km/h, plano",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "17220",
     "met": 5.5,
     "descripcion": "Walking, 4.0 to 4.4 mph (6.4 to 7.1 km/h), level, firm surface, very brisk pace",
     "detalle": "6,4–7,1 km/h, plano",
     "verificado": "2026-12-24"
    }
   },
   "caminadora_inclinada": {
    "suave": {
     "codigo": "17034",
     "met": 5.3,
     "descripcion": "Climbing hills, no load, 1 to 5% grade, moderate-to-brisk pace",
     "detalle": "1–5 % de pendiente",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "17035",
     "met": 7,
     "descripcion": "Climbing hills, no load, 6 to 10% grade, moderate-to-brisk pace",
     "detalle": "6–10 % de pendiente",
     "verificado": "2026-12-24"
    }
   },
   "correr": {
    "suave": {
     "codigo": "12020",
     "met": 7.5,
     "descripcion": "Jogging, general, self-selected pace",
     "detalle": "Trote, a tu ritmo",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "12030",
     "met": 8.5,
     "descripcion": "Running, 5.0 to 5.2 mph (12 min/mile)",
     "detalle": "8,0–8,4 km/h",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "12050",
     "met": 9.3,
     "descripcion": "Running, 6-6.3 mph (10 min/mile)",
     "detalle": "9,7–10,1 km/h",
     "verificado": "2026-12-24"
    }
   },
   "bici_estatica": {
    "suave": {
     "codigo": "01216",
     "met": 5,
     "descripcion": "Bicycling, stationary, 60 watts, light to moderate effort",
     "detalle": "60 W",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "01220",
     "met": 6,
     "descripcion": "Bicycling, stationary, 90-100 watts,  moderate to vigorous",
     "detalle": "90–100 W",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "01228",
     "met": 8,
     "descripcion": "Bicycling, stationary, 126-150 watts",
     "detalle": "126–150 W",
     "verificado": "2026-12-24"
    }
   },
   "bici": {
    "suave": {
     "codigo": "01020",
     "met": 6.8,
     "descripcion": "Bicycling, 10-11.9 mph, leisure, slow, light effort",
     "detalle": "16–19 km/h",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "01030",
     "met": 8,
     "descripcion": "Bicycling, 12-13.9 mph, leisure, moderate effort",
     "detalle": "19–22 km/h",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "01040",
     "met": 10,
     "descripcion": "Bicycling, 14-15.9 mph, racing or leisure, fast, vigorous effort",
     "detalle": "22–26 km/h",
     "verificado": "2026-12-24"
    }
   },
   "eliptica": {
    "moderada": {
     "codigo": "02048",
     "met": 5,
     "descripcion": "Elliptical trainer, moderate effort",
     "detalle": "Esfuerzo moderado",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "02049",
     "met": 9,
     "descripcion": "Elliptical trainer, vigorous effort",
     "detalle": "Esfuerzo vigoroso",
     "verificado": "2026-12-24"
    }
   },
   "remo": {
    "suave": {
     "codigo": "02071",
     "met": 5,
     "descripcion": "Rowing, stationary ergometer, general, <100 watts,  moderate effort",
     "detalle": "< 100 W",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "02072",
     "met": 7.5,
     "descripcion": "Rowing, stationary, 100 to 149 watts, vigorous effort",
     "detalle": "100–149 W",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "02073",
     "met": 11,
     "descripcion": "Rowing, stationary, 150 to 199 watts, vigorous effort",
     "detalle": "150–199 W",
     "verificado": "2026-12-24"
    }
   },
   "escaladora": {
    "moderada": {
     "codigo": "02065",
     "met": 9.3,
     "descripcion": "Stair treadmill ergometer, general",
     "detalle": "General",
     "verificado": "2026-12-24"
    }
   },
   "natacion": {
    "suave": {
     "codigo": "18292",
     "met": 5.8,
     "descripcion": "Swimming, crawl, slow speed, 30-45 yards/minute, moderate effort",
     "detalle": "Crol lento, 27–41 m/min",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "18290",
     "met": 8,
     "descripcion": "Swimming, crawl, medium speed, ~50 yards/minute, vigorous effort",
     "detalle": "Crol medio, ~46 m/min",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "18280",
     "met": 10.5,
     "descripcion": "Swimming, crawl, fast speed, ~75 yards/minute,  vigorous effort",
     "detalle": "Crol rápido, ~69 m/min",
     "verificado": "2026-12-24"
    }
   },
   "cuerda": {
    "suave": {
     "codigo": "15552",
     "met": 8.3,
     "descripcion": "Rope jumping, slow pace, < 100 skips/min, 2 foot skip, rhythm bounce",
     "detalle": "< 100 saltos/min",
     "verificado": "2026-12-24"
    },
    "moderada": {
     "codigo": "15551",
     "met": 11.8,
     "descripcion": "Rope jumping, moderate pace, general, 100 to 120 skips/min, 2 foot skip, plain bounce",
     "detalle": "100–120 saltos/min",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "15550",
     "met": 12.3,
     "descripcion": "Rope jumping, fast pace, 120-160 skips/min",
     "detalle": "120–160 saltos/min",
     "verificado": "2026-12-24"
    }
   },
   "futbol": {
    "moderada": {
     "codigo": "15610",
     "met": 7,
     "descripcion": "Soccer, casual, general (Taylor Code 540)",
     "detalle": "Recreativo",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "15605",
     "met": 9.5,
     "descripcion": "Soccer, competitive",
     "detalle": "Competitivo",
     "verificado": "2026-12-24"
    }
   },
   "baloncesto": {
    "moderada": {
     "codigo": "15050",
     "met": 6,
     "descripcion": "Basketball, non-game, general (Taylor Code 480)",
     "detalle": "Sin partido",
     "verificado": "2026-12-24"
    },
    "fuerte": {
     "codigo": "15040",
     "met": 8,
     "descripcion": "Basketball, game (Taylor Code 490)",
     "detalle": "Partido",
     "verificado": "2026-12-24"
    }
   }
  },
  "unit": "actividad → intensidad → código, MET, descripción del Compendio",
  "claim_ref": "NUT-008",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Compendio de Actividades Físicas 2024 (Herrmann y cols., J Sport Health Sci 2024;13(1):6-12; PMID 38242596). Registro de cardio: código, MET y descripción en inglés tal como aparecen en pacompendium.com, verificados por el dueño el 2026-12-24. Reemplaza los MET del Compendio 2011 (Ainsworth y cols.) que estaban escritos en el código. Las sesiones ya guardadas conservan sus kcal.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cardio_semana",
  "value": {
   "intervalos_min": [
    20,
    25
   ],
   "zona2_min": [
    30,
    45
   ],
   "caminata_inclinada_min": [
    30,
    40
   ],
   "caminata_inclinada_pct": [
    8,
    10
   ],
   "caminata_kmh": 5,
   "dia_sin_cardio": "dom"
  },
  "unit": "minutos; % de pendiente; km/h",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.7 y Base científica §6 (cardio aparte de las pesas; bici o caminata inclinada si la pierna es prioridad); las duraciones son de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.carga_articular",
  "value": {
   "excluye_desde": 3,
   "cuidado_desde": 2
  },
  "unit": "escala 0–3 del catálogo",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.4 y §13.1 (con molestia, nada con carga 3 en esa articulación; carga 2 con cuidado).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.cargas_bajan",
  "value": {
   "semanas": 2,
   "ejercicios_min": 2,
   "caida_pct": 0.01,
   "mayoria": 0.5
  },
  "unit": "semanas; ejercicios; fracción",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Base científica §5 (fuerza que baja 2–3 semanas seguidas es señal de reducir); cuántos ejercicios y cuánta caída cuentan es de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.checkin_escala_alta",
  "value": 4,
  "unit": "puntos de la escala 1–5",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §6.4 y §7.3 (check-in 1–5): 4 o 5 cuenta como hambre o estrés alto.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.checkin_min_registros_semana",
  "value": 3,
  "unit": "días con dato por semana",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.2 («no mostrar alarmas por un solo día malo»): una semana cuenta con 3 días o más.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.comida_pre_entreno_h",
  "value": [
   1,
   3
  ],
  "unit": "horas antes de entrenar",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §4.4 (comida con proteína y carbohidratos 1–3 h antes de entrenar).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.comidas_minimas",
  "value": 3,
  "unit": "comidas/día",
  "claim_ref": "GEN-001",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §4.4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.comidas_recomendadas",
  "value": 4,
  "unit": "comidas/día",
  "claim_ref": "GEN-001",
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §4.4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.creatina_g_dia",
  "value": [
   3,
   5
  ],
  "unit": "g/día",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1 (ISSN).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.creatina_g_kg",
  "value": 0.1,
  "unit": "g/kg/día",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1 (ISSN).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.crecimiento_ajuste",
  "value": {
   "revisar_semanas": [
    2,
    4
   ],
   "subir_kcal": [
    100,
    200
   ],
   "cada_dias": 15
  },
  "unit": "semanas; kcal; días",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §0 (tendencia de 2–4 semanas) y §11B (crecimiento limpio: ajustar cada 15 días a 3 semanas); los 100–200 kcal por escalón son de la app.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.crecimiento_kcal_paso",
  "value": 100,
  "unit": "kcal",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §7.4 (crecimiento: +100 / −100 kcal).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.crecimiento_limpio_kcal",
  "value": 150,
  "unit": "kcal/día",
  "claim_ref": "NUT-004",
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §3; Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.crecimiento_ritmo_pct_por_nivel",
  "value": {
   "principiante_semana": [
    0.25,
    0.5
   ],
   "intermedio_semana": [
    0.115,
    0.25
   ],
   "avanzado_mes": [
    0.25,
    0.5
   ]
  },
  "unit": "% del peso (por semana o por mes)",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §4.2 y §7.4 (principiante 0,25–0,5 %/semana, intermedio ~0,25 %/semana, avanzado 0,25–0,5 %/mes). El piso del intermedio (0,115 %/semana = 0,5 %/mes, el tope del avanzado) es una adaptación propia.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.deficit_agresivo_kcal",
  "value": -750,
  "unit": "kcal/día",
  "claim_ref": "NUT-004",
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §3; Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.deficit_max_pct_mantenimiento",
  "value": 0.25,
  "unit": "fracción del mantenimiento",
  "claim_ref": "NUT-004",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.deficit_moderado_kcal",
  "value": -500,
  "unit": "kcal/día",
  "claim_ref": "NUT-004",
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "goal_adjustments"
  ]
 },
 {
  "key": "ams.descanso_seg",
  "value": {
   "compuesto": [
    180,
    300
   ],
   "aislado": [
    120,
    180
   ],
   "minimo_compuesto": 120,
   "minimo_aislado": 90
  },
  "unit": "segundos",
  "claim_ref": "BIO-007",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §5.5; Base científica §4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "min_rest_seconds"
  ]
 },
 {
  "key": "ams.dias_5_requiere_meses_experiencia",
  "value": 6,
  "unit": "meses",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.1.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.dias_pesas_para_factor",
  "value": 3,
  "unit": "días/semana",
  "claim_ref": "NUT-002",
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.dias_pesas_rango",
  "value": [
   2,
   5
  ],
  "unit": "días/semana",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.1 y §9.1.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.diet_break_diciembre",
  "value": {
   "inicio": "12-18",
   "fin": "01-04",
   "no_empezar_deficit_si_faltan_dias": 14
  },
  "unit": "fechas (MM-DD) y días",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §6; Especificación §4.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.dificultad_avanzada_desde_experiencia",
  "value": [
   "2_5_anos",
   "mas_5_anos"
  ],
  "unit": "tramos de experiencia",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Etiqueta difficulty_v2 del catálogo (02-biblioteca-ejercicios, LEEME_metodologia_etiquetas_v2); decisión del dueño 2026-12-14: con menos de 2 años se prefieren variantes no avanzadas (p. ej. búlgara o prensa a una pierna antes que sissy squat).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.disponibilidad_energetica_alerta_kcal_kg_mlg",
  "value": 30,
  "unit": "kcal/kg de masa libre de grasa",
  "claim_ref": "NUT-008",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1; Mountjoy 2023 (COI); Sims 2023 (ISSN).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "energy_availability_thresholds"
  ]
 },
 {
  "key": "ams.dolor",
  "value": {
   "entrenable_max_de_10": 3,
   "consulta_tras_semanas": [
    2,
    3
   ]
  },
  "unit": "escala 0–10; semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §9.2 (dolor agudo: cambiar el ejercicio; si sigue, fisioterapeuta o médico); el umbral 3/10 y las 2–3 semanas son de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.edad_max_valida",
  "value": 120,
  "unit": "años",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Validación de la fecha de nacimiento (no es regla del método).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.edad_minima",
  "value": 18,
  "unit": "años",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §9.2; decisión del 2026-12-07 (se mantiene el bloqueo del registro).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.ejercicios_por_musculo_dia_max",
  "value": 2,
  "unit": "ejercicios por músculo y sesión",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §5.4 (regla del coach).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.factor_actividad",
  "value": {
   "base": 1.4,
   "pasos_y_pesas": 1.55,
   "hibrido": 1.7,
   "trabajo_fisico": 1.8
  },
  "unit": "multiplicador del basal",
  "claim_ref": "NUT-002",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2 («ligero» 1,4; recalibrar a las 2–3 semanas).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "activity_factors"
  ]
 },
 {
  "key": "ams.fase_grasa_pct",
  "value": {
   "deficit_sobre": 16,
   "agresivo_desde": 14,
   "crecimiento_bajo": 14,
   "ideal": [
    10,
    12
   ]
  },
  "unit": "% de grasa (hombres)",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §3; Especificación §4.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.fase_grasa_pct_mujeres",
  "value": {
   "deficit_sobre": 24,
   "agresivo_desde": 22,
   "crecimiento_bajo": 22,
   "ideal": [
    18,
    20
   ],
   "_nota": "Adaptación propia: umbrales del coach + 8 puntos (nivel C, ajustable)"
  },
  "unit": "% de grasa (mujeres)",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Adaptación propia de Pancis Hub. Fuente: Especificación §4.1 y §14.3 (umbrales del coach + 8 puntos).",
  "limitations": "Adaptación propia (nivel C): se puede ajustar cuando la valide un profesional.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.fibra_g_por_1000kcal",
  "value": [
   15,
   20
  ],
  "unit": "g por 1000 kcal",
  "claim_ref": "NUT-006",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.3.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "fiber_g_per_1000_kcal"
  ]
 },
 {
  "key": "ams.fibra_min_g_dia",
  "value": 25,
  "unit": "g/día",
  "claim_ref": "NUT-006",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.3.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.frecuencia_max_por_musculo",
  "value": 3,
  "unit": "veces/semana",
  "claim_ref": null,
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §0B y §8 (2–3 veces por semana); Base científica §11 (respaldada: al menos 2).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.frecuencia_min_por_musculo",
  "value": 2,
  "unit": "veces/semana",
  "claim_ref": "BIO-005",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.7; ACSM 2026.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "frequency_is_distribution"
  ]
 },
 {
  "key": "ams.frecuencia_no_aplica_hasta_dias",
  "value": 2,
  "unit": "días de pesas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.1 (con 2 días, cuerpo completo: la frecuencia la da el split).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.frecuencia_rango_hasta_dias",
  "value": 4,
  "unit": "días de pesas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.1 (con 5 días el cuerpo completo va seguido y cambia el reparto).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.fruta_min_g_dia",
  "value": 100,
  "unit": "g/día",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Base §5 (postre de fruta en el plan del coach) y Plantillas D1–D17; la cantidad mínima, una porción, es de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.full_body_grupos_min_por_lado",
  "value": 2,
  "unit": "grupos de torso y de pierna",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.1 (qué cuenta como día de cuerpo completo).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.gasto_extra_cuenta_pct",
  "value": [
   0.5,
   0.75
  ],
  "unit": "fracción del gasto estimado",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.6.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.grasa_pct",
  "value": 0.2,
  "unit": "fracción de las kcal",
  "claim_ref": "NUT-005",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.3.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.grasa_rango_pct",
  "value": [
   0.2,
   0.35
  ],
  "unit": "fracción de las kcal",
  "claim_ref": "NUT-005",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.3; Base científica §3 (20–35 % para adultos).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "min_fat_g_per_kg"
  ]
 },
 {
  "key": "ams.grupos_grandes",
  "value": [
   "pecho",
   "espalda",
   "cuadriceps",
   "isquios",
   "gluteos"
  ],
  "unit": "grupos de volumen",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2 («en déficit, al menos 10 series en los grupos grandes»); la lista es nuestra.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.hambre_alta_semanas",
  "value": 2,
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.4.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.incrementos_carga",
  "value": {
   "barra_kg": 2.5,
   "mancuernas_kg": 2,
   "maquina_kg": 2.5,
   "opciones_kg": {
    "barra": [
     1.25,
     2.5,
     5
    ],
    "mancuernas": [
     1,
     2,
     2.5
    ],
    "maquina": [
     1,
     2.5,
     5
    ]
   },
   "carga_chica_salto_pct": 0.1,
   "carga_chica_reps_extra": 2
  },
  "unit": "kg por escalón; fracción de la carga; reps",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.1 («2,5 kg en barra, siguiente mancuerna o placa»). Decisión del dueño (2026-12-15): parámetros de producto editables por la persona, no evidencia: barra 2,5 kg, mancuernas el siguiente par (2 kg, o 1 kg), máquinas un escalón de la pila (2,5 kg). Con cargas chicas (el escalón es más del 10 % de la carga) se suman hasta 2 reps sobre el tope antes de subir el peso.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.kcal_por_kg_peso",
  "value": 7700,
  "unit": "kcal por kg de peso",
  "claim_ref": "NUT-004",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2 (aproximación clásica).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "kcal_per_kg_body_mass"
  ]
 },
 {
  "key": "ams.magnesio_suplemento_max_mg",
  "value": 350,
  "unit": "mg/día en suplemento",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1 (NIH).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.masa_magra_estimada_resta_puntos_grasa",
  "value": 4,
  "unit": "puntos de % de grasa",
  "claim_ref": "NUT-008",
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.1 (error de 3–4 puntos); decisión del 2026-12-07 (extremo prudente).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.met",
  "value": {
   "pesas_8_15_reps": 3.5,
   "pesas_vigoroso": 6,
   "circuito_moderado": 5,
   "intervalos_moderado": 7,
   "bici_estatica": 6.8,
   "eliptica_moderada": 5,
   "caminata_4_8_kmh": 3.8,
   "caminata_5_6_kmh": 4.8,
   "caminata_inclinada_6_10": 7,
   "correr_8_kmh": 8.5,
   "correr_9_7_kmh": 9.3,
   "futbol_casual": 7,
   "tenis": 6.8,
   "baloncesto": 7.5,
   "padel": 6.8
  },
  "unit": "MET (1 MET ≈ 1 kcal/kg/h)",
  "claim_ref": "NUT-008",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Compendio de Actividades Físicas 2024 (Herrmann y cols., J Sport Health Sci 2024;13(1):6-12).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.met_aproximados",
  "value": {
   "padel": "El Compendio 2024 no tiene pádel: se usa el MET del tenis (15675, 6,8) como aproximación, editable por el usuario."
  },
  "unit": "actividad → nota",
  "claim_ref": "NUT-008",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Decisión del 2026-12-07: el Compendio 2024 no tiene pádel; se usa el de tenis (15675) como aproximación editable.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.met_codigos",
  "value": {
   "pesas_8_15_reps": "02054",
   "pesas_vigoroso": "02050",
   "circuito_moderado": "02035",
   "intervalos_moderado": "02210",
   "bici_estatica": "01200",
   "eliptica_moderada": "02048",
   "caminata_4_8_kmh": "17190",
   "caminata_5_6_kmh": "17200",
   "caminata_inclinada_6_10": "17035",
   "correr_8_kmh": "12030",
   "correr_9_7_kmh": "12050",
   "futbol_casual": "15610",
   "tenis": "15675",
   "baloncesto": "15055",
   "padel": "15675"
  },
  "unit": "código del Compendio",
  "claim_ref": "NUT-008",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Compendio de Actividades Físicas 2024 (Herrmann y cols., J Sport Health Sci 2024;13(1):6-12; PMID 38242596). Caminar en la calle: 17190 (3,8 MET; 2,8–3,4 mph, paso moderado, superficie firme) y 17200 (4,8 MET; 3,5–3,9 mph, paso rápido, superficie firme). Subida: 17035 (7,0 MET; sin carga, 6 a 10 % de pendiente, paso moderado a rápido). Antes, los de caminadora (17355 y 17358). Verificados por el dueño en pacompendium.com/walking (2026-12-24).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.minutos_por_serie",
  "value": {
   "compuesto": 3.5,
   "aislado": 2.5
  },
  "unit": "minutos por serie con descanso",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.musculo_descuidado_pct",
  "value": 0.7,
  "unit": "fracción de las series planeadas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pasos_60_desde_edad",
  "value": 60,
  "unit": "años",
  "claim_ref": null,
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Base científica §6 (Paluch 2022: 6 000–8 000 pasos desde los 60).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pasos_ligero_max",
  "value": 5000,
  "unit": "pasos/día",
  "claim_ref": "NUT-002",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pasos_minimos",
  "value": 10000,
  "unit": "pasos/día",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pasos_minimos_60",
  "value": 8000,
  "unit": "pasos/día",
  "claim_ref": null,
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Base científica §6 (Paluch 2022).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pasos_moderado_min",
  "value": 7000,
  "unit": "pasos/día",
  "claim_ref": "NUT-002",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pausa_dieta_continuo_max_semanas",
  "value": 36,
  "unit": "semanas seguidas en déficit",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Regla del coach (reel del 9 dic 2026: «no está bien llevar 9 meses seguidos en déficit»); 9 meses ≈ 36 semanas. Decisión del dueño (2026-12-27): proponer la pausa a todos al llegar ahí. ICECAP: la pausa no frena la pérdida de grasa.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pausa_dieta_grasa_inicial_pct",
  "value": {
   "hombres": 30,
   "mujeres": 38
  },
  "unit": "% de grasa al empezar el déficit",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Regla del coach (reel del 9 dic 2026: diet breaks con quien parte de más de 30 % de grasa; video del 4 dic: con 30–45 %, déficit moderado en escalones con diet breaks); mujeres, +8 puntos como en FASE-MUJ-01. Decisión del dueño (2026-12-27): proponer una pausa cada 12 semanas de déficit (pausa_dieta_tras_semanas_deficit). Ningún estudio fija esa frecuencia: ICECAP (3 semanas de déficit y 1 de mantenimiento) dio la misma pérdida de grasa y menos hambre; MATADOR (2 y 2), más pérdida en hombres con obesidad.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pausa_dieta_semanas",
  "value": 2,
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Adaptación propia de Pancis Hub. Fuente: Especificación §7.4 (pausa de dieta en mantenimiento); duración por defecto decidida por el dueño (2026-12-15), con aviso al final para retomar el plan.",
  "limitations": "Adaptación propia (nivel C): se puede ajustar cuando la valide un profesional.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pausa_dieta_semanas_max",
  "value": 4,
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Video del coach del 18 dic 2026 (diet break de 2–4 semanas en mantenimiento); decisión del dueño (2026-12-27): 2 por defecto, la persona puede elegir hasta 4. ICECAP (Peos 2021): las semanas en mantenimiento no aceleran ni frenan la pérdida de grasa y bajan el hambre.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.pausa_dieta_tras_semanas_deficit",
  "value": 12,
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §7.4; Base científica §1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.piso_kcal",
  "value": {
   "hombres": 1500,
   "mujeres": 1200
  },
  "unit": "kcal/día",
  "claim_ref": "NUT-008",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §9.1.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": [
   "safety_floor_factor"
  ]
 },
 {
  "key": "ams.plantilla_dieta",
  "value": {
   "kcal_altas_desde": 2900,
   "entreno_tarde_desde_h": 15
  },
  "unit": "kcal; hora del día",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Plantillas D7 (entreno en la tarde) y D10–D11 (~3000 y ~3300 kcal); los umbrales para elegirlas son de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.prioridades_max",
  "value": 2,
  "unit": "grupos",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §3.1 y §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.progresion",
  "value": {
   "estancamiento_sesiones": 3,
   "fatiga_sesiones": 2,
   "descarga_reduccion_series_pct": 0.4,
   "no_llega_bajar_tras_sesiones": 2,
   "no_llega_bajar_carga_pct": 0.05,
   "regreso_tras_semanas": 2,
   "regreso_carga_pct": [
    0.85,
    0.9
   ]
  },
  "unit": "varios",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §8; Especificación §5.6 y §7.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.promedio_movil_peso_dias",
  "value": 7,
  "unit": "días",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_agresivo_g_kg",
  "value": 2.2,
  "unit": "g/kg de peso",
  "claim_ref": "NUT-003",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Regla del método dentro del rango de la evidencia (decisión del dueño, 2026-12-27): déficit agresivo, o déficit moderado de alguien delgado (16 % de grasa o menos en hombres, 24 % o menos en mujeres). Es el techo del intervalo de Morton 2018; Helms 2014 da 2,3–3,1 g por kg de masa libre de grasa en atletas delgados en déficit (~2,0–2,6 g/kg de peso con 15 % de grasa); en déficit, el beneficio de más proteína fue más claro en los más delgados (Refalo 2025).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_deficit_g_kg",
  "value": 1.8,
  "unit": "g/kg de peso",
  "claim_ref": "NUT-003",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Regla del método dentro del rango de la evidencia (decisión del dueño, 2026-12-27): déficit moderado con más de 16 % de grasa (hombres) o 24 % (mujeres). Morton 2018 da la meseta en ~1,6 g/kg con intervalo hasta ~2,2, en estudios casi todos fuera de déficit; en déficit se protege más el músculo (Refalo 2025), así que se usa 1,8. El coach dice 1,6 g/kg y como mucho 2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_deficit_max_g_kg",
  "value": 2.4,
  "unit": "g/kg de peso",
  "claim_ref": "NUT-003",
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §9.1 (regla del coach). Ningún estudio de la biblioteca da 2,0–2,4 g/kg de peso; la ISSN da 2,3–3,1 g/kg/día en déficit (Jäger 2017).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_g_kg",
  "value": 1.6,
  "unit": "g/kg de peso",
  "claim_ref": "NUT-003",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.3; Base científica §2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "protein_ranges"
  ]
 },
 {
  "key": "ams.proteina_grasa_alta_g_kg_masa_magra",
  "value": 2.2,
  "unit": "g/kg de masa magra",
  "claim_ref": "NUT-003",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.3.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_grasa_alta_pct",
  "value": {
   "hombres": 30,
   "mujeres": 38
  },
  "unit": "% de grasa",
  "claim_ref": "NUT-003",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.3.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_max_g_kg",
  "value": 2.2,
  "unit": "g/kg de peso",
  "claim_ref": "NUT-003",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Base científica §2 (Morton 2018).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_min_por_comida_g",
  "value": 25,
  "unit": "g por comida",
  "claim_ref": "GEN-001",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Especificación §4.4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_min_por_comida_g_kg",
  "value": 0.25,
  "unit": "g/kg por comida",
  "claim_ref": "GEN-001",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.4; ISSN 2017.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_renal_kdoqi_g_kg",
  "value": {
   "muy_baja_con_cetoanalogos": [
    0.28,
    0.43
   ],
   "estadios_3_5": [
    0.55,
    0.6
   ],
   "con_diabetes": [
    0.6,
    0.8
   ],
   "dialisis": [
    1,
    1.2
   ]
  },
  "unit": "g/kg de peso",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: KDOQI 2020 (Ikizler et al., Am J Kidney Dis 2020;76 supl. 1): rangos por etapa; la app no los calcula, solo acota la cifra que escribe la persona.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_renal_max_sin_indicacion_g_kg",
  "value": 0.8,
  "unit": "g/kg de peso",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: KDOQI 2020 (Ikizler et al., Am J Kidney Dis 2020;76 supl. 1): 0,55–0,6 g/kg en estadios 3–5 sin diabetes y 0,6–0,8 con diabetes; tope de la app mientras el médico o nutricionista no indique otra cifra (decisión del dueño, 2026-12-16).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.proteina_tope_g_kg_masa_magra",
  "value": 3.1,
  "unit": "g/kg de masa magra",
  "claim_ref": "NUT-003",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1; ISSN 2017.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.rango_kcal_por_fase_pct",
  "value": {
   "recomposicion": [
    -0.1,
    0
   ],
   "mantenimiento": [
    -0.05,
    0.05
   ],
   "crecimiento_limpio": [
    0.05,
    0.1
   ]
  },
  "unit": "fracción del mantenimiento",
  "claim_ref": "NUT-004",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.recalibracion_semanas",
  "value": [
   2,
   3
  ],
  "unit": "semanas",
  "claim_ref": "NUT-002",
  "evidence_grade": "C",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.redondeo_mantenimiento_kcal",
  "value": 50,
  "unit": "kcal",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Base §4.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.regreso_sin_escalon",
  "value": {
   "bajar_reps": 2,
   "bajar_series": 1
  },
  "unit": "reps; series",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Adaptación propia de Pancis Hub. Fuente: Decisión del dueño (2026-12-15) sobre Especificación §7.1: si ningún escalón armable queda entre el 85 % y la carga anterior, se mantiene el peso y se bajan 2 reps (o 1 serie si quedaría bajo el piso del rango).",
  "limitations": "Adaptación propia (nivel C): se puede ajustar cuando la valide un profesional.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.reloj_cuenta_pct",
  "value": [
   0.5,
   0.75
  ],
  "unit": "fracción del gasto del reloj",
  "claim_ref": "NUT-008",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.6; decisión del 2026-12-07.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.reps",
  "value": {
   "compuesto": [
    6,
    10
   ],
   "compuesto_avanzado": [
    5,
    8
   ],
   "compuesto_principiante": [
    8,
    12
   ],
   "fuerza_basico": [
    3,
    6
   ],
   "aislado": [
    6,
    10
   ],
   "brazos_max": 12,
   "laterales_pantorrilla_abdomen": [
    10,
    15
   ],
   "rango_total": [
    5,
    30
   ]
  },
  "unit": "repeticiones",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §8; Especificación §5.5; Base científica §4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.reps_brazos",
  "value": [
   5,
   10
  ],
  "unit": "repeticiones",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §8 (brazos: pesado, al fallo, 5–10 repeticiones).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.rir",
  "value": {
   "base": [
    0,
    2
   ],
   "principiante_inicio": [
    2,
    3
   ],
   "principiante_inicio_semanas": [
    2,
    4
   ],
   "compuesto_pesado": [
    1,
    2
   ],
   "aislado_maquina": [
    0,
    1
   ],
   "fuerza": [
    2,
    4
   ]
  },
  "unit": "repeticiones en reserva",
  "claim_ref": "BIO-003",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §5.5; Base científica §4.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "rir_by_goal"
  ]
 },
 {
  "key": "ams.rir_sobre_objetivo_sugerir_subir",
  "value": 2,
  "unit": "RIR por encima del tope del objetivo",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.1 («si el RIR fue mucho más alto que el objetivo, sugerir subir el peso en la siguiente serie»).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.rir_toque_max",
  "value": 4,
  "unit": "RIR (el último botón es «4+»)",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.1 (RIR con un toque: 0, 1, 2, 3, 4+).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.ritmo_max_pct_peso_semana",
  "value": 1,
  "unit": "% del peso por semana",
  "claim_ref": "NUT-004",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1; Base científica §1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "weekly_rate_band_percent"
  ]
 },
 {
  "key": "ams.ritmo_max_semanas_iniciales",
  "value": 2,
  "unit": "semanas",
  "claim_ref": "NUT-004",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1 (máximo ~1 % por semana sostenido, después de las 2 primeras semanas); Base científica §1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.ritmo_min_pct_peso_semana",
  "value": 0.5,
  "unit": "% del peso por semana",
  "claim_ref": "NUT-004",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.ritmo_plan_pct_peso_semana",
  "value": [
   0.45,
   0.6
  ],
  "unit": "% del peso por semana",
  "claim_ref": "NUT-004",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §4; Base científica §1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.rotacion_ejercicios_por_sesion",
  "value": [
   1,
   2
  ],
  "unit": "ejercicios",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §6.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.salida_deficit_kcal_paso",
  "value": [
   100,
   200
  ],
  "unit": "kcal",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.salida_deficit_semanas_paso",
  "value": [
   1,
   2
  ],
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §4.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.seleccion_ejercicio",
  "value": {
   "pesos": {
    "perfil": 3,
    "estabilidad": 1,
    "tecnica": 1,
    "confianza": 1,
    "gusto": 2,
    "repetido_semana": 2,
    "articulacion_carga_2": 3,
    "alternativa": 1,
    "imagen": 0.5,
    "peso_corporal_con_cargas": 1
   },
   "perfil_puntos": {
    "estirado": 1,
    "medio": 0.6,
    "acortado": 0.3,
    "isometrico": 0.2,
    "n/a": 0.2
   },
   "confianza_puntos": {
    "A": 1,
    "B": 0.8,
    "C": 0.4
   },
   "experiencia_factor_estabilidad_tecnica": {
    "menos_6_meses": 3,
    "6_24_meses": 1.5,
    "2_5_anos": 0.5,
    "mas_5_anos": 0.5
   },
   "estilo_maquinas_factor_estabilidad": 2
  },
  "unit": "pesos internos de puntuación (sin unidad)",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.4 (orden de criterios: hueco, estirado, estabilidad, gustos, no redundante; A/B desempatan). Parámetros del producto: nunca se muestran como evidencia (BIO-002, BIO-009).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_extra_prioridad",
  "value": {
   "menos_6_meses": [
    2,
    2
   ],
   "6_24_meses": [
    2,
    4
   ],
   "2_5_anos": [
    4,
    4
   ],
   "mas_5_anos": [
    4,
    4
   ]
  },
  "unit": "series/semana",
  "claim_ref": "BIO-004",
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_min_deficit_grupos_grandes",
  "value": 10,
  "unit": "series/semana",
  "claim_ref": "BIO-004",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.2; Base científica §1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_min_no_prioritario",
  "value": 6,
  "unit": "series/semana",
  "claim_ref": "BIO-004",
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_por_ejercicio",
  "value": {
   "base": 2,
   "min": 2,
   "max": 3
  },
  "unit": "series",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Base §8; Especificación §5.5.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_por_sesion_max",
  "value": 8,
  "unit": "series por músculo y sesión",
  "claim_ref": "BIO-004",
  "evidence_grade": "B",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2 y §9.1.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_semanales_max_prudente",
  "value": 20,
  "unit": "series/semana por músculo",
  "claim_ref": "BIO-004",
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §9.1 (Pelland 2026: rendimientos decrecientes, no techo).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.series_semanales_por_experiencia",
  "value": {
   "menos_6_meses": [
    8,
    10
   ],
   "6_24_meses": [
    10,
    14
   ],
   "2_5_anos": [
    12,
    16
   ],
   "mas_5_anos": [
    12,
    18
   ]
  },
  "unit": "series/semana por músculo",
  "claim_ref": "BIO-004",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "weekly_set_ranges"
  ]
 },
 {
  "key": "ams.series_semanales_referencia",
  "value": 10,
  "unit": "series/semana por músculo",
  "claim_ref": "BIO-004",
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.2 (ACSM 2026).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.sesion_corta_min",
  "value": 45,
  "unit": "minutos por sesión",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Especificación §5.1 (30–45 min → Full body × 5; R7 express).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.sesion_minutos_opciones",
  "value": [
   45,
   60,
   75,
   90
  ],
  "unit": "minutos (límite alto de cada opción)",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §3.1, pregunta 11 (30–45 · 45–60 · 60–75 · 75–90).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.sesion_tolerancia_pct",
  "value": 0.1,
  "unit": "fracción del tiempo elegido",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.7.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.sodio_max_mg_dia_hipertension",
  "value": 2000,
  "unit": "mg/día",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: OMS 2012 (Guideline: Sodium intake for adults and children): menos de 2 g de sodio al día en adultos, incluida la hipertensión; ACC/AHA 2017 propone ~1,5 g como meta óptima en hipertensión.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.subir_series_cada_semanas",
  "value": [
   3,
   4
  ],
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.subir_series_cantidad",
  "value": [
   1,
   2
  ],
  "unit": "series",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.sueno_bajo_h",
  "value": 6,
  "unit": "horas",
  "claim_ref": null,
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.1 y §5.2.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.tarjetas_dias_minimos",
  "value": {
   "fuerza": 7,
   "musculo_descuidado": 7
  },
  "unit": "días",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.2 (tendencias con al menos una semana de datos).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.tarjetas_inicio_max",
  "value": 3,
  "unit": "tarjetas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.tarjetas_ventana_semanas",
  "value": 4,
  "unit": "semanas",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §7.2 (rendimiento y constancia, últimas 4 semanas).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.tempo_aviso_seg",
  "value": 10,
  "unit": "segundos por repetición",
  "claim_ref": "BIO-006",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.5.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": [
   "tempo_very_slow_seconds"
  ]
 },
 {
  "key": "ams.tempo_equivalente_seg",
  "value": [
   0.5,
   8
  ],
  "unit": "segundos por repetición",
  "claim_ref": "BIO-006",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.5.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.tolerancias_dieta",
  "value": {
   "kcal_pct": 0.05,
   "proteina_g": 10,
   "grasa_g": 5
  },
  "unit": "fracción / g",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.5.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.valoracion_ejercicio",
  "value": {
   "puntaje_por_defecto": 5,
   "compuesto": {
    "articulaciones_min": 2,
    "fatiga_desde": 7
   },
   "fuerza": {
    "pesos": {
     "progresion": 0.6,
     "estabilidad": 0.2,
     "rango": 0.2
    },
    "progresion_alta": 7
   },
   "resistencia": {
    "pesos": {
     "estabilidad": 0.5,
     "rango": 0.3,
     "fatiga_inversa": 0.2
    },
    "estabilidad_alta": 7
   },
   "hipertrofia": {
    "pesos": {
     "rango": 0.45,
     "progresion": 0.35,
     "estabilidad": 0.2
    },
    "rango_amplio": 8,
    "rango_corto": 4
   },
   "estabilidad": {
    "baja_hasta": 4,
    "alta_desde": 8,
    "suma_principiante": 1,
    "suma_avanzado": 3
   },
   "rango": {
    "amplio_desde": 8,
    "muy_corto_hasta": 3
   },
   "progresion": {
    "facil_desde": 8,
    "dificil_hasta": 4
   },
   "demanda": {
    "alta_desde": 7,
    "baja_hasta": 3,
    "ajuste_experiencia": 2,
    "rir_extra_desde": 8
   },
   "fatiga": {
    "alta_desde": 8,
    "baja_hasta": 3,
    "posicion_tardia_desde": 4,
    "posicion_temprana_hasta": 2,
    "penaliza_tarde": 1,
    "descanso_largo_desde": 9
   },
   "sustituto": {
    "muy_cercano_desde": 8,
    "razonable_desde": 6
   },
   "analisis": {
    "series_una_vez_alto": 12,
    "patron_repetido_dia": 3
   }
  },
  "unit": "escalas 1–10 del catálogo",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Parámetros internos de las fichas y el comparador de ejercicios (BIO-002: las escalas 1–10 nunca se muestran como evidencia).",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.variacion_semilla_pct",
  "value": 0.1,
  "unit": "fracción del mejor puntaje",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.4 y §6.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.variedad_max_repeticiones_semana",
  "value": 3,
  "unit": "veces por semana",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.5.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.vegetales_comidas_min",
  "value": 2,
  "unit": "comidas/día",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §4.5 (vegetales en la fórmula de cada comida); mínimo de la lista de control de la app.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.viaje",
  "value": {
   "semanas_max": 4,
   "dias_por_semana": 2,
   "sesion_min": 60,
   "series_compuesto": 2,
   "series_aislado": 1,
   "rir": [
    0,
    1
   ],
   "rir_principiante": [
    1,
    2
   ],
   "rir_compuesto_libre": [
    1,
    1
   ],
   "max_dias_entre_sesiones": 5
  },
  "unit": "semanas; días; minutos; series; RIR; días entre sesiones",
  "claim_ref": null,
  "evidence_grade": "D",
  "is_product_parameter": false,
  "rationale": "Valor por defecto del Método AMS. Fuente: Modo viaje (decisión del dueño, 2026-12-27) con la plantilla R16 y el video del coach del 15 dic 2026: full body 2 veces por semana, ~60 min, 1–2 series por ejercicio al fallo o muy cerca y no más de 4–5 días entre sesiones; reels del 19 y 22 dic (seguir entrenando de viaje). Hasta 4 semanas. RIR 0–1 solo con 6+ meses de experiencia; principiantes RIR 1–2; en compuestos con peso libre, RIR 1 (el fallo solo en máquinas y aislados, especificación §5.5). 2 series en los compuestos y 1 en los aislados: reparto de la app dentro del rango del coach.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.vitamina_d_max_ui_dia",
  "value": 4000,
  "unit": "UI/día",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1.",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.vitamina_d_ui_dia",
  "value": 600,
  "unit": "UI/día",
  "claim_ref": null,
  "evidence_grade": "A",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §9.1 (Endocrine Society 2024).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.volumen_ajuste_sueno_estres_pct",
  "value": -0.2,
  "unit": "fracción",
  "claim_ref": null,
  "evidence_grade": "C",
  "is_product_parameter": true,
  "rationale": "Parámetro del producto (regla prudente, no un dato científico). Fuente: Especificación §5.2.",
  "limitations": "Es una regla del producto: la evidencia no fija este número exacto.",
  "kb_version": "2026.12.27",
  "replaces": []
 },
 {
  "key": "ams.volumen_fraccion_cuenta_min",
  "value": 0.5,
  "unit": "fracción de serie",
  "claim_ref": "BIO-004",
  "evidence_grade": "B",
  "is_product_parameter": false,
  "rationale": "Valor respaldado por la evidencia. Fuente: Especificación §5.2 y §5.4; LEEME de etiquetas v2 (Pelland 2026).",
  "limitations": null,
  "kb_version": "2026.12.27",
  "replaces": []
 }
]$registro$::jsonb) AS x(
      key text, value jsonb, unit text, claim_ref text, evidence_grade text,
      is_product_parameter boolean, rationale text, limitations text,
      kb_version text, replaces jsonb)
  LOOP
    SELECT * INTO activa FROM public.formula_versions
      WHERE key = r.key AND is_active;
    habia := FOUND;
    IF habia AND activa.value = r.value AND activa.kb_version IS NOT DISTINCT FROM r.kb_version THEN
      CONTINUE;
    END IF;
    IF habia THEN
      UPDATE public.formula_versions SET is_active = false WHERE id = activa.id;
    END IF;
    INSERT INTO public.formula_versions
      (key, version, value, unit, claim_ref, evidence_grade, is_product_parameter,
       rationale, limitations, effective_from, is_active, approved_by, approved_at, kb_version)
    VALUES
      (r.key,
       coalesce((SELECT max(version) FROM public.formula_versions WHERE key = r.key), 0) + 1,
       r.value, r.unit, r.claim_ref, r.evidence_grade, r.is_product_parameter,
       r.rationale, r.limitations, current_date, true, 'Adrian', now(), r.kb_version)
    RETURNING id INTO nueva;

    -- Fuentes: las de la versión anterior de la misma clave y las de las v1 que reemplaza.
    FOR vieja IN SELECT jsonb_array_elements_text(r.replaces) LOOP
      INSERT INTO public.formula_version_sources (formula_version_id, research_source_id, role, note)
      SELECT nueva, s.research_source_id, s.role, s.note
      FROM public.formula_version_sources s
      JOIN public.formula_versions f ON f.id = s.formula_version_id
      WHERE f.key = vieja AND f.version = (SELECT max(version) FROM public.formula_versions WHERE key = vieja)
      ON CONFLICT DO NOTHING;
      UPDATE public.formula_versions SET is_active = false WHERE key = vieja AND is_active;
    END LOOP;
    IF habia THEN
      INSERT INTO public.formula_version_sources (formula_version_id, research_source_id, role, note)
      SELECT nueva, s.research_source_id, s.role, s.note
      FROM public.formula_version_sources s WHERE s.formula_version_id = activa.id
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
END
$do$;
