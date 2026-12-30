# Iteración 2 — correcciones críticas (30-dic-2026)

1. Migración 104: valores permitidos que no cabían en su columna (REBA, RULA, documentos de contratistas, canal directo de derechos del titular LOPDP).
2. Caché de sesión: se invalida tras cada cambio de `auth_epoch`. El frontend cierra la sesión tras cambiar la contraseña.
3. Contraseña temporal: la creación y el reseteo por superadmin marcan `requiere_cambio_password`; el backend responde 403 `CAMBIO_PASSWORD_REQUERIDO` hasta cambiarla.

## Despliegue
1. Neon (producción): ejecutar `src/db/migration_104_ampliar_varchar_valores_permitidos.sql`.
2. Codespace: reemplazar archivos, `git add -A`, commit y push a `main`.
3. Publicar el frontend.

## Pendiente
- El paso SCA del CI falla (body-parser, node-forge).
- Las contraseñas temporales ya emitidas antes de este cambio no quedan marcadas.
- `registrar-usuario-interno` sigue sin forzar cambio (decisión del propietario).
