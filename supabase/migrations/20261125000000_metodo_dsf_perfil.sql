-- Respuestas del cuestionario del Método DSF que personalizan la fase, los
-- objetivos y la rutina. Es jsonb porque el cuestionario va a crecer con el
-- documento del método, y ninguna de estas respuestas se consulta por SQL:
-- solo la lee el motor del metodo (src/features/method).
--
-- Forma (todas opcionales):
--   justFinishedDeficit  boolean  acaba de terminar un deficit (reverse diet)
--   tracksMacros         boolean  sabe contar macros (habilita agresivo 14-16 %)
--   sleepHours           number   horas de sueno habituales
--   stress               text     bajo | medio | alto
--   sessionMinutes       number   minutos por sesion de pesas
--   sport                text     ninguno | cardio | deporte | correr
--   lagging              text     ninguno | brazos | torso_v | pierna_gluteo
--   answeredAt           text     fecha ISO de la ultima vez que respondio
--   phaseAnsweredAt      text     fecha de las preguntas de fase (caducan)
--   notes                text     «Notas para la IA», con sus palabras
--   notesAnalysis        object   como las aplica el metodo (ver notes.ts)
alter table public.profiles
  add column if not exists method_profile jsonb not null default '{}'::jsonb;
