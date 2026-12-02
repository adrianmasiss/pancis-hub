/** Las plantillas del PDF del plan (sin react-pdf: la usa la pantalla para elegir). */
export const PDF_TEMPLATES = [
  {
    id: "clasica",
    label: "Clásica",
    description: "Papel blanco y tablas por comida. Para leer y guardar.",
  },
  {
    id: "nocturna",
    label: "Nocturna",
    description:
      "El carbón de la app con tu color encendido. Para el teléfono.",
  },
  {
    id: "nevera",
    label: "Nevera",
    description: "Una hoja con tarjetas grandes. Para pegar en la cocina.",
  },
] as const;

export type PdfTemplateId = (typeof PDF_TEMPLATES)[number]["id"];
