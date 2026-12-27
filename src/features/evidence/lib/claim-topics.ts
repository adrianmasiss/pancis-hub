import type { ClaimTopic } from "./claims";

/**
 * Tema (y población, si es particular) de cada estudio de la Base científica,
 * revisado a mano contra su título y su resumen en PubMed (dic 2026). La
 * prueba de la biblioteca (claims.test.ts) exige que cada parte atribuida a
 * un estudio hable de su tema y, si la población es particular, la diga.
 *
 * Las palabras se buscan en la regla (o el apartado) más la parte, en
 * minúsculas y sin tildes. La clave es el inicio de la referencia en la §12.
 * Un estudio nuevo en la biblioteca sin entrada aquí hace fallar la prueba:
 * hay que leer su resumen y escribir su tema antes de citarlo.
 */
const t = (tema: RegExp, poblacion?: RegExp): ClaimTopic => ({
  tema,
  poblacion,
});
/** Las dos palabras, en cualquier orden. */
const y = (a: string, b: string) => new RegExp(`^(?=.*(?:${a}))(?=.*(?:${b}))`);

export const CLAIM_TOPICS: Record<string, ClaimTopic> = {
  // Consensos y guías
  "ACSM (2026)": t(
    /series|volumen|veces|frecuencia|dias por semana|progres|cargas|drop|intensificador/,
  ),
  "Jäger R": t(/proteina/),
  "Thomas DT": t(/carbohidrat|grasa/, /deportista/),
  "Dahl WJ": t(/fibra/),
  "Kreider RB": t(/creatina/),
  "Guest NS": t(/cafeina/),
  "Maughan RJ": t(/suplement|creatina|cafeina|testosterona|peptido|hormona/),
  "Demay MB": t(/vitamina d/),
  "Watson NF": t(/dormir|sueno/),
  "Bull FC": t(/actividad|minutos|fuerza|ejercicio/),
  "Meeusen R": t(/sobreentren|recupera/),
  "Sawka MN": t(/deshidrat|liquido|sudor|hidrat/),
  "USDA/HHS": t(/guia/),
  "NIH Office": t(/magnesio/),
  "Bell L": t(/descarga|deload/),

  // Balance energético y fases
  "Murphy C": t(y("deficit", "masa magra|musculo")),
  "Garthe I": t(/peso por semana|perder|masa magra/, /atleta/),
  "Roth C": t(y("deficit", "series|volumen")),
  "Helms ER y cols. (2014)": t(
    /culturista|peso por semana|proteina|grasa|masa magra/,
  ),
  "Helms ER y cols. (2023)": t(/superavit/, /entrenad|levantador/),
  "Peos JJ": t(
    /diet break|pausa|intermitente|continua|mantenimiento/,
    /entrenad/,
  ),
  "Campbell BI": t(/diet break|pausa|intermitente/, /entrenad|mujeres/),
  "Byrne NM": t(/matador|intermitente|diet break/, /obesidad/),
  "Barakat C": t(/recomposicion/),
  "Trexler ET": t(/metabol|gasto/),
  "Westerterp KR": t(/termico|digerir/),
  "Ensayo de restricción": t(/restriccion|intermitente/),
  "Ribeiro AS": t(/bioimpedancia/, /mujeres mayores/),
  "Zhang Z": t(/bioimpedancia/),

  // Proteína
  "Morton RW": t(/proteina/),
  "Helms ER, Zinn C": t(/proteina|g por kilo/, /atletas delgados/),
  "Longland TM": t(/proteina|g\/kg/, /hombres jovenes/),
  "Nunes EA": t(/proteina/, /entrenan|fuerza/),
  "Refalo MC, Trexler": t(y("proteina", "deficit")),
  "Schoenfeld BJ, Aragon": t(y("proteina", "comida")),
  "Trommelen J": t(y("proteina", "comida|toma")),
  "Hevia-Larraín": t(/vegan|omnivor/),
  "Monteyne AJ": t(/fuente de la proteina|vegan|omnivor/),
  "Devries MC": t(/renal|rinon/),
  "Schoenfeld BJ y cols. (2015)": t(/comer mas veces|comidas/),
  "Leidy HJ": t(/comidas|apetito/),

  // Carbohidratos, fibra y horario
  "Gardner CD": t(/baja en grasa|baja en carbohidratos|low carb/, /sobrepeso/),
  "Vargas-Molina": t(/cetogenica|keto/, /entrenad/),
  "Schoenfeld BJ y cols. (2014)": t(/ayunas/, /mujeres/),
  "Moro T": t(/ventana|ayun/, /entrenados/),
  "Reynolds A": t(/fibra/),
  "Howarth NC": t(/fibra/),
  "Spencer CN": t(/fibra/),
  "Hall KD": t(/ultraprocesad|procesad/),
  "Liu D": t(/ventana|restriccion calorica|ayuno/, /obesidad/),
  "Lin S": t(/ventana|calorias/, /obesidad/),
  "King A": t(y("carbohidrat", "entren|sesion")),
  "Dai Z": t(y("ventana|horari|ayuno", "ejercicio|entren")),
  "de Ataide": t(/enjuague|carbohidrat/),
  "Fernández-Elías": t(/agua|glucogeno/),

  // Entrenamiento
  "Pelland JC": t(/series|volumen|frecuencia/),
  "Bickel CS": t(/tercio|noveno|dosis|mantener/, /jovenes|mayores/),
  "Remmert JF": t(/series|sesion|volumen/),
  "Robinson ZP": t(/fallo|rir|repeticiones/),
  "Refalo MC y cols. (2023)": t(/fallo/),
  "Refalo MC y cols. (2024)": t(/fallo|rir|reserva/, /entrenad/),
  "Schoenfeld BJ y cols. (2017). Low": t(/carga|reps|fuerza maxima/),
  "Lopez P": t(/carga|reps|fuerza maxima/),
  "Schoenfeld BJ y cols. (2017). Weekly": t(/volumen|series/),
  "Schoenfeld BJ y cols. (2016). Training frequency": t(/veces|frecuencia/),
  "Schoenfeld BJ y cols. (2016). Rest": t(/descanso/, /entrenad/),
  "Singer A": t(/descanso/),
  "Wolf M y cols. (2023)": t(/rango/),
  "Wolf M y cols. (2025)": t(/parciales|rango/, /entrenad/),
  "Kassiano W": t(/rango|estirad/),
  "Schoenfeld BJ y cols. (2018)": t(/mente|enfoc/),
  "Grgic J": t(/hora|manana|tarde/),
  "Bruggisser F": t(/hora/),
  "Behm DG": t(/estira/),
  "Roberts LA": t(/agua fria|hielo/),
  "Schumann M": t(/cardio|concurrente/),
  "Lundberg TR": t(/cardio|concurrente/),
  "Paluch AE": t(/pasos/),
  "Herrmann SD": t(/pasos|caminar|met/, /19 a 59/),

  // Sueño
  "Nedeltcheva AV": t(/dormir|sueno/),
  "Wang X": t(/dormir|sueno/),
  "Lamon S": t(/sin dormir|sueno|dormir/),
  "Leproult R": t(/dormir|sueno/),
  "Gardiner C y cols. (2023)": t(y("cafeina|cafe|pre-entreno", "dormir|sueno")),
  "Gardiner CL": t(y("cafeina", "dormir|sueno")),
  "Haghayegh S": t(/bano|ducha/),
  "Benton D": t(y("carbohidrat", "dormir|sueno")),
  "Cruz-Sanabria": t(/melatonina/),

  // Suplementos, hormonas, hidratación y alcohol
  "Pilz S": t(y("vitamina d", "testosterona"), /deficit/),
  "Forrest KY": t(/vitamina d/),
  "Costello R": t(/magnesio/),
  "Whittaker J": t(y("grasa", "testosterona"), /hombres/),
  "Lerchbaum E": t(y("vitamina d", "testosterona"), /hombres sanos/),
  EFSA: t(/omega/),
  "Parr EB": t(/alcohol/),
};
