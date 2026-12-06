-- 07_seguridad_auditoria.sql
-- Protección de los registros de auditoría

BEGIN;

-- Ejecutar la función con los permisos de su propietario
ALTER FUNCTION public.fn_registrar_auditoria()
SECURITY DEFINER;

-- Establecer una ruta de búsqueda segura
ALTER FUNCTION public.fn_registrar_auditoria()
SET search_path = pg_catalog, public, pg_temp;

-- Impedir modificaciones directas desde la aplicación
REVOKE INSERT, UPDATE, DELETE, TRUNCATE
ON public.auditoria_logs
FROM asset_app_role;

-- Permitir únicamente consultas
GRANT SELECT
ON public.auditoria_logs
TO asset_app_role;

COMMIT;