/**
 * JSON Schema (draft 2020-12) del dataset unificado y un validador mínimo
 * para el subconjunto que usa (type, properties, required,
 * additionalProperties, items, enum, minLength, uniqueItems). Sin
 * dependencias: el esquema se escribe a output/exercises.schema.json y
 * cualquier validador estándar (ajv, etc.) lo puede usar también.
 */

type Schema = {
  type?: "object" | "array" | "string";
  properties?: Record<string, Schema>;
  required?: string[];
  additionalProperties?: boolean;
  items?: Schema;
  enum?: string[];
  minLength?: number;
  uniqueItems?: boolean;
  format?: string;
  description?: string;
  $schema?: string;
  $id?: string;
  title?: string;
};

const str: Schema = { type: "string", minLength: 1 };
const strList: Schema = { type: "array", items: str, uniqueItems: true };
const steps: Schema = { type: "array", items: str };

const exercise: Schema = {
  type: "object",
  additionalProperties: false,
  required: [
    "id", "name", "category", "equipment", "primaryMuscles",
    "secondaryMuscles", "instructions", "media", "sources",
  ],
  properties: {
    id: { ...str, description: "Slug estable a partir del nombre en inglés" },
    name: {
      type: "object",
      additionalProperties: false,
      required: ["en"],
      properties: { en: str, es: str },
    },
    category: str,
    bodyPart: str,
    equipment: { ...str, description: "Vocabulario de scripts/vocab.ts" },
    primaryMuscles: strList,
    secondaryMuscles: strList,
    level: { type: "string", enum: ["beginner", "intermediate", "expert"] },
    force: { type: "string", enum: ["push", "pull", "static"] },
    mechanic: { type: "string", enum: ["compound", "isolation"] },
    instructions: {
      type: "object",
      additionalProperties: false,
      required: ["en"],
      properties: { en: steps, es: steps },
    },
    media: {
      type: "object",
      additionalProperties: false,
      required: ["images"],
      properties: {
        gif: str,
        thumbnail: str,
        attribution: {
          ...str,
          description: "Crédito que exige la media de hasaneyldrm (© Gym visual)",
        },
        images: { type: "array", items: str },
      },
    },
    sources: {
      type: "object",
      additionalProperties: false,
      properties: { hasaneyldrm: str, yuhonas: str },
    },
  },
};

export const SCHEMA: Schema = {
  $schema: "https://json-schema.org/draft/2020-12/schema",
  $id: "exercises.schema.json",
  title: "Dataset unificado de ejercicios",
  type: "array",
  items: exercise,
};

function check(value: unknown, schema: Schema, path: string, errors: string[]) {
  if (schema.type === "object") {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      errors.push(`${path}: debe ser objeto`);
      return;
    }
    const obj = value as Record<string, unknown>;
    for (const k of schema.required ?? [])
      if (obj[k] === undefined) errors.push(`${path}.${k}: falta`);
    for (const [k, v] of Object.entries(obj)) {
      const sub = schema.properties?.[k];
      if (!sub) {
        if (schema.additionalProperties === false) errors.push(`${path}.${k}: no permitido`);
        continue;
      }
      check(v, sub, `${path}.${k}`, errors);
    }
  } else if (schema.type === "array") {
    if (!Array.isArray(value)) {
      errors.push(`${path}: debe ser arreglo`);
      return;
    }
    if (schema.uniqueItems && new Set(value.map((v) => JSON.stringify(v))).size !== value.length)
      errors.push(`${path}: elementos repetidos`);
    if (schema.items) value.forEach((v, i) => check(v, schema.items!, `${path}[${i}]`, errors));
  } else if (schema.type === "string") {
    if (typeof value !== "string") errors.push(`${path}: debe ser texto`);
    else {
      if (schema.minLength && value.length < schema.minLength) errors.push(`${path}: vacío`);
      if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: «${value}» fuera de ${schema.enum.join("|")}`);
    }
  }
}

/** Errores de validación; vacío si todo cumple. Exige ids únicos. */
export function validate(data: unknown): string[] {
  const errors: string[] = [];
  check(data, SCHEMA, "$", errors);
  if (Array.isArray(data)) {
    const ids = data.map((e) => (e as { id?: string }).id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dup.length) errors.push(`ids repetidos: ${[...new Set(dup)].slice(0, 10).join(", ")}`);
  }
  return errors;
}
