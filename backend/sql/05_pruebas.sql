-- ============================================================================
-- 05_pruebas.sql
-- Pruebas de integridad, aislamiento multi-tenant y auditoría JSONB
-- Ejecuta los bloques por separado según la sesión indicada en cada sección
-- ============================================================================

-- ----------------------------------------------------------------------------
-- BLOQUE A [Sesión: postgres]: Verificar tablas, triggers y datos semilla
-- ----------------------------------------------------------------------------
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_name;

SELECT trigger_name, event_object_table, action_timing, event_manipulation
FROM information_schema.triggers
WHERE trigger_schema = 'public'
ORDER BY event_object_table, trigger_name;

SELECT organizacion_id, codigo_sku, nombre, stock_total, stock_disponible
FROM items
ORDER BY organizacion_id, codigo_sku;

-- ----------------------------------------------------------------------------
-- BLOQUE B [Sesión: postgres]: Probar auditoría con contexto de usuario/org
-- ----------------------------------------------------------------------------
BEGIN;
    SELECT set_config('app.current_user_id', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', TRUE);
    SELECT set_config('app.current_org_id', '11111111-1111-4111-8111-111111111111', TRUE);

    UPDATE items
    SET stock_disponible = stock_disponible - 1,
        actualizado_en = NOW()
    WHERE id = '66666666-6666-4666-8666-666666666602';
COMMIT;

SELECT id, organizacion_id, usuario_id, tabla_afectada, operacion,
       datos_anteriores->>'stock_disponible' AS stock_antes,
       datos_nuevos->>'stock_disponible' AS stock_nuevo,
       creado_en
FROM auditoria_logs
ORDER BY id DESC
LIMIT 5;

-- ----------------------------------------------------------------------------
-- BLOQUE C [Sesión: postgres]: Comprobar aislamiento por organizacion_id
-- ----------------------------------------------------------------------------
SELECT codigo_sku, nombre, stock_disponible
FROM items
WHERE organizacion_id = '11111111-1111-4111-8111-111111111111';

SELECT codigo_sku, nombre, stock_disponible
FROM items
WHERE organizacion_id = '22222222-2222-4222-8222-222222222222';

-- ----------------------------------------------------------------------------
-- BLOQUE D [Sesión: postgres]: Pruebas de restricciones CHECK / UNIQUE (deben fallar)
-- ----------------------------------------------------------------------------
-- 1) stock_disponible mayor que stock_total (debe violar chk_item_stock_disponible_rango):
INSERT INTO items (
    organizacion_id, categoria_id, ubicacion_id, codigo_sku, nombre,
    tipo_item, estado, stock_total, stock_disponible, stock_minimo
)
VALUES (
    '11111111-1111-4111-8111-111111111111',
    '44444444-4444-4444-8444-444444444401',
    '55555555-5555-4555-8555-555555555501',
    'ERR-STOCK-01',
    'Ítem Inválido',
    'activo',
    'disponible',
    2,
    5,
    1
);

-- 2) SKU duplicado dentro de la misma organización (debe violar uq_item_org_sku):
INSERT INTO items (
    organizacion_id, categoria_id, ubicacion_id, codigo_sku, nombre,
    tipo_item, estado, stock_total, stock_disponible, stock_minimo
)
VALUES (
    '11111111-1111-4111-8111-111111111111',
    '44444444-4444-4444-8444-444444444401',
    '55555555-5555-4555-8555-555555555501',
    'LAP-LEN-001',
    'Duplicado en Org 1',
    'activo',
    'disponible',
    1,
    1,
    0
);

-- ----------------------------------------------------------------------------
-- BLOQUE E [Sesión: asset_app_role]: Verificar que NO puede borrar logs de auditoría
-- Conéctate en Query Tool como asset_app_role y ejecuta:
-- ----------------------------------------------------------------------------
-- DELETE FROM auditoria_logs;