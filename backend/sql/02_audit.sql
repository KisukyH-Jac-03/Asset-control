-- ============================================================================
-- 02_audit.sql
-- Tabla AUDITORIA_LOGS en JSONB, función PL/pgSQL y triggers automáticos
-- Sesión recomendada: postgres (conectado a asset_control, tras 01_schema.sql)
-- ============================================================================

CREATE TABLE IF NOT EXISTS auditoria_logs (
    id BIGSERIAL PRIMARY KEY,
    organizacion_id UUID REFERENCES organizaciones(id) ON DELETE SET NULL,
    usuario_id UUID REFERENCES usuarios(id) ON DELETE SET NULL,
    tabla_afectada VARCHAR(80) NOT NULL,
    registro_id TEXT NOT NULL,
    operacion VARCHAR(10) NOT NULL,
    datos_anteriores JSONB,
    datos_nuevos JSONB,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_auditoria_operacion CHECK (operacion IN ('INSERT', 'UPDATE', 'DELETE'))
);

CREATE INDEX IF NOT EXISTS idx_auditoria_org_fecha ON auditoria_logs(organizacion_id, creado_en DESC);
CREATE INDEX IF NOT EXISTS idx_auditoria_tabla_registro ON auditoria_logs(tabla_afectada, registro_id);
CREATE INDEX IF NOT EXISTS idx_auditoria_datos_nuevos_gin ON auditoria_logs USING GIN (datos_nuevos);

CREATE OR REPLACE FUNCTION fn_registrar_auditoria()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
    v_usuario_id_texto TEXT;
    v_org_id_texto TEXT;
    v_usuario_id UUID;
    v_org_id UUID;
    v_datos_anteriores JSONB;
    v_datos_nuevos JSONB;
    v_registro_id TEXT;
BEGIN
    v_usuario_id_texto := NULLIF(current_setting('app.current_user_id', TRUE), '');
    v_org_id_texto := NULLIF(current_setting('app.current_org_id', TRUE), '');

    BEGIN
        v_usuario_id := v_usuario_id_texto::UUID;
    EXCEPTION WHEN OTHERS THEN
        v_usuario_id := NULL;
    END;

    IF TG_OP = 'INSERT' THEN
        v_datos_anteriores := NULL;
        v_datos_nuevos := to_jsonb(NEW);
        v_registro_id := COALESCE(to_jsonb(NEW)->>'id', '');
    ELSIF TG_OP = 'UPDATE' THEN
        v_datos_anteriores := to_jsonb(OLD);
        v_datos_nuevos := to_jsonb(NEW);
        v_registro_id := COALESCE(to_jsonb(NEW)->>'id', to_jsonb(OLD)->>'id', '');
    ELSIF TG_OP = 'DELETE' THEN
        v_datos_anteriores := to_jsonb(OLD);
        v_datos_nuevos := NULL;
        v_registro_id := COALESCE(to_jsonb(OLD)->>'id', '');
    END IF;

    BEGIN
        IF v_org_id_texto IS NOT NULL THEN
            v_org_id := v_org_id_texto::UUID;
        ELSIF TG_OP IN ('INSERT', 'UPDATE') AND (to_jsonb(NEW) ? 'organizacion_id') THEN
            v_org_id := (to_jsonb(NEW)->>'organizacion_id')::UUID;
        ELSIF TG_OP IN ('UPDATE', 'DELETE') AND (to_jsonb(OLD) ? 'organizacion_id') THEN
            v_org_id := (to_jsonb(OLD)->>'organizacion_id')::UUID;
        ELSE
            v_org_id := NULL;
        END IF;
    EXCEPTION WHEN OTHERS THEN
        v_org_id := NULL;
    END;

    INSERT INTO auditoria_logs (
        organizacion_id,
        usuario_id,
        tabla_afectada,
        registro_id,
        operacion,
        datos_anteriores,
        datos_nuevos
    )
    VALUES (
        v_org_id,
        v_usuario_id,
        TG_TABLE_NAME,
        v_registro_id,
        TG_OP,
        v_datos_anteriores,
        v_datos_nuevos
    );

    IF TG_OP = 'DELETE' THEN
        RETURN OLD;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_membresias ON membresias_organizacion;
CREATE TRIGGER trg_audit_membresias
AFTER INSERT OR UPDATE OR DELETE ON membresias_organizacion
FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria();

DROP TRIGGER IF EXISTS trg_audit_categorias ON categorias;
CREATE TRIGGER trg_audit_categorias
AFTER INSERT OR UPDATE OR DELETE ON categorias
FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria();

DROP TRIGGER IF EXISTS trg_audit_ubicaciones ON ubicaciones;
CREATE TRIGGER trg_audit_ubicaciones
AFTER INSERT OR UPDATE OR DELETE ON ubicaciones
FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria();

DROP TRIGGER IF EXISTS trg_audit_items ON items;
CREATE TRIGGER trg_audit_items
AFTER INSERT OR UPDATE OR DELETE ON items
FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria();

DROP TRIGGER IF EXISTS trg_audit_prestamos ON prestamos;
CREATE TRIGGER trg_audit_prestamos
AFTER INSERT OR UPDATE OR DELETE ON prestamos
FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria();

DROP TRIGGER IF EXISTS trg_audit_movimientos_stock ON movimientos_stock;
CREATE TRIGGER trg_audit_movimientos_stock
AFTER INSERT OR UPDATE OR DELETE ON movimientos_stock
FOR EACH ROW EXECUTE FUNCTION fn_registrar_auditoria();