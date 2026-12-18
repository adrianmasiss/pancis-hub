-- Rutina armada a mano con la guía del Método AMS (mejora 4 de entreno-mejoras).
--
-- Hasta ahora `workout_plans.origin` solo admitía 'coach' (importada) e 'ia'
-- (generada). Una rutina que la persona arma eligiendo cada ejercicio no es
-- ninguna de las dos: se guarda como 'manual'. Solo se amplía la lista de
-- valores permitidos; la columna, su valor por defecto y las filas existentes
-- no cambian.

alter table public.workout_plans
  drop constraint workout_plans_origin_check;

alter table public.workout_plans
  add constraint workout_plans_origin_check
    check (origin in ('coach', 'ia', 'manual'));

comment on column public.workout_plans.origin is
  'De dónde viene la rutina: coach (importada), ia (generada por el motor) o manual (armada por la persona con la guía del método; queda bajo su responsabilidad).';
