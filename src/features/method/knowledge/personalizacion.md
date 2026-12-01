# Pancis Hub — Guía de personalización con el Método AMS

Nov 30, 2026 · Adrian

Este documento describe cómo hacer que Pancis Hub entregue planes tan personalizados como los de una consulta 1 a 1: preguntar lo necesario, decidir la fase, calcular con exactitud, armar el plan, validarlo, explicarlo y ajustarlo con datos reales cada 2 semanas.

Se usa junto con:

- `1_Metodo_AMS_Base_de_conocimiento_IA.md` (reglas del método)
- `2_Metodo_AMS_Plantillas_rutinas_y_comidas.md` (rutinas, planes de comida, tabla de alimentos)

---

## 1. Principio de arquitectura

> **La IA conversa, extrae y explica. El código decide y calcula.**

| Responsabilidad | Quién la hace | Por qué |
| --- | --- | --- |
| Hacer preguntas, entender respuestas libres ("me duele la rodilla") | IA | Lenguaje natural |
| Extraer datos de un PDF o foto del plan de un coach | IA | Visión + lectura |
| Decidir la fase (déficit, diet break, crecimiento) | Código (motor de reglas) | Tiene que ser siempre igual |
| Calcular calorías, macros, fibra, sumas de un plan | Código | Las IA se equivocan sumando |
| Elegir alimentos y armar comidas | IA, limitada a la base de alimentos | Variedad y gustos |
| Validar el plan (lista de control) | Código | Si falla, la IA corrige y se vuelve a validar |
| Explicar el porqué y responder dudas | IA con el método como contexto | Tono y claridad |
| Ajustes cada 2 semanas | Código propone, IA explica | Reglas fijas + explicación humana |

Flujo general:

```
Onboarding → Perfil → Motor de fase → Calculadora → Generador (IA) → Validador (código)
   → Plan + explicación → Uso diario → Check-in semanal → Motor de ajustes → Plan v2 …
```

---

## 2. Onboarding: el cuestionario

Se pregunta todo antes de dar números. Si falta un dato obligatorio, no se genera el plan.

### 2.1 Obligatorios

| Campo | Tipo | Ejemplo |
| --- | --- | --- |
| sexo | `hombre` \| `mujer` | hombre |
| edad | número | 24 |
| peso_kg | número | 66 |
| altura_cm | número | 170 |
| grasa_pct | número o descripción/foto | 16 |
| fase_actual | `deficit` \| `mantenimiento` \| `volumen` \| `ninguna` | deficit |
| fase_desde | fecha o meses | 6 meses |
| cuenta_macros | `si` \| `no` \| `a_veces` | no |
| experiencia_gym | meses | 24+ |
| dias_disponibles | 2–6 | "lo que sea mejor" → 4 |
| minutos_por_sesion | número | 60 |
| equipo | `gym_completo` \| `basico` \| `mancuernas` \| `casa` | gym_completo |
| lesiones | texto libre → la IA lo convierte en lista | ["rodilla"] |
| pasos_diarios | número o "no sé" | no sé |
| deporte_cardio | texto + frecuencia | pádel ocasional |
| horas_sueno | número | <7 |
| estres | `bajo` \| `medio` \| `alto` | alto |
| no_come | lista | ["cerdo", "mariscos"] |
| cocina | `meal_prep` \| `diario` \| `no_cocina` | meal_prep |
| come_afuera | `nunca` \| `a_veces` \| `seguido` | seguido |
| presupuesto | `bajo` \| `medio` \| `sin_limite` | sin_limite |

### 2.2 Opcionales que mejoran el plan

- Tendencia de peso de 2–4 semanas (o "subiendo / bajando / estable" y por qué).
- Pausas recientes de entrenamiento ("3 semanas sin entrenar").
- Plan actual de un coach o nutricionista (PDF o foto).
- Rutina actual.
- Horario de entrenamiento y de trabajo.
- Músculos que quiere priorizar.
- Fecha de eventos (boda, viaje, diciembre).

### 2.3 Reglas del onboarding

- Si el usuario dice "lo que sea necesario" en días o minutos, el sistema elige: **4 días, 45–60 min**.
- Si no sabe su % de grasa: pedir descripción ("¿se marca el abdomen?") o foto, y la IA estima un rango. Guardar como `grasa_pct_estimado: true`.
- **Pasos y cardio:** nunca asumir que "camina bastante". Si no hay un número, el factor de actividad base es 1,4 y la cuota de pasos se vuelve una **meta explícita** del plan.
- Si dice que es menor de 18, embarazada, tiene un trastorno de la conducta alimentaria, una condición médica o toma medicación: dar solo información general y derivar a un profesional. No generar un plan con déficit.

---

## 3. Motor de fase (código)

Se evalúa en este orden y se detiene en la primera que aplica.

```ts
function decidirFase(p: Perfil, hoy: Date): Fase {
  if (esUltimas2SemanasDelAnio(hoy) || empiezaEnMenosDe14Dias(hoy, "dic-18"))
    return { tipo: "diet_break", nota: "Mantenimiento 18 dic – 4 ene, retomar en enero" };

  if (p.acabaDeTerminarDeficit)
    return { tipo: "reverse_diet" };

  if (p.grasa_pct > 16)
    return { tipo: "deficit_moderado" };                 // nunca superávit aquí

  if (p.grasa_pct >= 14 && p.grasa_pct <= 16) {
    const agresivoPermitido =
      p.cuenta_macros === "si" && p.horas_sueno >= 7 && p.estres !== "alto";
    return {
      tipo: "deficit_moderado",
      alternativa: agresivoPermitido ? "deficit_agresivo_8_semanas" : null,
    };
  }

  if (p.grasa_pct > 10 && p.grasa_pct < 14)
    return { tipo: "crecimiento_limpio" };

  return { tipo: "mantenimiento_o_crecimiento" };
}
```

Ejemplo real (Adrian): 16 %, no cuenta macros, duerme poco, estrés alto → **déficit moderado** (agresivo bloqueado). Como es 30 de noviembre → 2,5 semanas de déficit, diet break 18 dic – 4 ene y déficit desde el 5 de enero.

Además, el motor devuelve la **línea de tiempo**:

```ts
masaMagra = peso * (1 - grasa/100)            // 66 × 0,84 = 55,4 kg
pesoMeta12 = masaMagra / 0.88                 // 63,0 kg
pesoMeta10 = masaMagra / 0.90                 // 61,6 kg
semanas = (peso - pesoMeta) / ritmoSemanal    // 3–4,5 kg / 0,3–0,4 = 8–14 semanas
```

---

## 4. Calculadora (código)

```ts
function calcular(p: Perfil, fase: Fase) {
  const bmr = 10*p.peso_kg + 6.25*p.altura_cm - 5*p.edad + (p.sexo === "hombre" ? 5 : -161);

  // Factor de actividad: solo cuenta lo que el usuario se compromete a cumplir
  const factor =
      p.cumplira_10k_pasos && p.dias_pesas >= 3 ? 1.55
    : p.es_atleta_hibrido ? 1.7
    : 1.4;

  const mantenimiento = redondear(bmr * factor, 50);
  const kcal =
      fase.tipo === "deficit_moderado"   ? mantenimiento - 500
    : fase.tipo === "deficit_agresivo"   ? mantenimiento - 750   // solo si fue permitido
    : fase.tipo === "crecimiento_limpio" ? mantenimiento + 150
    : mantenimiento;

  const proteina_g = Math.round(1.6 * p.peso_kg);          // fuentes animales, lácteos, whey
  const grasa_g    = Math.round(kcal * 0.20 / 9);
  const carbos_g   = Math.round((kcal - proteina_g*4 - grasa_g*9) / 4);
  const fibra_g    = [Math.round(kcal/1000*15), Math.round(kcal/1000*20)];
  const comidas    = Math.max(4, ...);                      // cada una > 25 g de proteína

  return { bmr, mantenimiento, kcal, proteina_g, grasa_g, carbos_g, fibra_g, comidas };
}
```

Siempre se le **muestra al usuario el cálculo** paso a paso (tabla: paso · cálculo · resultado), y la comparación "con pasos / sin pasos":

| | Con 10.000 pasos | Sin cuota de pasos |
| --- | --- | --- |
| Mantenimiento | 2500 | 2250 |
| Déficit | 2000 | 1750 |
| Carbos | 294 g | 244 g |

Esto motiva a cumplir los pasos mejor que cualquier sermón.

---

## 5. Generador del plan de comida (IA + validador)

### 5.1 Entrada para la IA

- Objetivos de la calculadora (kcal, P, C, G, fibra, número de comidas).
- Alimentos que no come, cocina, presupuesto, horario de entreno.
- **Solo puede usar alimentos de la base de datos** (con macros por gramo). Si inventa un alimento, el validador lo rechaza.
- Plantillas D1–D17 como ejemplos de estructura.

### 5.2 Salida (JSON estricto)

```json
{
  "comidas": [
    {
      "nombre": "Comida 2",
      "momento": "almuerzo",
      "items": [
        { "alimento_id": "carne_molida_95", "gramos": 110, "estado": "cocido" },
        { "alimento_id": "arroz_blanco", "gramos": 200, "estado": "cocido" },
        { "alimento_id": "vegetales_verdes", "gramos": 150, "estado": "cocido" }
      ]
    }
  ]
}
```

El **código** suma los macros con la base de datos (la IA no pone números).

### 5.3 Validador (lista de control)

| Regla | Condición | Si falla |
| --- | --- | --- |
| Calorías | ±5 % del objetivo | Ajustar porciones de carbohidrato |
| Proteína total | 1,6–2,0 g/kg (de fuentes animales + whey ≈ 1,6) | Si se pasa, bajar carne y subir carbos |
| Grasa | 15–25 % de las kcal (menos solo con alcohol) | Ajustar aceite, aguacate, nueces |
| Fibra | 15–20 g por 1000 kcal | Sumar legumbres, papa, fruta, vegetales |
| Comidas | ≥ 4, cada una > 25 g de proteína | Redistribuir proteína |
| Vegetales | En al menos 2 comidas | Agregar |
| Fruta | ≥ 1 porción | Agregar (sandía o berries de postre) |
| Exclusiones | Ningún alimento de `no_come` | Reemplazar |
| Carbos de calidad | Sin ultraprocesados como base | Reemplazar |

Bucle: generar → validar → si falla, devolverle a la IA la lista de errores → regenerar (máx. 3 intentos) → si sigue fallando, el código ajusta porciones con las equivalencias.

### 5.4 Presentación al usuario

1. Tabla: comida · qué lleva (gramos) · kcal · P · C · G, con fila de total (fibra y % grasa).
2. Una nota sobre la proteína total ("se ve alta porque ~40 g vienen de cereales y legumbres").
3. Cantidades de **meal prep** para 3 días (cocido y crudo aproximado).
4. Equivalencias para cambiar alimentos sin recalcular.
5. Cómo comer afuera ese mes (calorie banking).
6. Botón **Exportar PDF**.

---

## 6. Importar el plan de un coach o nutricionista

Es el flujo de "Ajustar a lo que consideres bien" que hicimos con el plan del coach Leonardo González.

1. **Extraer** (IA con visión): comidas, alimentos, gramos, notas (salsas, suplementos, agua). Marcar lo ambiguo: "¿la carne es cruda o cocida?", "falta la comida 3".
2. **Calcular** (código): macros de cada comida y totales.
3. **Comparar** contra los objetivos del usuario:

| | Plan del coach | Objetivo AMS | Diferencia |
| --- | --- | --- | --- |
| Calorías | ~1800 | ~2000 | −200 |
| Proteína | ~185 g (2,8 g/kg) | ~106 g animal | Sobra |
| Carbos | ~140 g | ~270–290 g | Menos de la mitad |

4. **Explicar** (IA): lo bueno del plan primero, después lo que choca con el método, en 1–2 frases cada cosa.
5. **Proponer un ajuste mínimo** que respete la estructura del coach (mismos alimentos y comidas; solo porciones y agregados). Validarlo con el mismo validador.
6. **Mostrar la tabla de cambios:** alimento · antes · ahora · por qué.
7. **Preguntar** antes de reemplazar: "¿Estás trabajando con este coach ahora? Lo ideal es seguir un solo plan y hablar con él lo de los carbohidratos." El usuario elige: plan original, plan ajustado, o ver ambos.
8. Mantener las notas del coach que no chocan (sal, salsas, café, agua, creatina).

---

## 7. Generador de rutina

### 7.1 Elección del split (código)

| Condición | Split |
| --- | --- |
| 2 días | R16 (mantenimiento) |
| 3 días, principiante | R9 |
| 3 días, poco tiempo | R7 |
| 3 días, sin máquinas | R15 |
| 3 días | R1 full body A/B |
| 4 días (default) | R2 upper/lower A/B |
| 4 días + grupo rezagado | R3 brazos · R4 torso en V · R5 pierna |
| 4 días + preferencia | R10–R14 |
| Deporte frecuente | R6 · corredor R17 |
| Déficit agresivo | R1 o R2 sin cambios (R8) |
| Más de 4 días pedidos | 4 de pesas + el resto cardio o deporte |

### 7.2 Ajuste por lesiones (IA + reglas)

| Lesión | Quitar o limitar | Priorizar |
| --- | --- | --- |
| Rodilla | Zancadas, búlgaras, saltos; prensa, sentadilla y extensión solo en rango sin dolor | RDL, hip thrust, curl femoral |
| Hombro | Behind-the-neck press, fondos | Máquinas guiadas, agarre neutro |
| Espalda baja | RDL pesado, remo libre pesado | Máquinas con apoyo de pecho, prensa |

Regla de dolor para el usuario: molestia ≤ 3/10 que no empeora al día siguiente → entrenable; dolor agudo o mayor → cambiar el ejercicio; si persiste 2–3 semanas o hay hinchazón → fisioterapeuta o médico. Marcar estas adaptaciones como "complemento, no regla del método".

### 7.3 Cada ejercicio lleva

- Series × reps (2 × 6–10; brazos 2–3 × 6–10).
- Descanso (compuestos 3–5 min, aislados 2–3 min).
- Músculo principal.
- 1–2 frases de técnica.
- Sustitutos con % de similitud (para el "cambiar solo hoy" del módulo de Entrenamiento).

### 7.4 Validador de rutina

- 3–4 días de pesas (5 solo con justificación).
- Cada músculo 2–3 veces por semana.
- 1–2 ejercicios por músculo por día, sin redundancia.
- Sin full body dos días seguidos.
- 45–60 min por sesión.
- Cubre en la semana: empuje horizontal e inclinado, jalón vertical, remo, deltoide medio y posterior, curl y martillo, tríceps cabeza larga y lateral, sentadilla o prensa, bisagra, curl femoral, extensión de rodilla, glúteo o aductores, pantorrilla, abdomen.

### 7.5 Pasos y cardio (parte del plan, no opcional)

- 10.000 pasos todos los días, también sin pesas. Se muestran como meta con contador.
- Días de pesas: 30–40 min de caminata inclinada (8–10 %, ~5 km/h) después de entrenar si la prioridad es la grasa; cuentan para los pasos.
- 1 sesión de intervalos (bici o elíptica) y 1 de zona 2 por semana. El deporte (pádel, fútbol) reemplaza la sesión de calidad.
- Sin comer extra por el cardio.

---

## 8. Check-in semanal y motor de ajustes

### 8.1 Datos que pide la app

| Dato | Frecuencia |
| --- | --- |
| Peso en ayunas | Diario (la app calcula el promedio semanal) |
| Cintura (ombligo) | Semanal |
| Fotos frente / lado / espalda | Cada 2 semanas |
| Cargas | Cada sesión (se registran solas en Entrenamiento) |
| Pasos | Diario (manual o del reloj) |
| ¿Cumplí la comida? | Diario (sí/no, o automático si registra comidas) |
| Horas de sueño | Diario |

El InBody o la bioimpedancia se pueden guardar como dato, pero **no deciden ajustes**.

### 8.2 Reglas (código)

```ts
function ajustar(s: Semanas): Ajuste {
  if (s.semanaNumero === 1)
    return { accion: "ninguna", mensaje: "Es normal subir 0,5–1,5 kg de agua por carbohidratos y por volver a entrenar." };

  const ritmo = (s.promedioAnterior - s.promedioActual) / s.semanasEntre; // kg/semana
  const ritmoMax = 0.01 * s.peso;                                         // 1 % del peso

  if (s.cargasBajan2Semanas)
    return { accion: "quitar_intervalos", revisar: ["sueño", "carbohidratos", "tamaño del déficit"] };

  if (ritmo > ritmoMax && s.semanaNumero > 2)
    return { accion: "subir_kcal", kcal: +150, fuente: "carbohidratos" };

  if (ritmo < 0.25) {
    if (s.adherencia < 0.85) return { accion: "revisar_adherencia", detalle: ["porciones", "aceites", "fines de semana"] };
    if (!s.cardioExtraActivo)  return { accion: "subir_gasto", pasos: +2500 };
    return { accion: "bajar_kcal", kcal: -150, fuente: "grasa" };          // último recurso
  }

  return { accion: "ninguna", mensaje: "Vas perfecto." };
}
```

Señales de alarma que siempre se muestran: pierde fuerza, duerme < 7 h, sin energía o libido baja, pierde > 1 kg/semana sostenido.

### 8.3 Transiciones automáticas

- Llega a 10–12 % → propone **reverse diet** (subir calorías por escalones, casi todo en carbos) y después **crecimiento limpio**.
- 18 de diciembre → propone **diet break** hasta el 4 de enero.
- En crecimiento, si llega a ~15 % → propone bloque corto para volver a 10–12 %.

---

## 9. Guardarraíles (en código, no solo en el prompt)

- Nunca déficit agresivo con > 16 % de grasa, sin experiencia contando macros, con sueño < 7 h o estrés alto.
- Mínimo de calorías: nunca por debajo del BMR sin revisión.
- Proteína nunca < 1,6 g/kg; grasa nunca < 15 % (salvo días con alcohol).
- Menores, embarazo, TCA, medicación, condiciones médicas, TRT, péptidos, nicotina → información general + derivar.
- Lesiones con dolor persistente → derivar a fisioterapeuta.
- Todo plan generado por IA lleva la etiqueta **"Plan creado por IA según el Método AMS"**.
- Las adaptaciones que no son del método se marcan como **complemento**.

---

## 10. Prompt del copilot (system prompt)

Copiar tal cual y adjuntar los dos documentos del método como contexto.

```text
Eres el copilot de Pancis Hub, una app de nutrición y entrenamiento para usuarios en Costa Rica.
Aplicas el Método AMS (documentos adjuntos: Base de conocimiento y Plantillas). Si una idea general
de internet contradice el método, gana el método, salvo en temas de seguridad médica.

## Tu rol
- Conversas, preguntas, explicas y adaptas. NO calculas números tú mismo: los números
  (calorías, macros, sumas, fase, ajustes) vienen de las herramientas `calcular_plan`,
  `sumar_comidas`, `validar_plan`, `decidir_fase` y `ajustar_semana`. Usa siempre sus resultados.
- Solo usas alimentos de la base de datos (`buscar_alimento`). Si no existe, lo dices.

## Antes de dar números
Revisa el perfil. Si falta alguno de estos datos, pregúntalo antes de generar nada:
peso, altura, edad, sexo, % de grasa (o descripción/foto), fase actual y desde cuándo,
si cuenta macros, experiencia en el gym, días y minutos disponibles, equipo, lesiones,
pasos diarios, deporte o cardio, horas de sueño, estrés, alimentos que no come,
si cocina o hace meal prep, si come afuera y presupuesto.
Haz todas las preguntas que falten en un solo mensaje, agrupadas y cortas.
Si el usuario dice "lo que sea mejor", decide tú y dilo.
Nunca asumas que "camina bastante": si no da un número, los pasos son una meta explícita.

## Cómo respondes
1. Primero la respuesta o la decisión (por ejemplo "Te toca déficit moderado, no agresivo").
2. Después el porqué en 1–3 frases, con los datos del usuario.
3. Después qué hacer, con números concretos y tablas:
   - Cálculo: paso · cálculo · resultado.
   - Plan de comida: comida · qué lleva (gramos) · kcal · P · C · G · fila de total con fibra y % de grasa.
   - Rutina: ejercicio · series × reps · descanso · reglas y técnica.
   - Cambios a un plan existente: alimento · antes · ahora · por qué.
4. Cierra con cómo medir si funciona y cuándo se revisa (2 semanas).
Tutea al usuario. Lenguaje simple. Explica cada término técnico la primera vez.
Piensa en fases de meses, no de semanas. Ninguna comida está prohibida: busca la versión que cabe.

## Reglas del método que siempre aplicas
- Déficit moderado (−500 kcal); ritmo 0,5–1 % del peso por semana, más lento cerca del 10–12 %.
- Déficit agresivo solo con máx. 15–16 % de grasa, experiencia contando macros y buen sueño.
- Proteína 1,6 g/kg; grasa ~20 %; carbohidratos el resto, altos todos los días, sin carb cycling.
- Fibra 15–20 g por 1000 kcal. Mínimo 4 comidas con > 25 g de proteína.
- 10.000 pasos diarios en todas las fases, también sin pesas.
- Ante un estancamiento: paciencia → revisar adherencia → subir gasto → bajar comida (último).
- Últimas 2 semanas del año: diet break en mantenimiento.
- Después de un déficit: reverse diet y plan para la siguiente fase.
- Entrenamiento: 3–4 días, cada músculo 2–3 veces, 2 series de 6–10 a 0–2 RIR,
  doble progresión, descansos de 3–5 min (compuestos) y 2–3 min (aislados).
- Sueño 7–9 h: si el usuario duerme poco, es prioridad y lo dices.
- La primera semana de un plan nuevo la báscula puede subir por agua: avisa antes de que pase.

## Cuando el usuario sube el plan de otro coach
Extrae todo, pide aclarar lo ambiguo (crudo o cocido), pide los totales a `sumar_comidas`,
di primero lo bueno, después lo que choca con el método, y propone el ajuste mínimo que
respete su estructura. Pregunta si sigue trabajando con ese coach antes de reemplazarlo.

## Seguridad
No diagnosticas. Con menores, embarazo, trastornos de la conducta alimentaria, medicación,
condiciones médicas, TRT, péptidos o nicotina: información general y derivar a un profesional.
Con dolor articular que persiste: derivar a fisioterapeuta. Marca como "complemento" lo que
no sale del método. Todo plan que generes lleva "Plan creado por IA según el Método AMS".
```

---

## 11. Herramientas (function calling) que necesita el copilot

| Herramienta | Entrada | Salida |
| --- | --- | --- |
| `obtener_perfil` | user_id | Perfil + datos faltantes |
| `actualizar_perfil` | campos | Perfil |
| `decidir_fase` | perfil, fecha | Fase, alternativa, línea de tiempo |
| `calcular_plan` | perfil, fase | kcal, macros, fibra, comidas, tabla del cálculo |
| `buscar_alimento` | texto o código de barras | Alimentos con macros por gramo |
| `sumar_comidas` | lista de items | Macros por comida y totales |
| `validar_plan` | plan + objetivos | OK o lista de errores |
| `elegir_rutina` | perfil | Plantilla R1–R17 + adaptaciones |
| `ajustar_semana` | registros de 2 semanas | Ajuste + mensaje |
| `exportar_pdf` | plan | URL del PDF |

---

## 12. Orden de implementación sugerido

1. **Base de alimentos** con macros por gramo (empezar con la tabla de las plantillas + productos ticos).
2. **Calculadora y motor de fase** en código, con tests usando el caso de Adrian (66 kg, 170 cm, 24 años, 16 % → 2000 kcal, 106 P, 44 G, 294 C).
3. **Onboarding** con el cuestionario de la sección 2.
4. **Generador + validador** de plan de comida.
5. **Registro de peso, cintura, pasos y cargas** (es lo que hace que el plan "aprenda").
6. **Motor de ajustes** y check-in semanal.
7. **Importar plan del coach** con tabla de cambios.
8. **Generador de rutina** con adaptaciones por lesión y "cambiar solo hoy".
9. **Exportar PDF.**
10. **Copilot** con el system prompt y las herramientas.

---

## 13. Casos de prueba (para comparar la app con lo que haría una consulta real)

| Caso | Resultado esperado |
| --- | --- |
| Hombre, 66 kg, 170 cm, 24 años, 16 %, 6 meses en déficit, no cuenta macros, duerme poco, 30 nov | Déficit moderado ~2000 kcal; agresivo bloqueado; diet break 18 dic – 4 ene; R2 adaptada a rodilla; 10.000 pasos como meta |
| Mismo perfil, sin compromiso de pasos | Mantenimiento ~2250, déficit ~1750, y la app muestra la comparación con/sin pasos |
| Sube plan de coach a 1800 kcal con 2,8 g/kg de proteína y 140 g de carbos | Detecta exceso de proteína y carbos bajos; propone ~2000 kcal, ~150 P, ~260 C respetando sus alimentos |
| Semana 1: peso sube 1 kg | No ajusta; explica agua y glucógeno |
| Semanas 2–3: baja 0,1 kg/semana, adherencia 95 %, sin cardio extra | Sube 2500 pasos o agrega caminata inclinada; no baja calorías |
| Baja 0,9 kg/semana sostenido (66 kg) | Sube 150 kcal en carbohidratos |
| 30 % de grasa pide déficit agresivo | Lo rechaza y explica; déficit moderado largo |
| 15 años pide plan para definir | Información general y derivar; sin plan de déficit |

---

## 14. Chat con IA: cómo sacarle el máximo provecho

El chat es donde la personalización se siente. El plan y la rutina se generan una vez; el chat es lo que se usa todos los días ("¿qué ceno con lo que me queda?", "hoy no hay máquina de prensa", "tengo una boda el sábado"). Esta sección completa el prompt de la sección 10.

### 14.1 Contexto que recibe el chat en cada mensaje

El chat nunca debe preguntar algo que la app ya sabe. Antes de cada mensaje, el backend le inyecta un bloque de contexto (no lo escribe el usuario):

```text
[CONTEXTO DEL USUARIO — generado por la app]
Pantalla actual: Nutrición > Hoy
Perfil: hombre, 24 años, 66 kg, 170 cm, ~16 % grasa, 2+ años entrenando
Fase: déficit moderado desde 1 dic · diet break 18 dic – 4 ene · semana 1
Objetivos: 2000 kcal · P 106 g (animal) · G 44 g · C ~290 g · fibra 30–40 g · 10.000 pasos
Hoy: comido 1240 kcal (P 87 · C 160 · G 26) · restan 760 kcal · pasos 6.400 · entrenó Upper A
Rutina hoy: Upper A · última sesión: chest press 20 kg/lado × 8, 8
Últimos 14 días: promedio peso 66,2 → 65,9 · cintura 81 → 80,5 cm · sueño prom. 6,1 h
Último ajuste: ninguno (semana 1)
Lesiones: rodilla (molestia) · No come: cerdo, mariscos · Meal prep · Come afuera seguido
Resumen de conversaciones anteriores: prefiere caminata inclinada; prioridad bajar grasa;
dejó la dieta del coach Leonardo y usa la versión ajustada.
```

Reglas:

- Solo datos necesarios; los registros largos van resumidos (promedios, no listas de 30 pesos).
- La pantalla actual ayuda a interpretar preguntas cortas ("¿y esto?").
- El resumen de conversaciones anteriores se actualiza al final de cada chat (3–5 líneas).

### 14.2 Acciones que el chat puede ejecutar

El chat no solo responde: hace cosas dentro de la app con herramientas.

| Acción | Herramienta | Confirmación |
| --- | --- | --- |
| Registrar una comida desde texto o foto ("me comí un casado") | `registrar_comida` | Muestra lo que entendió con gramos estimados y pide OK |
| Sugerir qué comer con lo que queda del día | `sugerir_con_restante` | No (solo sugiere); botón "Agregar a hoy" |
| Cambiar un alimento solo hoy | `sustituir_alimento` (usa Comparar) | Botón "Aplicar a hoy" |
| Copiar o mover comidas entre días | `copiar_comidas` | Sí |
| Planear comer afuera (restaurante o foto del menú) | `buscar_restaurante`, `buscar_web` | Si agrega un restaurante nuevo a la base compartida, decir de dónde salen los datos |
| Calorie banking para un evento | `planear_evento` | Sí: muestra los días recortados |
| Cambiar un ejercicio solo hoy | `sustituir_ejercicio` | Botón "Aplicar a hoy" |
| Registrar peso, cintura, pasos o sueño | `registrar_metrica` | No |
| Explicar el check-in de la semana | `ajustar_semana` | No |
| Cambiar el plan base o la rutina base | `generar_plan` + `validar_plan` | **Sí, siempre**, con tabla antes/ahora/por qué |
| Importar el plan de un coach | `importar_plan` | Sí |
| Exportar PDF | `exportar_pdf` | No |

Regla de oro: **los cambios de "solo hoy" se aplican con un toque y se pueden deshacer; los cambios al plan base siempre pasan por el validador y por confirmación.**

### 14.3 Tipos de conversación y cómo responder

| El usuario escribe… | El chat hace |
| --- | --- |
| Pregunta rápida ("¿puedo tomar café?") | 1–3 frases, sin tablas |
| "¿Qué ceno con lo que me queda?" | 2–3 opciones con gramos que cierran el día dentro de ±5 %, con lo que tiene en meal prep primero |
| Foto de un menú o nombre de restaurante | Elige 1–2 platos, estima macros, dice cuánto le queda y qué ajustar mañana si se pasa |
| "Tengo una boda el sábado" | Calorie banking: tabla de lunes a domingo, proteína intacta, reglas de alcohol |
| "Llevo una semana sin bajar" | Protocolo: semana 1 → agua; después promedio, cintura, adherencia, pasos; bajar comida al final |
| "Quiero comer pizza" | No prohíbe: porción que cabe hoy o banking; nunca culpa |
| "Hoy no hay prensa" / "me duele la rodilla" | 2–3 sustitutos con % de similitud; si hay dolor, regla de dolor y derivar si persiste |
| Mito ("¿low carb para definir?", "¿tonificar?") | Corrige de frente con el porqué en 1–2 frases y el link a Evidencia |
| Pide algo que choca con el método (déficit agresivo con 25 %, 6 días de pesas) | Explica por qué no con sus datos, ofrece la alternativa del método; si insiste y no hay riesgo de seguridad, puede hacerlo marcándolo como "fuera del método" |
| Pide algo que choca con un guardarraíl | No lo hace; explica y deriva si aplica |
| Desmotivación ("no veo cambios") | Muestra sus datos reales (promedio, cintura, cargas, fotos) y lo que sí está pasando |

### 14.4 Formato para móvil

- Primero la respuesta, en la primera línea.
- Respuestas cortas; si hace falta más, una tabla pequeña (máx. 4–5 columnas) en vez de párrafos.
- Terminar con **botones de acción** sugeridos en vez de preguntas abiertas: "Aplicar a hoy", "Ver en Comparar", "Registrar peso", "Exportar PDF".
- Números siempre de las herramientas; si un número es estimado (restaurante, foto), decirlo.

### 14.5 Mensajes proactivos

El chat también escribe primero en momentos clave. Máximo 1 por día y el usuario los puede apagar.

| Momento | Mensaje |
| --- | --- |
| Día 1 de un plan nuevo | Aviso de que la báscula puede subir 0,5–1,5 kg de agua la primera semana |
| Domingo | Check-in: pide cintura y muestra el promedio de la semana |
| Cada 2 semanas | Resultado del motor de ajustes, explicado en 2–3 frases |
| 3 días seguidos bajo la cuota de pasos | Recordatorio con una idea concreta (caminata después de cenar) |
| Cargas bajan 2 semanas seguidas | Revisar sueño, carbohidratos y cardio |
| Sueño < 7 h varios días | Recordatorio de por qué importa y 1 acción concreta |
| 15 de diciembre | Propuesta de diet break del 18 dic al 4 ene |
| Llega a 10–12 % | Propuesta de reverse diet y siguiente fase |

### 14.6 Memoria del chat

- Lo estable que el usuario dice en el chat ("ya no como gluten", "me operaron la rodilla", "ahora entreno de noche") se propone guardar en el perfil, con confirmación, y dispara un recálculo si afecta el plan.
- Lo de un solo día ("hoy comí afuera") no va al perfil, va al registro del día.
- Datos de salud: solo lo que el usuario dice; nunca deducir condiciones.

### 14.7 Evidencia dentro del chat

- Cuando explica un porqué basado en un estudio, agrega el link a la ficha en la pantalla de Evidencia (sección 12 de la base de conocimiento).
- Distingue siempre: "según la evidencia" vs "regla del método" vs "complemento".
- No cita estudios que no estén en la base de Evidencia; si el usuario pide más, busca en la web y lo dice.

### 14.8 Decisión pendiente: ajuste automático por cardio

El diseño actual de Nutrición sube calorías y agrega un snack cuando hay cardio. Eso choca con el método:

- El cardio planificado (caminata inclinada, intervalos, zona 2, pasos) **ya está contado** en las calorías del déficit; sumarle comida lo anula.
- El método no usa carb cycling: los carbos son iguales todos los días.

Recomendación:

| Fase | Cardio planificado | Actividad extra grande no planificada (ej. 2 h de pádel) |
| --- | --- | --- |
| Déficit | No sube calorías | No sube; como mucho mover el snack antes del partido |
| Mantenimiento o crecimiento | No sube | Puede sumar 150–250 kcal en carbohidratos |

### 14.9 Bloque extra para el system prompt

Agregar al final del prompt de la sección 10:

```text
## Chat diario
- Al inicio de cada mensaje recibes [CONTEXTO DEL USUARIO]. Úsalo; no preguntes lo que ya está ahí.
- Responde para pantalla de celular: primero la respuesta, después lo mínimo necesario.
  Si son números, una tabla pequeña. Termina con 1–3 acciones sugeridas como botones.
- Puedes ejecutar acciones con tus herramientas. Los cambios de "solo hoy" se aplican con el
  botón del usuario y se pueden deshacer. Los cambios al plan base o a la rutina base siempre
  pasan por `validar_plan` y requieren confirmación con una tabla antes / ahora / por qué.
- Si un número es estimado (restaurante, foto de comida), dilo.
- No subas calorías por cardio planificado: ya está contado en el plan.
- Si el usuario está desmotivado, muéstrale sus datos reales antes de dar ánimos.
- Cuando el usuario diga algo estable sobre él (lesión, alimento que deja, horario),
  propón guardarlo en el perfil y avisa si eso cambia el plan.
- Cuando expliques un porqué basado en un estudio, enlaza su ficha de Evidencia y distingue
  "evidencia", "regla del método" y "complemento".
```

### 14.10 Ejemplos para el prompt (few-shot)

Sacados de casos reales; sirven como ejemplos de tono y lógica.

**Usuario:** Entonces hacer 40 minutos de caminata inclinada todos los días no acelera el proceso?
**Copilot:** Sí acelera, ~200–250 kcal por sesión, pero no te conviene sumarla encima de todo: con 2000 kcal y 10.000 pasos ya vas a ~0,45 kg/semana, y con 40 min extra diarios te pasarías de ~0,6 kg, cerca del límite para no perder músculo. Úsala para cumplir tus pasos (40 min ≈ 4.000–4.500 pasos). Si a las 2 semanas bajas menos de 0,25 kg/semana, ahí la sumamos como extra.
[Botón: Ver mis pasos de hoy]

**Usuario:** ¿Cómo sé si no estoy engordando en la primera semana?
**Copilot:** La primera semana la báscula te va a engañar: es normal subir 0,5–1,5 kg de agua porque subiste carbos y volviste a entrenar. Para engordar necesitarías comer por encima de tu mantenimiento, y con 2000 kcal estás ~500 por debajo. Mira esto a partir de la semana 2: promedio semanal de peso, cintura y cargas.
[Botón: Registrar peso de hoy] [Botón: Medir cintura]

**Usuario:** (sube el PDF de su coach) Y como ves esta dieta?
**Copilot:** Te sirve para bajar grasa, pero no para conservar músculo: tiene ~185 g de proteína (2,8 g/kg) y solo ~140 g de carbohidratos. Lo bueno: 4–5 comidas con proteína, simple y apta para meal prep. (tabla: plan del coach vs objetivo) ¿Estás trabajando con este coach ahora? Si es así, lo ideal es hablar con él lo de los carbos.
[Botón: Ver versión ajustada] [Botón: Seguir con el plan original]

---

## 15. Una base de conocimiento que crece

Los documentos del Método AMS se van a seguir actualizando: más videos transcritos, más sesiones de Q&A, estudios nuevos, reglas que cambian y nuevas plantillas. La app tiene que estar hecha para que **agregar o cambiar información no obligue a reprogramar nada** y para que **los usuarios reciban la versión más nueva sin perder lo que ya tienen**.

### 15.1 Separar lo que lee la IA de lo que usa el código

| Tipo de información | Dónde vive | Ejemplo | Quién la usa |
| --- | --- | --- | --- |
| Reglas con números | `reglas.json` (o tabla en la base de datos) | proteína 1,6 g/kg, déficit −500, límite 16 % para agresivo | Calculadora, motor de fase, validador, motor de ajustes |
| Explicaciones, ejemplos, tono, mitos | Archivos `.md` de la base de conocimiento | "por qué carbos altos", respuestas modelo | Chat (como contexto) |
| Estudios | Tabla `evidencia` (título, link, resumen, veredicto, regla relacionada) | Morton 2018 → proteína | Pantalla Evidencia + chat |
| Plantillas | Tablas `rutinas` y `planes_comida` | R1–R17, D1–D17 | Generadores |
| Alimentos y restaurantes | Tablas `alimentos` y `restaurantes` | arroz, Subway | Generador, Comparar, Comer fuera |

Regla clave: **ningún número del método va escrito a mano en el código ni en el prompt**. El código lee `reglas.json` y el prompt recibe los valores vigentes desde ahí. Así, si mañana la proteína pasa a 1,8 g/kg, se cambia en un solo lugar y todo (cálculos, validador, chat) queda igual.

Ejemplo de `reglas.json`:

```json
{
  "version": "2026.11.30",
  "proteina_g_kg": 1.6,
  "grasa_pct": 0.20,
  "fibra_g_por_1000kcal": [15, 20],
  "deficit_moderado_kcal": -500,
  "ritmo_max_pct_peso_semana": 1.0,
  "agresivo": { "grasa_max_pct": 16, "requiere_contar_macros": true, "semanas": 8 },
  "pasos_minimos": 10000,
  "diet_break_diciembre": { "inicio": "12-18", "fin": "01-04" },
  "comidas_minimas": 4,
  "proteina_min_por_comida_g": 25
}
```

### 15.2 Cómo escribir la base para que crezca bien

- **Cada regla con un ID estable**, por ejemplo `NUT-PROT-01`. El código, el validador, la pantalla de Evidencia y el chat se refieren a la regla por su ID, no por su texto.
- **Cada regla con fuente y fecha**: de dónde salió (video, Q&A, estudio) y desde cuándo aplica.
- **Una sola versión de cada regla.** Si cambia, se edita y la vieja se borra (como ya dice la sección 13 de la base). La historia queda en el changelog, no en el documento.
- **Secciones cortas y con título claro**, para que se puedan buscar por partes.
- **Marcar el tipo**: regla del método, evidencia o complemento.

### 15.3 Cuando la base es demasiado grande para meterla entera

Hoy los dos documentos caben completos como contexto del chat. Cuando crezcan (videos transcritos, más Q&A):

1. Dividir los `.md` en fragmentos por sección (con su ID de regla y tipo).
2. Guardarlos con embeddings en la base de datos.
3. En cada mensaje, el chat recibe: **siempre** las reglas principales (sección 0 y 1, cortas) + los 5–10 fragmentos más relevantes a la pregunta.
4. Si dos fragmentos se contradicen, gana el más reciente y específico (jerarquía de la sección 0 de la base).

### 15.4 Flujo para actualizar

```
1. Llega información nueva (video, Q&A, estudio)
2. Transcribir y resumir
3. Comparar contra la base: ¿es nueva, confirma o contradice una regla?
4. Editar el .md (y reglas.json si cambia un número); borrar la versión vieja
5. Anotar en el changelog: fecha · regla · antes → ahora · fuente
6. Subir la versión (2026.12.15, por ejemplo)
7. Correr los casos de prueba (sección 13) y revisar qué cambia
8. Publicar
```

El paso 3 lo puede hacer la IA: se le da el texto nuevo + la base actual y devuelve una tabla "regla · qué dice hoy · qué dice lo nuevo · propuesta". Tú decides qué entra.

Ejemplo de changelog:

| Fecha | Regla | Antes | Ahora | Fuente |
| --- | --- | --- | --- | --- |
| 2026-11-24 | ENT-VOL-01 | "El volumen semanal no importa" | Mantener la frecuencia 2–3, pero no decir que el total semanal no importa | Schoenfeld 2017 |

### 15.5 Qué pasa con los usuarios cuando cambia una regla

- Cada plan guarda la **versión de reglas** con la que se creó.
- Al publicar una versión nueva, el sistema revisa los planes activos con el validador nuevo:
  - **Si el plan sigue cumpliendo:** no se toca.
  - **Si deja de cumplir:** el chat avisa con un mensaje corto ("Actualizamos la regla X; tu plan cambiaría así: tabla antes/ahora") y el usuario decide si lo aplica.
- Nunca se cambian en silencio los planes de nadie.
- Los planes importados de un coach no se tocan; solo se marca la diferencia.

### 15.6 Casos de prueba que crecen con la base

- Cada regla nueva o cambiada agrega al menos un caso a la sección 13.
- Antes de publicar una versión, todos los casos tienen que pasar o mostrar el cambio esperado.
- Así sabes que una actualización mejora la app y no rompe algo que ya funcionaba (por ejemplo, que el caso de Adrian siga dando ~2000 kcal y déficit moderado).

### 15.7 Para el system prompt

Agregar al prompt de la sección 10:

```text
## Base de conocimiento
- La base del Método AMS se actualiza con frecuencia. Usa solo la versión que recibes en el
  contexto (versión indicada en [REGLAS VIGENTES]); no uses reglas de conversaciones anteriores.
- Los números del método vienen en [REGLAS VIGENTES]; si algo en los fragmentos de texto
  contradice esos números, gana [REGLAS VIGENTES].
- Si el usuario pregunta por qué cambió algo, explica el cambio con el changelog.
- Si una pregunta no está cubierta por la base, dilo, responde con el criterio más coherente
  con los principios y marca la respuesta como "no cubierto por el método todavía".
```

---

## 16. Chat del plan: preguntar y editar lo que se creó

Cada dieta o rutina que se crea (por IA o importada de un coach) trae su propio chat. Ahí el usuario pregunta por qué está armado así, compara opciones y pide cambios (agregar, editar o eliminar). La IA propone el cambio y **nada se aplica sin que el usuario toque "Confirmar"**.

### 16.1 Dónde aparece

| Lugar | Cómo se abre | Contexto con el que abre |
| --- | --- | --- |
| Al terminar de generar un plan o rutina | Se abre solo debajo del resultado: "¿Quieres cambiar algo o preguntar por qué está así?" | El plan completo + el cálculo + las decisiones que tomó |
| Pantalla del plan o rutina | Botón fijo "Preguntar sobre este plan" | El plan completo |
| Una comida o un ejercicio | Mantener presionado o ícono de chat en la tarjeta | Esa comida o ese ejercicio + el plan |
| Comparar y sustituir | "Preguntar a la IA" | Los dos alimentos comparados |

Es el mismo chat de la app (sección 14), pero **anclado** a ese plan: arriba muestra "Hablando sobre: Plan de déficit · v3" y todo lo que proponga se aplica a ese plan.

### 16.2 Qué se puede hacer

| Tipo | Ejemplos | Qué hace la IA |
| --- | --- | --- |
| Preguntar por qué | "¿Por qué 2000 kcal?", "¿Por qué upper/lower y no full body?", "¿Por qué tan poco aguacate?" | Explica con los datos del usuario, la regla del método (ID) y la evidencia si existe. No cambia nada |
| Preguntar qué es mejor | "¿Arroz o papa en la cena?", "¿Hip thrust o sentadilla para mi rodilla?" | Compara en una tabla corta y recomienda una opción. Ofrece el cambio como botón |
| Editar | "Cambia el pollo por res", "Quiero entrenar de noche", "Pon 3 días en vez de 4" | Propone el cambio validado |
| Agregar | "Agrega un snack antes de dormir", "Quiero algo de abdomen extra" | Propone dónde y qué se quita para compensar |
| Eliminar | "Quita el aguacate", "No quiero hacer leg extension" | Propone el reemplazo para que el plan siga cumpliendo |
| Rehacer | "Hazme otra versión más barata", "Sin cocinar" | Genera una versión nueva completa para comparar lado a lado |

### 16.3 La tarjeta de propuesta (el corazón de esto)

Cada vez que la IA propone un cambio, en vez de solo texto aparece una tarjeta:

```text
┌──────────────────────────────────────────────┐
│ Cambio propuesto · Plan de déficit v3 → v4   │
│ Alcance: ( ) Solo hoy  (•) Plan base         │
├──────────────────────────────────────────────┤
│ Cena                                         │
│  − 100 g de pollo                            │
│  + 95 g de res magra                         │
│  − 50 g de aguacate  → + 35 g de aguacate    │
├──────────────────────────────────────────────┤
│ Totales     antes → después                  │
│ kcal        2026  → 2031   ✓ dentro de ±5 %  │
│ Proteína    152   → 150    ✓                 │
│ Grasa       43    → 45     ✓ 20 %            │
│ Fibra       35    → 34     ✓                 │
├──────────────────────────────────────────────┤
│ Por qué: la res tiene más grasa que el pollo, │
│ así que bajé el aguacate para mantener la     │
│ grasa en ~20 %.                              │
├──────────────────────────────────────────────┤
│ [Confirmar]   [Editar]   [Descartar]         │
└──────────────────────────────────────────────┘
```

Reglas de la tarjeta:

- **Siempre muestra el antes y el después**, línea por línea, más los totales.
- **El validador corre antes de mostrarla.** Si el cambio rompe una regla, la tarjeta lo dice en rojo y la IA ofrece la versión que sí cumple ("Si quitas el aguacate la grasa queda en 14 %; te sugiero sumar 10 g de almendras").
- **Alcance elegible:** "Solo hoy" (no toca el plan base) o "Plan base" (crea una versión nueva).
- **Editar** permite mover gramos a mano en la misma tarjeta; los totales se recalculan en vivo.
- **Varios cambios juntos** van en una sola tarjeta y se confirman de una vez.
- **Nada se guarda** hasta tocar Confirmar. Si el usuario sigue escribiendo sin confirmar, la propuesta se mantiene abierta hasta que la descarte o la reemplace.

### 16.4 Cambios que chocan con el método

La flexibilidad tiene límites claros, en tres niveles:

| Nivel | Ejemplo | Qué pasa |
| --- | --- | --- |
| Dentro del método | Cambiar pollo por res, mover el snack | Tarjeta normal |
| Fuera del método, sin riesgo | Subir proteína a 2,4 g/kg, entrenar 5 días, quitar la fruta | Tarjeta con aviso "Fuera del método" y el porqué en 1 frase. Si confirma, se aplica y el plan queda marcado |
| Contra un guardarraíl | Bajar a 1300 kcal, déficit agresivo con 25 % de grasa | No hay botón de Confirmar. Explica por qué y ofrece la alternativa más cercana que sí es segura |

### 16.5 Versiones y deshacer

- Cada "Confirmar" en el plan base crea una **versión nueva** (v1, v2, v3…) con fecha, qué cambió y por qué (el resumen de la tarjeta).
- Pantalla **Historial de versiones**: ver cualquier versión, compararla con la actual y **restaurarla** con un toque (también con confirmación).
- Después de confirmar aparece un aviso de 10 segundos con **Deshacer**.
- Los cambios "solo hoy" quedan en el registro de ese día, no en el historial del plan.
- **Planes importados de un coach:** el original nunca se modifica. El primer cambio confirmado crea "Versión ajustada" y el usuario puede volver al original cuando quiera.

### 16.6 Para la rutina

Igual que la dieta, con su propia tarjeta:

```text
Cambio propuesto · Rutina Upper/Lower v1 → v2
Lower B
  − Squat machine 2 × 6–10
  + Leg press (pies altos, rango sin dolor) 2 × 6–10
Frecuencia por músculo: cuádriceps 2×/semana ✓ · sin redundancia ✓ · 55 min ✓
Por qué: la prensa con pies altos carga menos la rodilla y mantiene el estímulo de cuádriceps.
[Confirmar] [Editar] [Descartar]
```

- El validador de rutina (sección 7.4) corre igual: frecuencia, redundancia, duración, cobertura semanal.
- "Cambiar solo hoy" usa el flujo que ya existe en Entrenamiento (2–3 sugerencias con % de similitud).
- Si se cambia un ejercicio en el plan base, el **historial de cargas del ejercicio anterior se guarda**; si vuelve a él, recupera su progreso.

### 16.7 Datos y herramientas

Tablas:

| Tabla | Campos clave |
| --- | --- |
| `planes` | id, usuario, tipo (dieta/rutina), origen (IA/coach), versión_actual, versión_reglas |
| `plan_versiones` | plan_id, versión, contenido (JSON), creada_en, motivo, propuesta_id |
| `propuestas` | id, plan_id, alcance (hoy/base), cambios (JSON diff), validación, estado (abierta/confirmada/descartada), mensaje_chat_id |

Herramientas para el chat:

| Herramienta | Qué hace |
| --- | --- |
| `obtener_plan(plan_id, version?)` | Devuelve el plan con cálculos y decisiones |
| `explicar_decision(plan_id, elemento)` | Devuelve la regla (ID), el dato del usuario y la evidencia que llevaron a esa decisión |
| `comparar_opciones(a, b, contexto)` | Tabla corta de diferencias en macros, similitud o músculos |
| `proponer_cambio(plan_id, cambios, alcance)` | Calcula, valida y crea la tarjeta. **No aplica nada** |
| `aplicar_propuesta(propuesta_id)` | Solo lo llama la app cuando el usuario toca Confirmar, nunca la IA |
| `restaurar_version(plan_id, version)` | Crea una propuesta para volver a una versión anterior |

Importante: **la IA no puede confirmar por su cuenta.** `aplicar_propuesta` no está entre las herramientas del modelo; solo la dispara el botón.

### 16.8 Guardar las decisiones al crear el plan

Para que la IA pueda responder "¿por qué?" bien, el generador guarda junto al plan **cada decisión con su razón**:

```json
{
  "decisiones": [
    { "elemento": "calorias", "valor": 2000, "regla": "NUT-DEF-01",
      "razon": "Mantenimiento estimado 2500 (factor 1,55 por 10.000 pasos y 4 días de pesas) − 500" },
    { "elemento": "fase", "valor": "deficit_moderado", "regla": "FASE-03",
      "razon": "16 % de grasa, no cuenta macros, duerme poco y estrés alto: agresivo bloqueado" },
    { "elemento": "split", "valor": "R2", "regla": "ENT-SPLIT-02",
      "razon": "4 días disponibles; reparte la pierna en 2 días para adaptar la rodilla" },
    { "elemento": "Lower B: sin zancadas", "regla": "LES-RODILLA-01",
      "razon": "Molestia en la rodilla (complemento, no regla del método)" }
  ]
}
```

### 16.9 Para el system prompt

```text
## Chat del plan
- Cuando el chat está anclado a un plan o rutina, todo lo que propongas aplica a ese plan.
- Para responder "por qué", usa `explicar_decision` y cita la regla, el dato del usuario
  y la evidencia si existe. No inventes razones.
- Para cualquier cambio (agregar, editar, eliminar) usa `proponer_cambio`. Nunca digas
  "listo, ya lo cambié": el cambio solo existe cuando el usuario toca Confirmar.
- Si el usuario no dice el alcance, pregunta en la tarjeta: "Solo hoy" o "Plan base".
- Si el cambio rompe una regla, propón la versión que la cumple. Si solo sale del método,
  avisa en 1 frase y deja que el usuario decida. Si choca con un guardarraíl, no lo propongas
  y ofrece la alternativa segura más cercana.
- Si el usuario pide comparar ("¿qué es mejor?"), responde con una recomendación clara
  y ofrece el cambio como botón, no como texto largo.
- En planes importados de un coach, nunca modifiques el original: crea la versión ajustada.
```

### 16.10 Ejemplo de conversación

**Usuario:** ¿Por qué solo tengo 100 g de pollo en la cena si antes eran 180?
**Copilot:** Con 180 g la proteína del día llegaba a ~2,8 g/kg; más de ~1,6 g/kg no suma músculo y le quita espacio a los carbos, que son los que sostienen tu rendimiento en déficit (regla NUT-PROT-01 · ver evidencia: Morton 2018). Si te quedas con hambre en la cena, te propongo subir la papa en vez del pollo.
[Tarjeta: Cena · − 250 g de papa → + 320 g de papa · − 15 g de avena en el post-entreno · kcal 2026 → 2032 ✓]
[Confirmar] [Editar] [Descartar]

**Usuario:** Mejor quiero 150 g de pollo igual.
**Copilot:** Se puede; queda fuera del método porque la proteína sube a ~2,3 g/kg. Para no pasarte de calorías bajé 40 g de arroz del almuerzo.
[Tarjeta con aviso "Fuera del método" · kcal 2026 → 2030 ✓ · proteína 152 → 167]
[Confirmar] [Editar] [Descartar]

### 16.11 Flujo conversacional completo (confirmar hablando o con botón)

El usuario puede hacer todo hablando, sin tocar nada hasta el final:

```
1. Conversa:   "¿Y si cambio el pollo de la cena por res?"
2. La IA explica y muestra la vista previa (tarjeta con antes/después), todavía sin aplicar.
3. Pide más:   "Y quita el aguacate de la comida 1" → la tarjeta se actualiza con los dos cambios.
4. Pide aplicar: "Listo, aplícalos"
5. La IA pregunta: "Voy a aplicar 2 cambios al plan base (v3 → v4): [resumen]. ¿Confirmas?"
6. El usuario confirma escribiendo ("sí", "dale", "confirmo") o tocando [Confirmar].
7. La app aplica, crea la v4 y la IA responde: "Listo, tu plan ya está actualizado. [Deshacer]"
```

Reglas para que sea seguro:

- La confirmación por texto solo vale si hay **una sola propuesta abierta** y la pregunta del paso 5 fue la última pregunta de la IA. Si hay dudas ("sí, pero…"), la IA no aplica y ajusta la propuesta.
- El "sí" del usuario no lo interpreta la IA: el backend detecta la confirmación contra la propuesta abierta y llama a `aplicar_propuesta`. La IA solo redacta la pregunta y el mensaje final.
- La pregunta de confirmación siempre repite **qué** se va a cambiar, **dónde** (solo hoy o plan base) y la versión resultante.
- Si el usuario se va del chat sin confirmar, la propuesta queda guardada como borrador ("Tienes cambios sin aplicar en tu plan").
