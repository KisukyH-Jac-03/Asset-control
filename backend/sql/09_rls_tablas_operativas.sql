-- 09_rls_tablas_operativas.sql
-- Extensión del aislamiento multi-tenant

BEGIN;

DO $$
DECLARE
    tabla TEXT;
BEGIN
    FOREACH tabla IN ARRAY ARRAY[
        'categorias',
        'ubicaciones',
        'prestamos',
        'movimientos_stock',
        'auditoria_logs'
    ]
    LOOP

        EXECUTE format(
            'ALTER TABLE public.%I
             ENABLE ROW LEVEL SECURITY',
            tabla
        );

        EXECUTE format(
            'CREATE POLICY politica_organizacion
             ON public.%I
             FOR ALL
             TO asset_app_role
             USING (
                 organizacion_id = NULLIF(
                     current_setting(
                         ''app.current_org_id'', TRUE
                     ), ''''
                 )::UUID
             )
             WITH CHECK (
                 organizacion_id = NULLIF(
                     current_setting(
                         ''app.current_org_id'', TRUE
                     ), ''''
                 )::UUID
             )',
            tabla
        );

    END LOOP;
END;
$$;

-- Mantener el acceso de solo lectura
-- para el rol especializado de auditoría.

CREATE POLICY politica_lectura_auditor
ON public.auditoria_logs
FOR SELECT
TO asset_audit_role
USING (TRUE);

COMMIT;