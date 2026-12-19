-- Evidencia: cada estudio respalda solo la parte que estudió (2026-12-19).
-- Generada por scripts/evidencia-ams.mjs: no editar a mano.
--
-- Antes, una fila de la Base científica con varias fuentes se le atribuía
-- entera a cada una: King 2022 (carbohidratos antes de entrenar) «respaldaba»
-- el texto de DIETFITS y de un metaanálisis de dietas cetogénicas. Ahora cada
-- parte cita su estudio en línea y cada referencia guarda solo la suya
-- (src/features/evidence/lib/claims.ts; prueba en claims.test.ts).
--
-- Solo actualiza resumen, puntos, texto y lugar de las 83 referencias que
-- ya creó 20261206000000 (el nivel y el tema no cambian). No crea filas ni
-- cambia columnas.

-- 1. ACSM (2026). Resistance Training Prescription for Muscle Function, Hypertrophy, and Physical Performance in He
update public.research_sources set
  summary = '~10 series es el punto de partida, no el techo (ACSM 2026).',
  key_points = array['Regla del creador «Máximo ~10 series por músculo a la semana; ~2 series por ejercicio»: se corrige. ~10 series es el punto de partida, no el techo (ACSM 2026).', 'Regla del creador «Cada músculo 2–3 veces por semana»: respaldada. Al menos 2 veces por semana (ACSM 2026; Schoenfeld 2016).', 'Regla del creador «3–4 días por semana, 45–60 min»: respaldada. Suficiente si se cumple el volumen; la constancia pesa más que el plan perfecto.', 'Regla del creador «Doble progresión y registro de cargas»: respaldada. Base de la sobrecarga progresiva.', 'Regla del creador «Sin drop sets, super sets ni intensificadores»: con matiz. No son necesarios; pueden ahorrar tiempo sin perder resultados.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '41843416' or lower(doi) = lower('10.1249/MSS.0000000000003897'));

-- 2. Jäger R y cols. (2017). ISSN Position Stand: protein and exercise. J Int Soc Sports Nutr 14:20.
update public.research_sources set
  summary = 'La ISSN recomienda 1,4–2,0 g/kg/día en personas activas y 2,3–3,1 g/kg en déficit para quienes entrenan fuerza (Jäger y cols., 2017). (Nivel A)',
  key_points = array['Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. La ISSN da 2,3–3,1 g/kg/día en déficit para quienes entrenan fuerza (Jäger 2017).']::text[],
  body = null,
  library_place = '§2 Proteína › Cantidad total'
where in_library and (pmid = '28642676' or lower(doi) = lower('10.1186/s12970-017-0177-8'));

-- 3. Kreider RB y cols. (2017). ISSN position stand: creatine. J Int Soc Sports Nutr 14:18.
update public.research_sources set
  summary = 'La postura de la ISSN (Kreider y cols., 2017) concluye que la creatina mejora el rendimiento de alta intensidad y las adaptaciones al entrenamiento. (Nivel A)',
  key_points = array['Regla del creador «Creatina 1 g por cada 10 kg (0,1 g/kg)»: respaldada. La ISSN usa 3–5 g/día de mantenimiento y la considera segura a largo plazo (Kreider 2017).']::text[],
  body = null,
  library_place = '§8 Suplementos › Creatina'
where in_library and (pmid = '28615996' or lower(doi) = lower('10.1186/s12970-017-0173-z'));

-- 4. Guest NS y cols. (2021). ISSN position stand: caffeine and exercise performance. J Int Soc Sports Nutr 18:1.
update public.research_sources set
  summary = 'La ISSN (Guest y cols., 2021) indica que 3–6 mg/kg mejoran el rendimiento en muchos estudios. Dosis muy altas (9 mg/kg) causan efectos secundarios sin más beneficio. (Nivel A)',
  key_points = array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. 3–6 mg/kg mejoran el rendimiento, igual que la ISSN (Guest 2021).']::text[],
  body = null,
  library_place = '§8 Suplementos › Cafeína'
where in_library and (pmid = '33388079' or lower(doi) = lower('10.1186/s12970-020-00383-4'));

-- 5. Maughan RJ y cols. (2018). IOC consensus statement: dietary supplements. Br J Sports Med 52:439.
update public.research_sources set
  summary = 'Pocos suplementos tienen buena evidencia: creatina, cafeína y, en casos concretos, proteína en polvo y vitamina D. El Comité Olímpico Internacional reconoce como bien respaldados solo la cafeína, la creatina, algunos amortiguadores de ácido y los nitratos (Maughan y cols., 2018). Todo lo demás es secundario a la dieta, el entrenamiento y el sueño.',
  key_points = array['Regla del creador «Testosterona, péptidos, nicotina, turkesterona»: se corrige. No son suplementos; solo con médico. Los casos de clientes que los usaron no muestran lo que logra el método solo.']::text[],
  body = null,
  library_place = '§8 Suplementos'
where in_library and (pmid = '29540367' or lower(doi) = lower('10.1136/bjsports-2018-099027'));

-- 6. Demay MB y cols. (2024). Vitamin D for the Prevention of Disease: Endocrine Society Guideline. J Clin Endocrin
update public.research_sources set
  summary = 'La guía de 2024 de la Endocrine Society (Demay y cols.) indica que los adultos sanos menores de 75 años no se benefician de tomar más de lo recomendado (600 UI/día). Tampoco recomienda medir la vitamina D de rutina. (Nivel A)',
  key_points = array['Regla del creador «Vitamina D 4 000–8 000 UI para todos»: se corrige. Adultos sanos <75 años: 600 UI/día. Dosis mayores solo con indicación médica; el máximo tolerable es 4 000 UI/día.']::text[],
  body = null,
  library_place = '§8 Suplementos › Vitamina D (corrección de seguridad)'
where in_library and (pmid = '38828931' or lower(doi) = lower('10.1210/clinem/dgae290'));

-- 7. Watson NF y cols. (2015). Recommended Amount of Sleep for a Healthy Adult (AASM/SRS). J Clin Sleep Med 11:591.
update public.research_sources set
  summary = 'Consenso de la AASM y la Sleep Research Society (Watson y cols., 2015): los adultos deben dormir 7 o más horas por noche de forma regular. Dormir menos se asocia a aumento de peso, diabetes, hipertensión, enfermedad cardiaca, depresión y mayor riesgo de muerte. (Nivel A)',
  key_points = array['Regla del creador «Dormir 7–9 h con horario constante»: respaldada. 7 h o más, horario regular.']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Cuánto dormir'
where in_library and (pmid = '25979105' or lower(doi) = lower('10.5664/jcsm.4758'));

-- 8. Bull FC y cols. (2020). WHO guidelines on physical activity and sedentary behaviour. Br J Sports Med 54:1451.
update public.research_sources set
  summary = '150–300 minutos por semana de actividad aeróbica moderada, o 75–150 minutos de actividad vigorosa, o una combinación. (Nivel A)',
  key_points = null,
  body = '§6 Cardio, entrenamiento concurrente y pasos › Mínimos de salud (OMS, 2020)
Ejercicios de fuerza para todos los grupos musculares grandes 2 o más días por semana. (Nivel A)',
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Mínimos de salud (OMS, 2020)'
where in_library and (pmid = '33239350' or lower(doi) = lower('10.1136/bjsports-2020-102955'));

-- 9. Meeusen R y cols. (2013). Overtraining syndrome: ECSS/ACSM consensus. Med Sci Sports Exerc 45:186.
update public.research_sources set
  summary = 'El consenso de la ECSS y el ACSM (Meeusen y cols., 2013) distingue tres niveles:',
  key_points = array['Regla del creador «Días de descanso: crecemos al recuperarnos»: con matiz. La recuperación es parte del proceso: sobrecarga sin recuperación suficiente lleva al sobreentrenamiento (Meeusen 2013).']::text[],
  body = null,
  library_place = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Sobreentrenamiento'
where in_library and (pmid = '23247672' or lower(doi) = lower('10.1249/MSS.0b013e318279a10a'));

-- 10. Sawka MN y cols. (2007). ACSM position stand: exercise and fluid replacement. Med Sci Sports Exerc 39:377.
update public.research_sources set
  summary = 'La postura del ACSM sobre reposición de líquidos (Sawka y cols., 2007) busca evitar perder más de 2 % del peso corporal por sudor durante el ejercicio. A partir de ahí el rendimiento puede empeorar. (Nivel A)',
  key_points = array['Regla del creador «La deshidratación quita 20 % de fuerza»: se corrige. El rendimiento cae con pérdidas ≥2 % del peso; la caída real es mucho menor que 20 %.']::text[],
  body = null,
  library_place = '§9 Hidratación, alcohol y estrés › Hidratación'
where in_library and (pmid = '17277604' or lower(doi) = lower('10.1249/mss.0b013e31802ca597'));

-- 11. USDA/HHS (2026). Dietary Guidelines for Americans 2025–2030 (resumen) y análisis de Harvard.
update public.research_sources set
  summary = 'Guía general de EE. UU. 2025–2030 · 1,2–1,6 g/kg · B',
  key_points = array['Regla del creador «Ultraprocesados y eat real food»: respaldada. La guía de EE. UU. 2025–2030 pide priorizar alimentos poco procesados (DGA 2025–2030).']::text[],
  body = '§2 Proteína › Cantidad total
La guía alimentaria oficial de EE. UU. 2025–2030 (publicada el 7 de enero de 2026) subió la meta a 1,2–1,6 g/kg. Ha recibido críticas por enfatizar la proteína animal, y la mayoría de la población ya cumple el mínimo.

§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas
Mantener la grasa saturada por debajo de ~10 % de las calorías: la guía de EE. UU. 2025–2030 conservó ese límite. (Nivel A)

§9 Hidratación, alcohol y estrés › Alcohol
La guía de EE. UU. 2025–2030 retiró sus recomendaciones numéricas sobre alcohol; organizaciones de salud como la OMS indican que menos es mejor.',
  library_place = '§2 Proteína'
where in_library and (url = 'https://www.dietaryguidelines.gov/');

-- 12. NIH Office of Dietary Supplements. Magnesium fact sheet.
update public.research_sources set
  summary = 'Máximo 350 mg/día en suplementos (sin contar comida).',
  key_points = array['Regla del creador «Magnesio 400–600 mg en suplemento»: se corrige. Máximo 350 mg/día en suplementos (sin contar comida).']::text[],
  body = null,
  library_place = null
where in_library and (url = 'https://ods.od.nih.gov/factsheets/Magnesium-HealthProfessional/');

-- 13. Bell L y cols. (2023). Integrating deloading into strength and physique sports (Delphi). Sports Med Open 9:87.
update public.research_sources set
  summary = 'Un consenso Delphi con entrenadores de fuerza y físico (Bell y cols., 2023) define la descarga como una reducción planificada del esfuerzo para recuperarse antes del siguiente ciclo. Se basa en opinión de expertos, no en ensayos. (Nivel C)',
  key_points = array['Regla del creador «Días de descanso: crecemos al recuperarnos»: con matiz. Si el rendimiento baja varias sesiones, reducir volumen o hacer una descarga (Bell 2023).']::text[],
  body = null,
  library_place = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Descargas (deload)'
where in_library and (pmid = '37730925' or lower(doi) = lower('10.1186/s40798-023-00633-0'));

-- 14. Murphy C, Koehler K (2022). Energy deficiency impairs resistance training gains in lean mass. Scand J Med Sci 
update public.research_sources set
  summary = 'Un metaanálisis con metarregresión (Murphy y Koehler, 2022) halló que un déficit de unas 500 kcal/día anula la ganancia de masa magra del entrenamiento, pero no la de fuerza. Recomienda evitar déficits mayores a 500 kcal/día si se quiere conservar músculo. (Nivel A)',
  key_points = array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. Un déficit de ~500 kcal/día ya anuló la ganancia de masa magra del entrenamiento, así que no pasarlo si se quiere ganar o conservar músculo (Murphy y Koehler 2022).', 'Regla del creador «Ante estancamiento, subir pasos antes que bajar comida»: respaldada. Un déficit de más de ~500 kcal/día anula la ganancia de masa magra (Murphy y Koehler 2022).', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)'
where in_library and (pmid = '34623696' or lower(doi) = lower('10.1111/sms.14075'));

-- 15. Garthe I y cols. (2011). Effect of two different weight-loss rates on body composition and strength. Int J Spo
update public.research_sources set
  summary = 'En atletas de élite, perder 0,7 % del peso por semana preservó mejor la masa magra y la fuerza que perder 1,4 % (Garthe y cols., 2011). El grupo lento perdió 31 % de su grasa frente a 21 % del grupo rápido. (Nivel B)',
  key_points = array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. En atletas, perder 0,7 % por semana conservó más masa magra que perder 1,4 % (Garthe 2011).', 'Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. Válido como fase corta, pero en atletas perder rápido conservó menos masa magra (Garthe 2011).', 'Regla del creador «Resultados de clientes (−10 kg en 6 semanas, etc.)»: sin evidencia. En atletas, perder 0,7 % por semana conservó más masa magra que 1,4 % (Garthe 2011).']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)'
where in_library and (pmid = '21558571' or lower(doi) = lower('10.1123/ijsnem.21.2.97'));

-- 16. Roth C y cols. (2022). Lean mass sparing during caloric restriction: role of training volume. Eur J Appl Physi
update public.research_sources set
  summary = 'Hacer 10 o más series semanales por grupo muscular durante el déficit se asocia a poca o ninguna pérdida de masa magra (Roth y cols., 2022). (Nivel B)',
  key_points = array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. Hacer 10 o más series semanales por músculo se asoció a poca o ninguna pérdida de masa magra (Roth 2022).']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Déficit (fase de pérdida de grasa)'
where in_library and (pmid = '35146569' or lower(doi) = lower('10.1007/s00421-022-04896-5'));

-- 17. Helms ER y cols. (2014). Evidence-based recommendations for natural bodybuilding contest preparation. J Int So
update public.research_sources set
  summary = 'Bajar 0,5–1 % del peso por semana para conservar el músculo (Helms 2014).',
  key_points = array['Regla del creador «Déficit de −500 kcal, ~0,5 kg por semana»: respaldada. Bajar 0,5–1 % del peso por semana para conservar el músculo (Helms 2014).', 'Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. 2,3–3,1 g por kilo de masa magra es la cifra de la revisión para culturistas naturales (Helms 2014).', 'Regla del creador «Grasas ~20 % y el resto en carbohidratos»: respaldada. Queda dentro del 15–30 % de las calorías en grasa que sugiere la revisión para culturistas naturales (Helms 2014).', 'Regla del creador «Resultados de clientes (−10 kg en 6 semanas, etc.)»: sin evidencia. Son casos individuales: lo realista es 0,5–1 % del peso por semana (Helms 2014).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '24864135' or lower(doi) = lower('10.1186/1550-2783-11-20'));

-- 18. Helms ER y cols. (2023). Effect of small and large energy surpluses. Sports Med Open 9:102.
update public.research_sources set
  summary = 'En levantadores entrenados, un superávit de 15 % no ganó más músculo que uno de 5 %. Solo aumentó la grasa más rápido (Helms y cols., 2023). (Nivel B)',
  key_points = array['Regla del creador «Superávit máx. ~200 kcal»: respaldada. Superávit pequeño (5–10 %): en levantadores entrenados, un superávit de 15 % no ganó más músculo que uno de 5 % y solo sumó grasa más rápido.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Superávit (fase de ganancia de músculo)'
where in_library and (pmid = '37914977' or lower(doi) = lower('10.1186/s40798-023-00651-y'));

-- 19. Peos JJ y cols. (2021). Continuous versus intermittent dieting: the ICECAP trial. Med Sci Sports Exerc 53:1685
update public.research_sources set
  summary = 'En el ensayo ICECAP, con adultos entrenados, alternar 3 semanas de déficit con 1 semana en mantenimiento dio la misma pérdida de grasa y la misma masa libre de grasa que la dieta continua (Peos y cols., 2021). Solo alarga el proceso. (Nivel B)',
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoraron la pérdida de grasa ni la masa libre de grasa (Peos 2021; Campbell 2023); en adultos entrenados bajaron el hambre (Peos 2021).']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Pausas en la dieta (diet breaks)'
where in_library and (pmid = '33587549' or lower(doi) = lower('10.1249/MSS.0000000000002636'));

-- 20. Campbell BI y cols. (2023). Intermittent diet breaks in resistance-trained females. J Hum Kinet.
update public.research_sources set
  summary = 'En personas entrenadas no mejoraron la pérdida de grasa ni la masa libre de grasa (Peos 2021; Campbell 2023); en mujeres entrenadas frenaron la desinhibición al comer (Campbell 2023).',
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. En personas entrenadas no mejoraron la pérdida de grasa ni la masa libre de grasa (Peos 2021; Campbell 2023); en mujeres entrenadas frenaron la desinhibición al comer (Campbell 2023).', 'En el artículo, Campbell BI es el autor sénior; la primera autora es Siedler MR.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '37181269' or lower(doi) = lower('10.5114/jhk/159960'));

-- 21. Byrne NM y cols. (2018). Intermittent energy restriction: MATADOR study. Int J Obes.
update public.research_sources set
  summary = 'El beneficio de MATADOR fue en hombres con obesidad (Byrne 2018).',
  key_points = array['Regla del creador «Diet breaks casi obligatorios en procesos largos»: con matiz. El beneficio de MATADOR fue en hombres con obesidad (Byrne 2018).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '28925405' or lower(doi) = lower('10.1038/ijo.2017.206'));

-- 22. Barakat C y cols. (2020). Body recomposition: can trained individuals build muscle and lose fat? Strength Cond
update public.research_sources set
  summary = 'Es posible, sobre todo en principiantes, personas que vuelven a entrenar o con más grasa corporal. En avanzados y delgados es lenta. Requiere proteína alta y entrenamiento progresivo (Barakat y cols., 2020). (Nivel B)',
  key_points = array['Regla del creador «Recomposición con mantenimiento (>14 % de grasa)»: respaldada. Posible también en entrenados, con proteína alta.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = '§1 Balance energético y composición corporal › Recomposición (perder grasa y ganar músculo a la vez)'
where in_library and (lower(doi) = lower('10.1519/ssc.0000000000000584'));

-- 23. Trexler ET y cols. (2014). Metabolic adaptation to weight loss. J Int Soc Sports Nutr 11:7.
update public.research_sources set
  summary = 'Ganar músculo y moverse más sí sube el gasto; el concepto de "techo" no está probado.',
  key_points = array['Regla del creador «Empujar el techo metabólico»: sin evidencia. Ganar músculo y moverse más sí sube el gasto; el concepto de "techo" no está probado.', 'Regla del creador «El metabolismo se adapta en déficit»: respaldada. Es real pero moderada; se compensa con pasos y ajustes.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '24571926' or lower(doi) = lower('10.1186/1550-2783-11-7'));

-- 24. Westerterp KR (2004). Diet induced thermogenesis. Nutr Metab 1:5.
update public.research_sources set
  summary = 'El efecto térmico de los alimentos es ~5–15 % del gasto diario; no existen "calorías negativas".',
  key_points = array['Regla del creador «Digerir lechuga gasta 50–70 % de sus calorías»: se corrige. El efecto térmico de los alimentos es ~5–15 % del gasto diario; no existen "calorías negativas".']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '15507147' or lower(doi) = lower('10.1186/1743-7075-1-5'));

-- 25. Ensayo de restricción continua vs intermitente, Coastal Carolina University (NCT06079658).
update public.research_sources set
  summary = 'La Base científica AMS la cita entre sus referencias (balance energético y fases).',
  key_points = array['La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (url = 'https://clinicaltrials.gov/study/NCT06079658');

-- 26. Morton RW y cols. (2018). Protein supplementation and resistance training: meta-analysis. Br J Sports Med 52:3
update public.research_sources set
  summary = 'En un metaanálisis de 49 estudios con 1 863 personas, la proteína aumentó la fuerza y la masa magra que da el entrenamiento. Por encima de unos 1,6 g/kg/día no hubo más ganancia (Morton y cols., 2018). El intervalo de confianza llega a ~2,2 g/kg, por eso se usa ese techo práctico. (Nivel A)',
  key_points = array['Regla del creador «Proteína 1,6 g/kg»: respaldada. Usar 1,6–2,2 g/kg: por encima de ~1,6 g/kg/día la proteína extra no sumó más masa libre de grasa (Morton 2018).', 'Regla del creador «1,6 g por kilo de masa muscular (un video)»: se corrige. La cifra de proteína de los estudios es por kilo de peso corporal.']::text[],
  body = null,
  library_place = '§2 Proteína › Cantidad total'
where in_library and (pmid = '28698222' or lower(doi) = lower('10.1136/bjsports-2017-097608'));

-- 27. Nunes EA y cols. (2022). Protein and lean mass: meta-analysis of 74 trials. J Cachexia Sarcopenia Muscle.
update public.research_sources set
  summary = 'En menores de 65 años que entrenan fuerza, 1,6 g/kg/día o más dio algo más de masa magra (Nunes 2022).',
  key_points = array['Regla del creador «Proteína 1,6 g/kg»: respaldada. En menores de 65 años que entrenan fuerza, 1,6 g/kg/día o más dio algo más de masa magra (Nunes 2022).', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '35187864' or lower(doi) = lower('10.1002/jcsm.12922'));

-- 28. Refalo MC, Trexler ET, Helms ER (2025). Dietary protein and fat-free mass in energy-restricted, resistance-tra
update public.research_sources set
  summary = 'En déficit, una metarregresión (Refalo, Trexler y Helms, 2025) encontró una relación lineal: más proteína, mejor retención de masa libre de grasa. El efecto fue más claro en hombres, en personas más delgadas y en dietas de más de 4 semanas. Los autores la califican de exploratoria. (Nivel B)',
  key_points = array['Regla del creador «Déficit agresivo de 8 semanas solo con ≤15–16 % de grasa»: con matiz. En déficit, más proteína se asoció a mejor retención de masa libre de grasa (Refalo 2025).', 'Regla del creador «Subir un poco la proteína en déficit agresivo»: respaldada. En déficit, más proteína se asoció a mejor retención de masa libre de grasa (Refalo 2025).']::text[],
  body = null,
  library_place = '§2 Proteína › Cantidad total'
where in_library and (lower(doi) = lower('10.1519/ssc.0000000000000888'));

-- 29. Schoenfeld BJ, Aragon AA (2018). How much protein can the body use in a single meal? J Int Soc Sports Nutr.
update public.research_sources set
  summary = 'Schoenfeld y Aragon (2018) proponen 0,4 g/kg por comida en al menos 4 comidas, y hasta 0,55 g/kg si se busca 2,2 g/kg al día. (Nivel B)',
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Buena forma de repartir la proteína: 0,4 g/kg por comida en al menos 4 comidas (Schoenfeld y Aragon 2018).']::text[],
  body = null,
  library_place = '§2 Proteína › Reparto en el día'
where in_library and (pmid = '29497353' or lower(doi) = lower('10.1186/s12970-018-0215-1'));

-- 30. Trommelen J y cols. (2023). The anabolic response to protein ingestion has no upper limit. Cell Rep Med 4:1013
update public.research_sources set
  summary = 'Un estudio de 2023 (Trommelen y cols.) mostró que 100 g de proteína en una sola toma producen una respuesta anabólica mayor y más larga (más de 12 h) que 25 g. El "límite de 30 g por comida" es un mito; repartir sigue siendo práctico, pero no obligatorio. (Nivel B)',
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. No existe un tope de 30–40 g por comida: 100 g dieron una síntesis mayor y más larga que 25 g (Trommelen 2023).']::text[],
  body = null,
  library_place = '§2 Proteína › Reparto en el día'
where in_library and (pmid = '38118410' or lower(doi) = lower('10.1016/j.xcrm.2023.101324'));

-- 31. Hevia-Larraín V y cols. (2021). High-protein plant-based vs omnivorous diet. Sports Med 51:1317.
update public.research_sources set
  summary = 'Con 1,6 g/kg/día, veganos y omnívoros ganaron la misma masa muscular y fuerza en 12 semanas (Hevia-Larraín y cols., 2021).',
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Fuente de la proteína'
where in_library and (pmid = '33599941' or lower(doi) = lower('10.1007/s40279-021-01434-9'));

-- 32. Monteyne AJ y cols. (2023). Vegan and omnivorous high protein diets support comparable hypertrophy. J Nutr 153
update public.research_sources set
  summary = 'Lo confirmó otro ensayo en 2023 con ~2 g/kg: veganos y omnívoros ganaron el mismo músculo (Monteyne y cols., 2023).',
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Fuente de la proteína'
where in_library and (pmid = '36822394' or lower(doi) = lower('10.1016/j.tjnut.2023.02.023'));

-- 33. Devries MC y cols. (2018). Kidney function and higher-protein diets: meta-analysis. J Nutr 148:1760.
update public.research_sources set
  summary = 'Un metaanálisis de 28 estudios (Devries y cols., 2018) concluyó que las dietas altas en proteína no dañan la función renal en adultos sanos. (Nivel A)',
  key_points = null,
  body = null,
  library_place = '§2 Proteína › Seguridad'
where in_library and (pmid = '30383278' or lower(doi) = lower('10.1093/jn/nxy197'));

-- 34. Schoenfeld BJ y cols. (2015). Meal frequency and body composition. Nutr Rev.
update public.research_sources set
  summary = 'Comer más veces no mejoró la composición corporal por sí solo (Schoenfeld 2015).',
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Comer más veces no mejoró la composición corporal por sí solo (Schoenfeld 2015).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '26024494' or lower(doi) = lower('10.1093/nutrit/nuu017'));

-- 35. Leidy HJ y cols. (2011). Meal frequency, appetite and glucose. J Nutr.
update public.research_sources set
  summary = 'Más de 3 comidas al día casi no cambia el apetito ni lo que se come (Leidy 2011).',
  key_points = array['Regla del creador «Al menos 4 comidas con >25 g de proteína»: con matiz. Más de 3 comidas al día casi no cambia el apetito ni lo que se come (Leidy 2011).', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '21123467' or lower(doi) = lower('10.3945/jn.109.114389'));

-- 36. Gardner CD y cols. (2018). Low-fat vs low-carbohydrate diet: DIETFITS randomized trial. JAMA 319:667.
update public.research_sources set
  summary = 'En adultos con sobrepeso, una dieta baja en grasa y una baja en carbohidratos (ambas saludables) dieron la misma pérdida de peso a 12 meses (ensayo DIETFITS, Gardner y cols., JAMA 2018). Ninguna fue superior. (Nivel A)',
  key_points = array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. En adultos con sobrepeso, una dieta baja en grasa y una baja en carbohidratos dieron la misma pérdida de peso a 12 meses (Gardner 2018).']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Carbohidratos y grasas'
where in_library and (pmid = '29466592' or lower(doi) = lower('10.1001/jama.2018.0245'));

-- 37. Vargas-Molina S y cols. (2022). Ketogenic diet in trained individuals.
update public.research_sources set
  summary = 'En personas entrenadas, la dieta cetogénica no cambió la masa libre de grasa frente a la dieta de control (Vargas-Molina 2022).',
  key_points = array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. En personas entrenadas, la dieta cetogénica no cambió la masa libre de grasa frente a la dieta de control (Vargas-Molina 2022).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '36231929' or lower(doi) = lower('10.3390/ijerph191912629'));

-- 38. Reynolds A y cols. (2019). Carbohydrate quality and human health. Lancet 393:434.
update public.research_sources set
  summary = 'Un conjunto de metaanálisis encargado por la OMS (Reynolds y cols., Lancet 2019) encontró la mayor reducción de riesgo con 25–29 g de fibra al día. Cada 8 g más al día redujo muertes y enfermedades crónicas entre 5 y 27 %. Comer más fibra también se asoció a menos peso y colesterol. (Nivel A)',
  key_points = array['Regla del creador «Fibra 15–20 g por 1000 kcal»: respaldada. El mayor beneficio aparece desde 25–29 g/día (Reynolds 2019).']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos'
where in_library and (pmid = '30638909' or lower(doi) = lower('10.1016/S0140-6736(18)31809-9'));

-- 39. Howarth NC y cols. (2001). Dietary fiber and weight regulation. Nutr Rev.
update public.research_sources set
  summary = '+14 g/día de fibra se asoció a ~10 % menos de ingesta.',
  key_points = array['Regla del creador «La fibra da saciedad (~400 kcal menos)»: respaldada. +14 g/día de fibra se asoció a ~10 % menos de ingesta.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '11396693' or lower(doi) = lower('10.1111/j.1753-4887.2001.tb07001.x'));

-- 40. Spencer CN y cols. (2021). Dietary fiber and response to immunotherapy. Science.
update public.research_sources set
  summary = 'La Base científica AMS la cita entre sus referencias (carbohidratos, fibra y horario de comidas).',
  key_points = array['La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '34941392' or lower(doi) = lower('10.1126/science.aaz7015'));

-- 41. Hall KD y cols. (2019). Ultra-processed diets cause excess calorie intake. Cell Metab 30:67.
update public.research_sources set
  summary = 'En un ensayo del NIH (Hall y cols., 2019), con la dieta ultraprocesada las personas comieron unas 500 kcal más al día y ganaron 0,9 kg en 2 semanas. Con la dieta sin procesar perdieron 0,9 kg. Ambas dietas ofrecían las mismas calorías, azúcar, grasa y fibra. (Nivel B)',
  key_points = array['Regla del creador «Ultraprocesados y eat real food»: respaldada. Basar la dieta en alimentos poco procesados facilita el déficit: con la dieta ultraprocesada se comieron ~500 kcal más al día (Hall 2019).']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Fibra y calidad de los alimentos'
where in_library and (pmid = '31105044' or lower(doi) = lower('10.1016/j.cmet.2019.05.008'));

-- 42. Liu D y cols. (2022). Calorie restriction with or without time-restricted eating. N Engl J Med 386:1495.
update public.research_sources set
  summary = 'En un ensayo de 12 meses con adultos con obesidad (Liu y cols., NEJM 2022), comer en una ventana de 8 horas más restricción calórica no fue mejor que solo la restricción calórica. No mejoró peso, grasa ni marcadores metabólicos. (Nivel A)',
  key_points = array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. En adultos con obesidad, comer en una ventana de 8 h más restricción calórica no fue mejor que solo la restricción (Liu 2022).']::text[],
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Horario de comidas y ayuno intermitente'
where in_library and (pmid = '35443107' or lower(doi) = lower('10.1056/NEJMoa2114833'));

-- 43. Lin S y cols. (2023). Time-restricted eating without calorie counting. Ann Intern Med 176:885.
update public.research_sources set
  summary = 'Otro ensayo de 12 meses con adultos con obesidad (Lin y cols., 2023) mostró lo mismo: la ventana de 8 horas funciona mejor que no hacer nada, pero no mejor que reducir calorías. (Nivel B)',
  key_points = null,
  body = null,
  library_place = '§3 Carbohidratos, grasas, fibra y horario de comidas › Horario de comidas y ayuno intermitente'
where in_library and (pmid = '37364268' or lower(doi) = lower('10.7326/M23-0052'));

-- 44. King A y cols. (2022). Carbohydrate before and during resistance exercise. Sports Med.
update public.research_sources set
  summary = 'Comer carbohidratos antes de entrenar aumenta el volumen de la sesión, sobre todo si dura más de 45 min o tras 8 h o más de ayuno (King 2022).',
  key_points = array['Regla del creador «Carbohidratos altos todos los días; nada de low carb»: con matiz. Comer carbohidratos antes de entrenar aumenta el volumen de la sesión, sobre todo si dura más de 45 min o tras 8 h o más de ayuno (King 2022).', 'Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer carbohidratos antes ayuda a rendir en sesiones de más de 45 min o tras un ayuno de 8 h o más (King 2022).', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '35809162' or lower(doi) = lower('10.1007/s40279-022-01716-w'));

-- 45. Dai Z y cols. (2024). Time-restricted eating plus exercise. Adv Nutr.
update public.research_sources set
  summary = 'Comer en una ventana horaria junto con ejercicio bajó algo más el peso y la grasa que el control con ejercicio (Dai 2024).',
  key_points = array['Regla del creador «Entrenar en ayunas destruye el progreso»: se corrige. Comer en una ventana horaria junto con ejercicio bajó algo más el peso y la grasa que el control con ejercicio (Dai 2024).', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '38897385' or lower(doi) = lower('10.1016/j.advnut.2024.100262'));

-- 46. de Ataide e Silva T y cols. (2013). Carbohydrate mouth rinse and performance. Nutrients.
update public.research_sources set
  summary = 'La Base científica AMS la cita entre sus referencias (carbohidratos, fibra y horario de comidas).',
  key_points = array['La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '24451304' or lower(doi) = lower('10.3390/nu6010001'));

-- 47. Fernández-Elías VE y cols. (2015). Glycogen and water storage. Eur J Appl Physiol.
update public.research_sources set
  summary = 'Explica subidas de peso al aumentar carbos.',
  key_points = array['Regla del creador «Cada g de carbohidrato guarda 3–4 g de agua»: respaldada. Explica subidas de peso al aumentar carbos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '25911631' or lower(doi) = lower('10.1007/s00421-015-3175-z'));

-- 48. Pelland JC y cols. (2026). The resistance training dose-response: weekly volume and frequency. Sports Med (pre
update public.research_sources set
  summary = 'La metarregresión más completa (Pelland y cols., Sports Medicine 2026; 35 estudios, 220 efectos) mostró que más series semanales dan más crecimiento, pero cada serie extra aporta menos. (Nivel A)',
  key_points = array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento, con rendimientos decrecientes (Pelland 2026; Schoenfeld 2017).', 'Regla del creador «Máximo ~10 series por músculo a la semana; ~2 series por ejercicio»: se corrige. Más series semanales siguen sumando crecimiento, con rendimientos decrecientes (Pelland 2026).', 'Regla del creador «1 serie 3 veces > 8 series en una sesión»: con matiz. Con el mismo volumen semanal la frecuencia cambia poco la hipertrofia (Pelland 2026).']::text[],
  body = '§4 Hipertrofia (ganar músculo) › Frecuencia
Con el mismo volumen semanal, la frecuencia apenas cambia la hipertrofia. Su utilidad es repartir el volumen para que cada sesión sea de calidad (Pelland y cols., 2026). (Nivel B)

§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza tiene rendimientos decrecientes muy rápidos con el volumen: pocas series directas por sesión dan casi todo el beneficio (Pelland y cols., 2026; Remmert y cols., 2025). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Volumen'
where in_library and (pmid = '41343037' or lower(doi) = lower('10.1007/s40279-025-02344-w'));

-- 49. Remmert JF y cols. (2025). Per-session volume and hypertrophy/strength. SportRxiv.
update public.research_sources set
  summary = 'Por sesión, la hipertrofia sigue mejorando hasta unas 11 series "fraccionadas" por músculo, con rendimientos decrecientes. Para fuerza, los rendimientos caen ya después de unas 2 series directas (Remmert y cols., 2025). (Nivel B)',
  key_points = array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. Por sesión la hipertrofia sigue mejorando hasta unas 11 series fraccionadas por músculo (Remmert 2025).']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza tiene rendimientos decrecientes muy rápidos con el volumen: pocas series directas por sesión dan casi todo el beneficio (Pelland y cols., 2026; Remmert y cols., 2025). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Volumen'
where in_library and (lower(doi) = lower('10.51224/srxiv.537'));

-- 50. Robinson ZP y cols. (2024). Proximity to failure, strength and hypertrophy: meta-regressions. Sports Med.
update public.research_sources set
  summary = 'Una serie de metarregresiones (Robinson y cols., Sports Medicine 2024; 55 estudios) encontró que acercarse al fallo sí mejora la hipertrofia, pero no cambia mucho la fuerza. (Nivel A)',
  key_points = array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. 0–2 RIR en hipertrofia: acercarse al fallo mejora la hipertrofia (Robinson 2024).', 'Regla del creador «Solo las ~5 últimas repeticiones son efectivas»: sin evidencia. Modelo teórico; la evidencia apoya acercarse al fallo, no contar "reps efectivas".']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
Llegar cerca del fallo casi no cambia la ganancia de fuerza (Robinson y cols., 2024).',
  library_place = '§4 Hipertrofia (ganar músculo) › Cercanía al fallo'
where in_library and (pmid = '38970765' or lower(doi) = lower('10.1007/s40279-024-02069-2'));

-- 51. Refalo MC y cols. (2023). Proximity-to-failure and hypertrophy: meta-analysis. Sports Med 53:649.
update public.research_sources set
  summary = 'Llegar al fallo total solo da una ventaja trivial frente a quedarse cerca (Refalo y cols., 2023).',
  key_points = array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. El fallo total es opcional: solo da una ventaja trivial (Refalo 2023).']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Cercanía al fallo'
where in_library and (pmid = '36334240' or lower(doi) = lower('10.1007/s40279-022-01784-y'));

-- 52. Refalo MC y cols. (2024). Training to failure vs repetitions-in-reserve in trained individuals. J Sports Sci 4
update public.research_sources set
  summary = 'En entrenados, ir al fallo o dejar 1–2 repeticiones en reserva dio la misma hipertrofia en 8 semanas (Refalo y cols., 2024), y el fallo genera más fatiga.',
  key_points = array['Regla del creador «Entrenar cerca del fallo; la intensidad es el pilar n.º 1»: respaldada. En entrenados, dejar 1–2 RIR dio la misma hipertrofia que el fallo, que da más fatiga (Refalo 2024).']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Cercanía al fallo'
where in_library and (pmid = '38393985' or lower(doi) = lower('10.1080/02640414.2024.2321021'));

-- 53. Schoenfeld BJ y cols. (2017). Low- vs high-load training: meta-analysis. J Strength Cond Res 31:3508.
update public.research_sources set
  summary = 'Con cargas bajas (≤60 % de 1RM) y altas (>60 %) se gana el mismo músculo si las series llegan cerca del fallo. La fuerza máxima mejora más con cargas altas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  key_points = array['Regla del creador «Rango 6–10 reps; nunca >12 en brazos»: con matiz. Funciona, pero 5–30 reps dan el mismo músculo cerca del fallo (Schoenfeld 2017; López 2021); las cargas altas son mejores para la fuerza máxima (Schoenfeld 2017; López 2021).']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza máxima (1RM) mejora más con cargas altas, por encima de ~60–80 % de 1RM, que con cargas bajas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Carga y rango de repeticiones'
where in_library and (pmid = '28834797' or lower(doi) = lower('10.1519/JSC.0000000000002200'));

-- 54. Lopez P y cols. (2021). Resistance training load effects: network meta-analysis. Med Sci Sports Exerc 53:1206.
update public.research_sources set
  summary = 'Con cargas bajas (≤60 % de 1RM) y altas (>60 %) se gana el mismo músculo si las series llegan cerca del fallo. La fuerza máxima mejora más con cargas altas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  key_points = array['Regla del creador «Rango 6–10 reps; nunca >12 en brazos»: con matiz. Funciona, pero 5–30 reps dan el mismo músculo cerca del fallo (Schoenfeld 2017; López 2021); las cargas altas son mejores para la fuerza máxima (Schoenfeld 2017; López 2021).']::text[],
  body = '§5 Fuerza, progresión, descargas y sobreentrenamiento › Fuerza máxima
La fuerza máxima (1RM) mejora más con cargas altas, por encima de ~60–80 % de 1RM, que con cargas bajas (Schoenfeld y cols., 2017; López y cols., 2021). (Nivel A)',
  library_place = '§4 Hipertrofia (ganar músculo) › Carga y rango de repeticiones'
where in_library and (pmid = '33433148' or lower(doi) = lower('10.1249/MSS.0000000000002585'));

-- 55. Schoenfeld BJ y cols. (2017). Weekly volume and hypertrophy. J Sports Sci.
update public.research_sources set
  summary = 'El volumen semanal sí importa: más series dan más crecimiento, con rendimientos decrecientes (Pelland 2026; Schoenfeld 2017).',
  key_points = array['Regla del creador «Volumen: importa la sesión, el semanal no significa nada»: se corrige. El volumen semanal sí importa: más series dan más crecimiento, con rendimientos decrecientes (Pelland 2026; Schoenfeld 2017).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '27433992' or lower(doi) = lower('10.1080/02640414.2016.1210197'));

-- 56. Schoenfeld BJ y cols. (2016). Training frequency and hypertrophy. Sports Med.
update public.research_sources set
  summary = 'En un metaanálisis anterior, 2 veces por semana superó a 1 con el mismo volumen, y 3 frente a 2 quedó sin resolver (Schoenfeld 2016).',
  key_points = array['Regla del creador «1 serie 3 veces > 8 series en una sesión»: con matiz. En un metaanálisis anterior, 2 veces por semana superó a 1 con el mismo volumen, y 3 frente a 2 quedó sin resolver (Schoenfeld 2016).', 'Regla del creador «Cada músculo 2–3 veces por semana»: respaldada. Al menos 2 veces por semana (ACSM 2026; Schoenfeld 2016).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '27102172' or lower(doi) = lower('10.1007/s40279-016-0543-8'));

-- 57. Schoenfeld BJ y cols. (2016). Rest interval 1 vs 3 minutes. J Strength Cond Res.
update public.research_sources set
  summary = 'En entrenados, 3 min de descanso superó a 1 min (Schoenfeld 2016).',
  key_points = array['Regla del creador «Descanso 3–5 min en compuestos; 40 s es perjudicial»: respaldada. En entrenados, 3 min de descanso superó a 1 min (Schoenfeld 2016).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '26605807' or lower(doi) = lower('10.1519/JSC.0000000000001272'));

-- 58. Singer A y cols. (2024). Inter-set rest interval and hypertrophy: Bayesian meta-analysis. Front Sports Act Liv
update public.research_sources set
  summary = 'Un metaanálisis bayesiano (Singer y cols., 2024) sugiere un beneficio pequeño con descansos de más de 60 segundos. Probablemente porque se mantiene el peso y las repeticiones en la siguiente serie. (Nivel B)',
  key_points = array['Regla del creador «Descanso 3–5 min en compuestos; 40 s es perjudicial»: respaldada. Más de 60 s da un beneficio pequeño en hipertrofia (Singer 2024).']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Descanso entre series'
where in_library and (pmid = '39205815' or lower(doi) = lower('10.3389/fspor.2024.1429789'));

-- 59. Wolf M y cols. (2023). Partial vs full range of motion: meta-analysis. Int J Strength Cond.
update public.research_sources set
  summary = 'El rango completo supera al parcial en general (Wolf y cols., 2023). Entrenar con el músculo estirado parece favorecer el crecimiento. (Nivel B)',
  key_points = array['Regla del creador «Elegir ejercicios por biomecánica y perfil de resistencia»: respaldada. Rango completo, que supera al parcial en general (Wolf 2023).']::text[],
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Rango de movimiento'
where in_library and (lower(doi) = lower('10.47206/ijsc.v3i1.182'));

-- 60. Wolf M y cols. (2025). Lengthened partials vs full ROM in trained individuals. PeerJ 13:e18904.
update public.research_sources set
  summary = 'En entrenados, las parciales en la posición estirada ("lengthened partials") dieron resultados similares al rango completo (Wolf y cols., 2025). Son una opción, no una obligación. (Nivel C)',
  key_points = null,
  body = null,
  library_place = '§4 Hipertrofia (ganar músculo) › Rango de movimiento'
where in_library and (pmid = '39959841' or lower(doi) = lower('10.7717/peerj.18904'));

-- 61. Kassiano W y cols. (2023). Range of motion and hypertrophy: systematic review. J Strength Cond Res 37:1135.
update public.research_sources set
  summary = 'Con énfasis en la posición estirada, donde varios músculos crecieron más (Kassiano 2023).',
  key_points = array['Regla del creador «Elegir ejercicios por biomecánica y perfil de resistencia»: respaldada. Con énfasis en la posición estirada, donde varios músculos crecieron más (Kassiano 2023).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '36662126' or lower(doi) = lower('10.1519/JSC.0000000000004415'));

-- 62. Schoenfeld BJ y cols. (2018). Mind-muscle connection and hypertrophy. Eur J Sport Sci.
update public.research_sources set
  summary = 'En aislamientos, enfocarse en el músculo aumentó la hipertrofia del bíceps; no hace falta "sentir" un ejercicio para que funcione.',
  key_points = array['Regla del creador «La conexión mente-músculo no existe»: se corrige. En aislamientos, enfocarse en el músculo aumentó la hipertrofia del bíceps; no hace falta "sentir" un ejercicio para que funcione.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '29533715' or lower(doi) = lower('10.1080/17461391.2018.1447020'));

-- 63. Grgic J y cols. (2019). Time of day and resistance training adaptations. Chronobiol Int 36:449.
update public.research_sources set
  summary = 'Entrenar en la mañana o en la tarde dio la misma ganancia de músculo y de fuerza (Grgic 2019).',
  key_points = array['Regla del creador «Entrenar a primera hora como no negociable»: sin evidencia. Entrenar en la mañana o en la tarde dio la misma ganancia de músculo y de fuerza (Grgic 2019).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '30704301' or lower(doi) = lower('10.1080/07420528.2019.1567524'));

-- 64. Bruggisser F y cols. (2023). Best time of day for strength and endurance training. Sports Med Open 9:34.
update public.research_sources set
  summary = 'Ninguna hora del día resultó mejor (Bruggisser 2023).',
  key_points = array['Regla del creador «Entrenar a primera hora como no negociable»: sin evidencia. Ninguna hora del día resultó mejor (Bruggisser 2023).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '37208462' or lower(doi) = lower('10.1186/s40798-023-00577-5'));

-- 65. Behm DG y cols. (2016). Acute effects of muscle stretching on performance. Appl Physiol Nutr Metab.
update public.research_sources set
  summary = 'El estiramiento estático baja ~3,7 % el rendimiento inmediato; con calentamiento dinámico después el efecto es mínimo.',
  key_points = array['Regla del creador «No estirar antes de pesas»: con matiz. El estiramiento estático baja ~3,7 % el rendimiento inmediato; con calentamiento dinámico después el efecto es mínimo.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '26642915' or lower(doi) = lower('10.1139/apnm-2015-0235'));

-- 66. Roberts LA y cols. (2015). Cold water immersion attenuates muscle gains. J Physiol.
update public.research_sources set
  summary = 'Evitar agua fría justo después de pesas si la meta es músculo.',
  key_points = array['Regla del creador «Baños de hielo frenan la hipertrofia»: respaldada. Evitar agua fría justo después de pesas si la meta es músculo.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '26174323' or lower(doi) = lower('10.1113/JP270570'));

-- 67. Schumann M y cols. (2022). Concurrent aerobic and strength training: meta-analysis. Sports Med 52:601.
update public.research_sources set
  summary = 'Un metaanálisis de 43 estudios (Schumann y cols., 2022) concluyó que combinar cardio y fuerza no reduce la hipertrofia ni la fuerza máxima. Solo puede frenar la fuerza explosiva, sobre todo si se hacen en la misma sesión. (Nivel A)',
  key_points = array['Regla del creador «El cardio no mata las ganancias»: respaldada. No reduce hipertrofia ni fuerza máxima; separarlo de las pesas.']::text[],
  body = null,
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Cardio y músculo (entrenamiento concurrente)'
where in_library and (pmid = '34757594' or lower(doi) = lower('10.1007/s40279-021-01587-7'));

-- 68. Lundberg TR y cols. (2022). Concurrent training and muscle fiber hypertrophy. Sports Med 52:2391.
update public.research_sources set
  summary = 'A nivel de fibra muscular puede haber una interferencia pequeña, mayor si el cardio es correr en lugar de bicicleta (Lundberg y cols., 2022). (Nivel B)',
  key_points = null,
  body = null,
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Cardio y músculo (entrenamiento concurrente)'
where in_library and (pmid = '35476184' or lower(doi) = lower('10.1007/s40279-022-01688-x'));

-- 69. Paluch AE y cols. (2022). Daily steps and all-cause mortality: 15 cohorts. Lancet Public Health 7:e219.
update public.research_sources set
  summary = 'Un metaanálisis de 15 cohortes internacionales (Paluch y cols., Lancet Public Health 2022) mostró que el riesgo de muerte baja hasta 8 000–10 000 pasos al día en menores de 60 años, y hasta 6 000–8 000 en mayores de 60. Es una asociación, no una prueba de causa. (Nivel B)',
  key_points = array['Regla del creador «Mínimo ~10 000 pasos»: con matiz. El beneficio en mortalidad llega a 8 000–10 000 (<60 años) y 6 000–8 000 (≥60); los 10 000 vienen de una campaña publicitaria.']::text[],
  body = null,
  library_place = '§6 Cardio, entrenamiento concurrente y pasos › Pasos diarios'
where in_library and (pmid = '35247352' or lower(doi) = lower('10.1016/S2468-2667(21)00302-9'));

-- 70. Nedeltcheva AV y cols. (2010). Insufficient sleep undermines dietary efforts to reduce adiposity. Ann Intern M
update public.research_sources set
  summary = 'En dieta, dormir 5,5 horas en vez de 8,5 dio la misma pérdida de peso, pero con mucha menos grasa y más masa magra perdida (Nedeltcheva y cols., 2010). (Nivel B)',
  key_points = array['Regla del creador «Dormir <7 h en déficit hace perder más músculo»: respaldada. Con el mismo déficit, dormir 5,5 h bajó 55 % la grasa perdida.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Sueño y músculo'
where in_library and (pmid = '20921542' or lower(doi) = lower('10.7326/0003-4819-153-7-201010050-00006'));

-- 71. Wang X y cols. (2018). Sleep restriction during caloric restriction. Sleep.
update public.research_sources set
  summary = 'Dormir menos entre semana redujo la grasa perdida aunque se durmiera más el fin de semana.',
  key_points = array['Regla del creador «Recuperar sueño el fin de semana no compensa»: respaldada. Dormir menos entre semana redujo la grasa perdida aunque se durmiera más el fin de semana.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '29438540' or lower(doi) = lower('10.1093/sleep/zsy027'));

-- 72. Lamon S y cols. (2021). Acute sleep deprivation and muscle protein synthesis. Physiol Rep 9:e14660.
update public.research_sources set
  summary = 'Una sola noche sin dormir redujo la síntesis de proteína muscular en 18 %, subió el cortisol en 21 % y bajó la testosterona en 24 % (Lamon y cols., 2021). (Nivel B)',
  key_points = array['Regla del creador «Dormir poco baja la testosterona»: respaldada. −24 % con 1 noche sin dormir (Lamon 2021).']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Sueño y músculo'
where in_library and (pmid = '33400856' or lower(doi) = lower('10.14814/phy2.14660'));

-- 73. Leproult R, Van Cauter E (2011). Sleep restriction and testosterone. JAMA.
update public.research_sources set
  summary = '~10–15 % menos con 1 semana a ~5 h (Leproult y Van Cauter 2011).',
  key_points = array['Regla del creador «Dormir poco baja la testosterona»: respaldada. ~10–15 % menos con 1 semana a ~5 h (Leproult y Van Cauter 2011).']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '21632481' or lower(doi) = lower('10.1001/jama.2011.710'));

-- 74. Gardiner C y cols. (2023). The effect of caffeine on subsequent sleep. Sleep Med Rev 69:101764.
update public.research_sources set
  summary = 'Un metaanálisis de 24 estudios (Gardiner y cols., 2023) encontró que la cafeína reduce el sueño total en 45 minutos y el sueño profundo en unos 11 minutos. (Nivel A)',
  key_points = array['Regla del creador «Cafeína 3–6 mg/kg antes de entrenar»: respaldada. Un café (~107 mg) debe tomarse al menos 8,8 h antes de dormir y un pre-entreno (~217 mg) al menos 13,2 h antes (Gardiner 2023).']::text[],
  body = null,
  library_place = '§7 Sueño y recuperación › Cafeína y sueño'
where in_library and (pmid = '36870101' or lower(doi) = lower('10.1016/j.smrv.2023.101764'));

-- 75. Gardiner CL y cols. (2025). Caffeine dose and timing before bedtime. Sleep.
update public.research_sources set
  summary = 'La Base científica AMS la cita entre sus referencias (sueño).',
  key_points = null,
  body = null,
  library_place = null
where in_library and (pmid = '39377163' or lower(doi) = lower('10.1093/sleep/zsae230'));

-- 76. Haghayegh S y cols. (2019). Warm bathing before bedtime and sleep. Sleep Med Rev.
update public.research_sources set
  summary = '40–42,5 °C mejora la calidad del sueño y acorta el tiempo para dormirse.',
  key_points = array['Regla del creador «Baño o ducha caliente 1–2 h antes de dormir»: respaldada. 40–42,5 °C mejora la calidad del sueño y acorta el tiempo para dormirse.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '31102877' or lower(doi) = lower('10.1016/j.smrv.2019.04.008'));

-- 77. Benton D y cols. (2022). Carbohydrate intake and sleep. Front Nutr.
update public.research_sources set
  summary = 'La revisión que él mismo muestra cuestiona ese mecanismo; cenar carbohidratos es aceptable, pero no por esa razón.',
  key_points = array['Regla del creador «Carbohidratos en la noche ayudan a dormir por la serotonina»: se corrige. La revisión que él mismo muestra cuestiona ese mecanismo; cenar carbohidratos es aceptable, pero no por esa razón.', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '36211524' or lower(doi) = lower('10.3389/fnut.2022.933898'));

-- 78. Cruz-Sanabria F y cols. (2024). Melatonin timing and efficacy. J Pineal Res.
update public.research_sources set
  summary = 'El momento de la toma predice el efecto; consultar si se usa a diario.',
  key_points = array['Regla del creador «Melatonina 0,5–3 mg, 2–3 h antes»: respaldada. El momento de la toma predice el efecto; consultar si se usa a diario.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '38888087' or lower(doi) = lower('10.1111/jpi.12985'));

-- 79. Pilz S y cols. (2011). Vitamin D and testosterone in men. Horm Metab Res.
update public.research_sources set
  summary = 'Solo en un estudio pequeño con hombres con déficit que bajaban de peso (Pilz 2011).',
  key_points = array['Regla del creador «Vitamina D sube la testosterona»: con matiz. Solo en un estudio pequeño con hombres con déficit que bajaban de peso (Pilz 2011).', 'La menciona el creador original en sus videos.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '21154195' or lower(doi) = lower('10.1055/s-0030-1269854'));

-- 80. Forrest KY, Stuhldreher WL (2011). Prevalence of vitamin D deficiency in US adults. Nutr Res.
update public.research_sources set
  summary = 'Dato de EE. UU. (41,6 %); varía por país y no justifica suplementar sin medir.',
  key_points = array['Regla del creador «40 % de los hombres tiene déficit de vitamina D»: con matiz. Dato de EE. UU. (41,6 %); varía por país y no justifica suplementar sin medir.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '21310306' or lower(doi) = lower('10.1016/j.nutres.2010.12.001'));

-- 81. Costello R y cols. (2023). Re-evaluation of the magnesium upper limit. Adv Nutr 14:973.
update public.research_sources set
  summary = 'La Base científica AMS la cita entre sus referencias (suplementos, hormonas, hidratación y alcohol).',
  key_points = null,
  body = null,
  library_place = null
where in_library and (pmid = '37487817' or lower(doi) = lower('10.1016/j.advnut.2023.06.008'));

-- 82. EFSA (2012). Safety of long-term omega-3 intake.
update public.research_sources set
  summary = 'Seguro hasta 5 g/día; sin beneficio demostrado para el físico.',
  key_points = array['Regla del creador «Omega 3: 3–4 g de EPA+DHA»: con matiz. Seguro hasta 5 g/día; sin beneficio demostrado para el físico.']::text[],
  body = null,
  library_place = null
where in_library and (pmid = '42016086' or lower(doi) = lower('10.2903/j.efsa.2012.2815'));

-- 83. Parr EB y cols. (2014). Alcohol impairs post-exercise myofibrillar protein synthesis. PLoS One 9:e88384.
update public.research_sources set
  summary = 'En un ensayo cruzado (Parr y cols., 2014), tomar alcohol después de entrenar redujo la síntesis de proteína muscular en 24 % aunque se tomara proteína, y en 37 % con carbohidratos. (Nivel B)',
  key_points = array['Regla del creador «Alcohol no aporta nada»: respaldada. Dosis altas tras entrenar bajan 24–37 % la síntesis muscular.']::text[],
  body = null,
  library_place = '§9 Hidratación, alcohol y estrés › Alcohol'
where in_library and (pmid = '24533082' or lower(doi) = lower('10.1371/journal.pone.0088384'));
