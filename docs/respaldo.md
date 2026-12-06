# Respaldo semanal

Cada domingo (03:00 en Costa Rica) GitHub Actions corre
`.github/workflows/respaldo-semanal.yml`:

1. `pg_dump` de la base de producción: esquemas `public` (la app), `auth`
   (cuentas y passkeys) y `storage` (metadatos de archivos).
2. Descarga los archivos de Storage que son tuyos (fotos de progreso,
   avatar, fotos de comida, InBody). Las fotos del catálogo de ejercicios no
   se respaldan: se pueden volver a bajar de su fuente.
3. Lo empaca y lo cifra con AES-256 (`openssl`, clave `RESPALDO_CLAVE`).
4. Lo guarda como artefacto del workflow 90 días: unos 12 respaldos.

También se puede correr a mano: GitHub › Actions › «Respaldo semanal» ›
Run workflow.

## Secretos (GitHub › Settings › Secrets and variables › Actions)

| Secreto                     | De dónde sale                                                                                                                                      |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_DB_URL`           | Supabase › Connect › **Session pooler** (puerto 5432), con la contraseña de la base                                                                |
| `SUPABASE_URL`              | `https://<proyecto>.supabase.co`                                                                                                                   |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase › Project Settings › API keys › service_role                                                                                              |
| `RESPALDO_CLAVE`            | La clave guardada en `~/.pancis-hub/respaldo-clave.txt`. **Sin ella el respaldo no se puede abrir**: guárdala también en tu gestor de contraseñas. |

GitHub Actions no tiene IPv6: por eso la URL es la del pooler y no la
conexión directa.

## Restaurar

1. Descarga el artefacto (Actions › la corrida › Artifacts) y descomprime
   el `.zip` que da GitHub.
2. Descifra y desempaca:

   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 \
     -in pancis-respaldo-AAAA-MM-DD.tar.gz.enc \
     -pass file:$HOME/.pancis-hub/respaldo-clave.txt | tar -xz
   ```

3. Mira qué trae: `cat pancis-respaldo-*/LEEME.txt` y
   `pg_restore --list pancis-respaldo-*/base.dump`.
4. Restaurar **una tabla** (lo normal: recuperar algo borrado), primero a
   una tabla aparte para comparar:

   ```bash
   pg_restore --data-only --table=food_logs -f food_logs.sql base.dump
   ```

5. Restaurar **todo** en un proyecto de Supabase nuevo (ya trae los
   esquemas `auth`, `storage` y `extensions`):

   ```bash
   pg_restore --no-owner --no-privileges --clean --if-exists \
     -d "$SUPABASE_DB_URL" base.dump
   ```

   y subir la carpeta `storage/<bucket>/…` a los buckets con el mismo
   nombre.

Probado en local (dic 2026): 58 tablas restauradas con los mismos
registros. Los únicos errores en una base vacía son esperados: el esquema
`public` ya existe y el índice de búsqueda pide el esquema `extensions`
(todo proyecto de Supabase lo tiene).
