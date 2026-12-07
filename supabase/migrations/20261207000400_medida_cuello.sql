-- Paso 3 (especificación §3.2, pregunta 19, y §6.4 «medidas corporales»):
-- con cintura y cuello se estima el % de grasa de quien no lo sabe.
-- body_measurements ya tiene waist_cm; falta el cuello.
-- Solo AGREGA una columna nullable; no toca ninguna existente. La tabla ya
-- tiene RLS por usuario (20260719120006), que cubre la columna nueva.
alter table public.body_measurements
  add column neck_cm numeric(5, 1)
    check (neck_cm is null or (neck_cm >= 20 and neck_cm <= 70));

comment on column public.body_measurements.neck_cm is
  'Circunferencia del cuello en cm (especificación §3.2, pregunta 19). Con la cintura estima el % de grasa.';
