-- ============================================================================
-- 04_seed.sql
-- Datos ficticios iniciales para pruebas locales de AssetControl
-- Sesión recomendada: postgres o asset_app_role (conectado a asset_control)
-- ============================================================================

BEGIN;

-- Organizaciones (2 tenants para probar aislamiento por organizacion_id)
INSERT INTO organizaciones (id, nombre, slug, plan, activa)
VALUES
    ('11111111-1111-4111-8111-111111111111', 'Laboratorio Norte S.A.', 'laboratorio-norte', 'pro', TRUE),
    ('22222222-2222-4222-8222-222222222222', 'Taller Central Ltda.', 'taller-central', 'free', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Usuarios
INSERT INTO usuarios (id, email, nombre_completo, password_hash, activo)
VALUES
    ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'ana.admin@labnorte.test', 'Ana Martínez', '$2b$12$ejemploHashAnaMartínez1234567890', TRUE),
    ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'luis.op@labnorte.test', 'Luis Gómez', '$2b$12$ejemploHashLuisGómez12345678901', TRUE),
    ('cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'sofia.owner@tallercentral.test', 'Sofía Restrepo', '$2b$12$ejemploHashSofíaRestrepo12345678', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Membresías y roles por organización
INSERT INTO membresias_organizacion (id, organizacion_id, usuario_id, rol, activa)
VALUES
    ('33333333-3333-4333-8333-333333333301', '11111111-1111-4111-8111-111111111111', 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', 'admin', TRUE),
    ('33333333-3333-4333-8333-333333333302', '11111111-1111-4111-8111-111111111111', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', 'operador', TRUE),
    ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222222', 'cccccccc-cccc-4ccc-8ccc-cccccccccccc', 'owner', TRUE)
ON CONFLICT (id) DO NOTHING;

-- Categorías por organización
INSERT INTO categorias (id, organizacion_id, nombre, descripcion)
VALUES
    ('44444444-4444-4444-8444-444444444401', '11111111-1111-4111-8111-111111111111', 'Equipos de Cómputo', 'Portátiles, monitores y periféricos'),
    ('44444444-4444-4444-8444-444444444402', '11111111-1111-4111-8111-111111111111', 'Consumibles de Red', 'Cables UTP, conectores y cinta'),
    ('44444444-4444-4444-8444-444444444403', '22222222-2222-4222-8222-222222222222', 'Herramienta Eléctrica', 'Taladros, multímetros y estaciones')
ON CONFLICT (id) DO NOTHING;

-- Ubicaciones por organización
INSERT INTO ubicaciones (id, organizacion_id, nombre, codigo, descripcion)
VALUES
    ('55555555-5555-4555-8555-555555555501', '11111111-1111-4111-8111-111111111111', 'Bodega Principal', 'BOD-01', 'Estantería A y B'),
    ('55555555-5555-4555-8555-555555555502', '22222222-2222-4222-8222-222222222222', 'Cuarto de Herramientas', 'HER-01', 'Gabinete central')
ON CONFLICT (id) DO NOTHING;

-- Ítems por organización
INSERT INTO items (
    id, organizacion_id, categoria_id, ubicacion_id, codigo_sku, nombre,
    tipo_item, estado, stock_total, stock_disponible, stock_minimo
)
VALUES
    (
        '66666666-6666-4666-8666-666666666601',
        '11111111-1111-4111-8111-111111111111',
        '44444444-4444-4444-8444-444444444401',
        '55555555-5555-4555-8555-555555555501',
        'LAP-LEN-001',
        'Laptop ThinkPad T14',
        'activo',
        'disponible',
        5,
        4,
        2
    ),
    (
        '66666666-6666-4666-8666-666666666602',
        '11111111-1111-4111-8111-111111111111',
        '44444444-4444-4444-8444-444444444402',
        '55555555-5555-4555-8555-555555555501',
        'CBL-UTP6-010',
        'Caja Cable UTP Cat6 305m',
        'consumible',
        'disponible',
        10,
        10,
        3
    ),
    (
        '66666666-6666-4666-8666-666666666603',
        '22222222-2222-4222-8222-222222222222',
        '44444444-4444-4444-8444-444444444403',
        '55555555-5555-4555-8555-555555555502',
        'MLT-FLU-002',
        'Multímetro Digital Fluke 87V',
        'activo',
        'disponible',
        3,
        3,
        1
    )
ON CONFLICT (id) DO NOTHING;

-- Préstamo inicial y movimiento de stock asociado en Laboratorio Norte
INSERT INTO prestamos (
    id, organizacion_id, item_id, responsable_id, registrado_por_id,
    cantidad, estado, fecha_prestamo, fecha_devolucion_estimada, observaciones
)
VALUES (
    '77777777-7777-4777-8777-777777777701',
    '11111111-1111-4111-8111-111111111111',
    '66666666-6666-4666-8666-666666666601',
    'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    1,
    'activo',
    NOW() - INTERVAL '1 day',
    NOW() + INTERVAL '5 days',
    'Préstamo para práctica en aula 204'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO movimientos_stock (
    id, organizacion_id, item_id, usuario_id, tipo_movimiento, cantidad, motivo
)
VALUES (
    '88888888-8888-4888-8888-888888888801',
    '11111111-1111-4111-8111-111111111111',
    '66666666-6666-4666-8666-666666666601',
    'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    'prestamo',
    1,
    'Salida por préstamo inicial LAP-LEN-001'
)
ON CONFLICT (id) DO NOTHING;

COMMIT;