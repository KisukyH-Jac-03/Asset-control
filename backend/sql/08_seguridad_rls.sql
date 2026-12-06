-- 08_seguridad_rls.sql
-- Seguridad a nivel de fila

BEGIN;

-- Activar RLS en la tabla items
ALTER TABLE public.items
ENABLE ROW LEVEL SECURITY;

-- Crear política de aislamiento
CREATE POLICY politica_items_organizacion
ON public.items
FOR ALL
TO asset_app_role

USING (
    organizacion_id = NULLIF(
        current_setting('app.current_org_id', TRUE),
        ''
    )::UUID
)

WITH CHECK (
    organizacion_id = NULLIF(
        current_setting('app.current_org_id', TRUE),
        ''
    )::UUID
);

COMMIT;