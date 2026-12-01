/**
 * Los planes de un día D1–D17 del Método AMS (Plantillas) como datos, con
 * los alimentos de `foods.ts` y los gramos de la tabla del método. Sirven
 * de ejemplo para la IA (Guía §5.1) y de respaldo cuando no hay IA: el
 * código escala la plantilla que mejor encaja a los objetivos (§5.3).
 *
 * D9 (salida a tomar) no está: lleva alcohol y es un día suelto, no un plan.
 * En D3 la cena de restaurante se escribe con res magra y 10 g de aceite.
 */
export type MealMoment =
  | "desayuno"
  | "almuerzo"
  | "cena"
  | "merienda"
  | "pre_entreno"
  | "post_entreno"
  | "postre";

export type TemplateMeal = {
  name: string;
  moment: MealMoment;
  items: [slug: string, grams: number][];
};

export type DietTemplate = {
  id: string;
  name: string;
  idealFor: string;
  kcal: number;
  meals: TemplateMeal[];
  note?: string;
};

const m = (
  name: string,
  moment: MealMoment,
  items: [string, number][],
): TemplateMeal => ({ name, moment, items });

export const DIET_TEMPLATES: DietTemplate[] = [
  {
    id: "D1",
    name: "Oficina",
    idealFor: "Día normal de trabajo con entreno temprano",
    kcal: 2223,
    meals: [
      m("Pre-entreno", "pre_entreno", [
        ["banano", 120],
        ["miel", 10],
      ]),
      m("Desayuno post-entreno", "desayuno", [
        ["huevo", 150],
        ["pan_integral", 90],
        ["berries", 100],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["papa", 350],
        ["vegetales", 200],
        ["aceite", 5],
      ]),
      m("Media tarde", "merienda", [
        ["whey", 30],
        ["avena", 30],
        ["manzana", 150],
      ]),
      m("Cena", "cena", [
        ["res_magra", 100],
        ["arroz", 200],
        ["ensalada", 300],
        ["aguacate", 60],
      ]),
      m("Postre", "postre", [["sandia", 300]]),
    ],
  },
  {
    id: "D2",
    name: "Tico",
    idealFor: "Gallo pinto y casado, comida costarricense",
    kcal: 2232,
    meals: [
      m("Desayuno: gallo pinto", "desayuno", [
        ["arroz", 130],
        ["frijoles", 100],
        ["aceite", 5],
        ["huevo", 100],
        ["tortilla_maiz", 30],
        ["papaya", 150],
      ]),
      m("Merienda", "merienda", [
        ["yogur_griego", 250],
        ["banano", 120],
        ["mani", 10],
      ]),
      m("Almuerzo: casado", "almuerzo", [
        ["pollo", 100],
        ["arroz", 180],
        ["frijoles", 100],
        ["maduro", 100],
        ["ensalada", 200],
        ["aceite", 5],
      ]),
      m("Cena", "cena", [
        ["tilapia", 120],
        ["papa", 300],
        ["vegetales", 200],
        ["aguacate", 50],
      ]),
    ],
    note: "Maduro horneado o en air fryer, no frito. En el casado de soda, pedir el arroz y los frijoles aparte y la carne a la plancha.",
  },
  {
    id: "D3",
    name: "Cena afuera",
    idealFor: "Día con cena de negocios o cita",
    kcal: 2092,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 100],
        ["claras", 60],
        ["avena", 70],
        ["berries", 100],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["arroz", 220],
        ["frijoles", 80],
        ["ensalada", 250],
      ]),
      m("Merienda", "merienda", [
        ["whey", 30],
        ["manzana", 150],
        ["banano", 120],
      ]),
      m("Cena en restaurante", "cena", [
        ["res_magra", 140],
        ["papa", 300],
        ["vegetales", 200],
        ["aceite", 10],
      ]),
    ],
    note: "En el restaurante: pescado o carne a la plancha con papa o arroz, o una ensalada con el aderezo aparte. Se calculan ~10 g de aceite de cocina.",
  },
  {
    id: "D4",
    name: "Meal prep",
    idealFor: "Semana sin tiempo: se cocina una vez",
    kcal: 2217,
    meals: [
      m("Desayuno", "desayuno", [
        ["avena", 70],
        ["whey", 30],
        ["banano", 120],
        ["mani", 10],
      ]),
      m("Comida 1 (tupper)", "almuerzo", [
        ["pollo", 90],
        ["arroz", 200],
        ["frijoles", 70],
        ["vegetales", 150],
        ["aceite", 5],
      ]),
      m("Comida 2 (tupper)", "merienda", [
        ["pollo", 90],
        ["arroz", 200],
        ["frijoles", 70],
        ["vegetales", 150],
        ["aceite", 5],
      ]),
      m("Cena", "cena", [
        ["huevo", 150],
        ["tortilla_maiz", 60],
        ["ensalada", 250],
        ["aguacate", 50],
      ]),
    ],
  },
  {
    id: "D5",
    name: "Dulce",
    idealFor: "Quien prefiere desayunos y meriendas dulces",
    kcal: 2238,
    meals: [
      m("Overnight oats", "desayuno", [
        ["avena", 60],
        ["yogur_griego", 170],
        ["leche_descremada", 100],
        ["chia", 10],
        ["berries", 100],
        ["miel", 15],
      ]),
      m("Almuerzo", "almuerzo", [
        ["res_magra", 100],
        ["arroz", 250],
        ["vegetales", 200],
        ["aceite", 5],
      ]),
      m("Pancakes proteicos", "merienda", [
        ["avena", 40],
        ["whey", 30],
        ["huevo", 50],
        ["banano", 100],
        ["berries", 100],
        ["mani", 10],
      ]),
      m("Cena", "cena", [
        ["pollo", 100],
        ["papa", 300],
        ["ensalada", 250],
        ["aguacate", 50],
      ]),
    ],
  },
  {
    id: "D6",
    name: "Saciedad máxima",
    idealFor: "Mucha hambre o déficit largo",
    kcal: 2275,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 150],
        ["pan_integral", 60],
        ["papaya", 300],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["papa", 450],
        ["vegetales", 300],
        ["aceite", 5],
      ]),
      m("Merienda", "merienda", [
        ["yogur_griego", 220],
        ["berries", 150],
        ["avena", 30],
      ]),
      m("Cena: ensalada gigante", "cena", [
        ["ensalada", 400],
        ["atun", 100],
        ["frijoles", 150],
        ["arroz", 120],
        ["aguacate", 50],
      ]),
      m("Postre", "postre", [["sandia", 400]]),
    ],
  },
  {
    id: "D7",
    name: "Entreno en la tarde",
    idealFor: "Entrena después del trabajo",
    kcal: 2250,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 100],
        ["claras", 100],
        ["pan_integral", 60],
        ["papaya", 200],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["arroz", 200],
        ["frijoles", 80],
        ["ensalada", 200],
        ["aceite", 5],
      ]),
      m("Pre-entreno (1–2 h antes)", "pre_entreno", [
        ["whey", 30],
        ["avena", 60],
        ["banano", 120],
        ["mani", 10],
      ]),
      m("Cena post-entreno", "cena", [
        ["res_magra", 100],
        ["papa", 400],
        ["vegetales", 200],
        ["aguacate", 50],
      ]),
    ],
  },
  {
    id: "D8",
    name: "Ventana de 8 horas",
    idealFor: "Quien hace ayuno intermitente",
    kcal: 2162,
    meals: [
      m("12:00 Primera comida", "almuerzo", [
        ["huevo", 150],
        ["pan_integral", 90],
        ["aguacate", 40],
        ["papaya", 200],
      ]),
      m("14:30 Batido", "merienda", [
        ["whey", 30],
        ["avena", 50],
        ["banano", 120],
        ["leche_descremada", 150],
      ]),
      m("17:00 Comida", "merienda", [
        ["pollo", 90],
        ["arroz", 230],
        ["vegetales", 200],
        ["aceite", 5],
      ]),
      m("19:30 Última comida", "cena", [
        ["tilapia", 110],
        ["papa", 350],
        ["ensalada", 250],
        ["aceite", 5],
      ]),
    ],
  },
  {
    id: "D10",
    name: "Mantenimiento ~3000",
    idealFor: "Al llegar al 10–12 % de grasa",
    kcal: 3069,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 100],
        ["pan_integral", 120],
        ["banano", 120],
        ["mani", 15],
      ]),
      m("Merienda", "merienda", [
        ["yogur_griego", 170],
        ["granola", 60],
        ["berries", 100],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["arroz", 300],
        ["frijoles", 100],
        ["vegetales", 200],
        ["aceite", 5],
      ]),
      m("Batido", "merienda", [
        ["whey", 30],
        ["leche_descremada", 250],
        ["avena", 40],
        ["banano", 120],
      ]),
      m("Cena", "cena", [
        ["res_magra", 90],
        ["pasta", 280],
        ["ensalada", 250],
        ["aguacate", 50],
      ]),
    ],
  },
  {
    id: "D11",
    name: "Crecimiento ~3300",
    idealFor: "Superávit ligero, etapa de volumen limpio",
    kcal: 3332,
    meals: [
      m("Desayuno", "desayuno", [
        ["avena", 80],
        ["whey", 30],
        ["leche_descremada", 150],
        ["banano", 120],
        ["mani", 15],
      ]),
      m("Merienda", "merienda", [
        ["pan_integral", 90],
        ["huevo", 100],
        ["mango", 250],
        ["miel", 15],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["arroz", 320],
        ["frijoles", 100],
        ["maduro", 100],
        ["ensalada", 200],
        ["aceite", 5],
      ]),
      m("Pre/post-entreno", "post_entreno", [
        ["yogur_griego", 170],
        ["granola", 60],
        ["pina", 250],
      ]),
      m("Cena", "cena", [
        ["salmon", 110],
        ["papa", 450],
        ["vegetales", 200],
      ]),
    ],
  },
  {
    id: "D12",
    name: "Déficit agresivo ~1800",
    idealFor: "Bloque de 8 semanas",
    kcal: 1806,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 100],
        ["claras", 60],
        ["avena", 40],
        ["berries", 150],
      ]),
      m("Almuerzo", "almuerzo", [
        ["pollo", 100],
        ["papa", 350],
        ["vegetales", 250],
        ["aceite", 5],
      ]),
      m("Merienda", "merienda", [
        ["yogur_griego", 250],
        ["manzana", 150],
      ]),
      m("Cena", "cena", [
        ["tilapia", 110],
        ["arroz", 150],
        ["ensalada", 400],
        ["aguacate", 40],
      ]),
      m("Postre", "postre", [["sandia", 300]]),
    ],
  },
  {
    id: "D13",
    name: "Vegetariano (huevo y lácteos)",
    idealFor: "Sin carne ni pescado",
    kcal: 2226,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 100],
        ["claras", 60],
        ["tortilla_maiz", 60],
        ["frijoles", 80],
        ["papaya", 150],
      ]),
      m("Merienda", "merienda", [
        ["yogur_griego", 250],
        ["berries", 100],
        ["avena", 30],
      ]),
      m("Almuerzo", "almuerzo", [
        ["lentejas", 200],
        ["arroz", 150],
        ["queso_bajo", 30],
        ["ensalada", 250],
        ["aceite", 5],
      ]),
      m("Batido", "merienda", [
        ["whey", 30],
        ["leche_descremada", 150],
        ["banano", 120],
      ]),
      m("Cena", "cena", [
        ["tofu", 120],
        ["garbanzos", 100],
        ["papa", 200],
        ["vegetales", 200],
      ]),
    ],
    note: "La fibra sale muy alta por las legumbres; si hay gases, subir lentejas y garbanzos de forma gradual.",
  },
  {
    id: "D14",
    name: "Pescado y mariscos",
    idealFor: "Quien prefiere comida de mar",
    kcal: 2204,
    meals: [
      m("Desayuno", "desayuno", [
        ["huevo", 150],
        ["pan_integral", 90],
        ["pina", 200],
      ]),
      m("Almuerzo: ceviche + arroz", "almuerzo", [
        ["tilapia", 130],
        ["arroz", 250],
        ["ensalada", 200],
        ["aguacate", 50],
      ]),
      m("Merienda", "merienda", [
        ["whey", 30],
        ["banano", 120],
        ["avena", 40],
      ]),
      m("Cena", "cena", [
        ["camarones", 120],
        ["pasta", 250],
        ["vegetales", 200],
        ["aceite", 10],
      ]),
    ],
  },
  {
    id: "D15",
    name: "Presupuesto bajo",
    idealFor: "Alimentos baratos, sin suplementos",
    kcal: 2188,
    meals: [
      m("Desayuno", "desayuno", [
        ["avena", 70],
        ["leche_descremada", 250],
        ["banano", 120],
        ["huevo", 100],
      ]),
      m("Almuerzo", "almuerzo", [
        ["muslo_pollo", 110],
        ["arroz", 220],
        ["frijoles", 150],
        ["ensalada", 150],
      ]),
      m("Merienda", "merienda", [
        ["huevo", 100],
        ["tortilla_maiz", 60],
        ["leche_descremada", 250],
      ]),
      m("Cena", "cena", [
        ["atun", 100],
        ["arroz", 150],
        ["frijoles", 100],
        ["vegetales", 200],
      ]),
    ],
  },
  {
    id: "D16",
    name: "Sin cocinar",
    idealFor: "Todo comprado listo en el súper",
    kcal: 2029,
    meals: [
      m("Desayuno", "desayuno", [
        ["yogur_griego", 250],
        ["granola", 60],
        ["banano", 120],
      ]),
      m("Almuerzo: pollo rostizado sin piel", "almuerzo", [
        ["pollo", 110],
        ["pan_integral", 120],
        ["ensalada", 200],
        ["aguacate", 50],
      ]),
      m("Merienda", "merienda", [
        ["whey", 30],
        ["manzana", 150],
        ["mani", 15],
        ["banano", 120],
      ]),
      m("Cena: sándwich de atún y fruta", "cena", [
        ["atun", 100],
        ["pan_integral", 90],
        ["ensalada", 100],
        ["mango", 250],
      ]),
    ],
    note: "Ojo con la granola: elegir una con poca azúcar y pesarla.",
  },
  {
    id: "D17",
    name: "Fin de semana con brunch",
    idealFor: "Desayuno tardío",
    kcal: 2093,
    meals: [
      m("Brunch 10:00", "desayuno", [
        ["huevo", 150],
        ["pan_integral", 120],
        ["aguacate", 40],
        ["papaya", 200],
      ]),
      m("Merienda 14:00", "merienda", [
        ["whey", 30],
        ["leche_descremada", 250],
        ["banano", 120],
      ]),
      m("Cena temprana 18:00", "cena", [
        ["res_magra", 110],
        ["papa", 450],
        ["vegetales", 200],
        ["aceite", 5],
      ]),
      m("Antes de dormir", "merienda", [
        ["yogur_griego", 250],
        ["berries", 150],
        ["avena", 40],
        ["miel", 10],
      ]),
    ],
  },
];

export const TEMPLATE_BY_ID = new Map(DIET_TEMPLATES.map((t) => [t.id, t]));
