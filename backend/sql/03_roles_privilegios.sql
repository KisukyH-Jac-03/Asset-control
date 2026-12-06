-- ============================================================================
-- 03_roles_privilegios.sql
-- Roles de base de datos y privilegios de mínimo privilegio para AssetControl
-- Sesión recomendada: postgres (conectado a asset_control)
-- ============================================================================

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'asset_app_role') THEN
        CREATE ROLE asset_app_role LOGIN PASSWORD 'asset_app_pass_local';
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'asset_audit_role') THEN
        CREATE ROLE asset_audit_role LOGIN PASSWORD 'asset_audit_pass_local';
    END IF;
END
$$;

-- Permisos base en schema public
GRANT USAGE ON SCHEMA public TO asset_app_role, asset_audit_role;

-- Rol de aplicación: CRUD en tablas operativas y uso de secuencias
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO asset_app_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO asset_app_role;

-- auditoria_logs solo debe poder insertarse (vía triggers) y consultarse, sin borrarse ni alterarse por la app
REVOKE UPDATE, DELETE ON auditoria_logs FROM asset_app_role;

-- Rol de auditoría: solo lectura sobre auditoria_logs y consulta operativa
GRANT SELECT ON auditoria_logs TO asset_audit_role;
GRANT SELECT ON organizaciones, usuarios, membresias_organizacion, categorias, ubicaciones, items, prestamos, movimientos_stock TO asset_audit_role;

-- Asegurar privilegios futuros en nuevas tablas/secuencias creadas por postgres
ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO asset_app_role;

ALTER DEFAULT PRIVILEGES IN SCHEMA public
    GRANT USAGE, SELECT ON SEQUENCES TO asset_app_role;