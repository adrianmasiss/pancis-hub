-- Fotos de los ejercicios del método (20261129000002), elegidas por el
-- usuario. Viven en public/images/ejercicios (las sirve la app, igual en
-- local y en producción).
--
-- - 116-118 no tienen animación en ninguna fuente: la foto es su imagen.
-- - 119: el GIF de exercises-dataset es el pushdown a una mano, no el
--   cruzado; el del usuario sí lo es y lo reemplaza.
-- - 120-123 conservan su animación en la ficha; la foto queda como
--   miniatura en listas y tarjetas.
update public.exercise_catalog set image_url = '/images/ejercicios/curl-bayesiano.jpg'
where id = '00000000-0000-4000-8000-000000000116';
update public.exercise_catalog set image_url = '/images/ejercicios/extension-katana.jpg'
where id = '00000000-0000-4000-8000-000000000117';
update public.exercise_catalog set image_url = '/images/ejercicios/sentadilla-pendulo.jpg'
where id = '00000000-0000-4000-8000-000000000118';
update public.exercise_catalog
set image_url = '/images/ejercicios/pushdown-cruzado.gif',
    gif_url = '/images/ejercicios/pushdown-cruzado.gif'
where id = '00000000-0000-4000-8000-000000000119';
update public.exercise_catalog set image_url = '/images/ejercicios/aperturas-inversas.jpg'
where id = '00000000-0000-4000-8000-000000000120';
update public.exercise_catalog set image_url = '/images/ejercicios/elevacion-lateral-maquina.jpg'
where id = '00000000-0000-4000-8000-000000000121';
update public.exercise_catalog set image_url = '/images/ejercicios/talones-sentado.jpg'
where id = '00000000-0000-4000-8000-000000000122';
update public.exercise_catalog set image_url = '/images/ejercicios/talones-de-pie.jpg'
where id = '00000000-0000-4000-8000-000000000123';
