-- Animaciones para 13 ejercicios que quedaron sin GIF (dic 2026).
--
-- De las 1.324 animaciones de hasaneyldrm/exercises-dataset (media © Gym
-- visual, enlazada al repo original en el mismo commit fijo que
-- 20261130000001), 66 no estaban asignadas. Se emparejaron por nombre contra
-- los 535 ejercicios sin GIF y se revisaron a mano: solo quedan los que son
-- el MISMO movimiento con el mismo equipo. Variantes (otro equipo, «reverse»,
-- con salto) se descartaron: una animación equivocada enseña mal el
-- ejercicio. Se escribe por id, igual en local y en producción, y solo si
-- sigue sin GIF.
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/3193-Vvwjz6N.gif' where id = '956cf129-ac75-476b-9612-69d1235595fc' and gif_url is null; -- glute-ham raise → Glute Ham Raise
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0628-O95afRA.gif' where id = 'bd935afe-cf13-4e95-9f13-70c364d18676' and gif_url is null; -- monster walk → Monster Walk
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0660-KZXAtKQ.gif' where id = '20a795eb-55a7-4421-836d-59f4a49bba4f' and gif_url is null; -- push-up close-grip off dumbbell → Close-Grip Push-Up off of a Dumbbell
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0851-0lQnxMZ.gif' where id = 'a22914c0-80fd-4f12-b9fb-9d7b5031017b' and gif_url is null; -- weighted sissy squat → Weighted Sissy Squat
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/1657-HDYiZcY.gif' where id = '7c145435-6ad8-427d-978f-d1482cf9bc5b' and gif_url is null; -- dumbbell cross body hammer curl v. 2 → Cross Body Hammer Curl
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0318-ae9UoXQ.gif' where id = '23a49f7f-ac30-4576-824f-e19100180f4e' and gif_url is null; -- dumbbell incline curl → Alternate Incline Dumbbell Curl
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0396-hxyTtWj.gif' where id = 'b726d5e6-d6ce-4d91-9150-8d13bbbf2d23' and gif_url is null; -- dumbbell seated lateral raise → Seated Side Lateral Raise
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0437-ainizkb.gif' where id = '83b1334a-f40b-43de-8b9c-6710d1762450' and gif_url is null; -- dumbbell upright row → Standing Dumbbell Upright Row
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/1623-8eqjhOl.gif' where id = '8ab9f142-8bef-4b83-82a9-a14cc7e79616' and gif_url is null; -- dumbbell palms in incline bench press → Incline Dumbbell Bench With Palms Facing In
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/2136-BqgCRif.gif' where id = 'ede389ef-f88f-484f-ab80-4bbf464683bb' and gif_url is null; -- dumbbell cuban press v. 2 → Cuban Press
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0313-slDvUAU.gif' where id = '61c99f5e-c94c-48f3-afda-bf7279d12a2a' and gif_url is null; -- dumbbell hammer curl → Hammer Curls
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/0343-zGSIWQi.gif' where id = '6555eed6-68ed-48c7-99be-11fa4c5dcb61' and gif_url is null; -- dumbbell lying one arm press → One Arm Dumbbell Bench Press
update public.exercise_catalog set gif_url = 'https://cdn.jsdelivr.net/gh/hasaneyldrm/exercises-dataset@7455efae41b330c265e7cd4b78dfa848e7ce5ebd/videos/1628-2kattbR.gif' where id = '9611e7fb-bf68-4e23-be81-afed5ae38760' and gif_url is null; -- ez barbell spider curl → Spider Curl
