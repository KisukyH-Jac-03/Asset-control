-- ============================================================================
-- 01_schema.sql
-- Esquema relacional multi-tenant para AssetControl (PostgreSQL 18)
-- Sesión recomendada: postgres (conectado a la base de datos asset_control)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. ORGANIZACIONES (Tenants)
CREATE TABLE IF NOT EXISTS organizaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    nombre VARCHAR(120) NOT NULL,
    slug VARCHAR(120) NOT NULL UNIQUE,
    plan VARCHAR(30) NOT NULL DEFAULT 'free',
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_org_nombre_no_vacio CHECK (btrim(nombre) <> ''),
    CONSTRAINT chk_org_slug_valido CHECK (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    CONSTRAINT chk_org_plan CHECK (plan IN ('free', 'pro', 'enterprise'))
);

-- 2. USUARIOS
CREATE TABLE IF NOT EXISTS usuarios (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(160) NOT NULL UNIQUE,
    nombre_completo VARCHAR(150) NOT NULL,
    password_hash TEXT NOT NULL,
    activo BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_usuario_email_valido CHECK (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    CONSTRAINT chk_usuario_nombre_no_vacio CHECK (btrim(nombre_completo) <> ''),
    CONSTRAINT chk_usuario_password_no_vacio CHECK (btrim(password_hash) <> '')
);

-- 3. MEMBRESIAS_ORGANIZACION
CREATE TABLE IF NOT EXISTS membresias_organizacion (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    rol VARCHAR(20) NOT NULL DEFAULT 'lector',
    activa BOOLEAN NOT NULL DEFAULT TRUE,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_membresia_org_usuario UNIQUE (organizacion_id, usuario_id),
    CONSTRAINT chk_membresia_rol CHECK (rol IN ('owner', 'admin', 'operador', 'lector'))
);

-- 4. CATEGORIAS
CREATE TABLE IF NOT EXISTS categorias (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_categoria_org_nombre UNIQUE (organizacion_id, nombre),
    CONSTRAINT chk_categoria_nombre_no_vacio CHECK (btrim(nombre) <> '')
);

-- 5. UBICACIONES
CREATE TABLE IF NOT EXISTS ubicaciones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
    nombre VARCHAR(120) NOT NULL,
    codigo VARCHAR(40) NOT NULL,
    descripcion TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_ubicacion_org_nombre UNIQUE (organizacion_id, nombre),
    CONSTRAINT uq_ubicacion_org_codigo UNIQUE (organizacion_id, codigo),
    CONSTRAINT chk_ubicacion_nombre_no_vacio CHECK (btrim(nombre) <> ''),
    CONSTRAINT chk_ubicacion_codigo_no_vacio CHECK (btrim(codigo) <> '')
);

-- 6. ITEMS
CREATE TABLE IF NOT EXISTS items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
    categoria_id UUID NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT,
    ubicacion_id UUID NOT NULL REFERENCES ubicaciones(id) ON DELETE RESTRICT,
    codigo_sku VARCHAR(60) NOT NULL,
    nombre VARCHAR(150) NOT NULL,
    tipo_item VARCHAR(20) NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'disponible',
    stock_total INTEGER NOT NULL DEFAULT 0,
    stock_disponible INTEGER NOT NULL DEFAULT 0,
    stock_minimo INTEGER NOT NULL DEFAULT 0,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    actualizado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_item_org_sku UNIQUE (organizacion_id, codigo_sku),
    CONSTRAINT chk_item_sku_no_vacio CHECK (btrim(codigo_sku) <> ''),
    CONSTRAINT chk_item_nombre_no_vacio CHECK (btrim(nombre) <> ''),
    CONSTRAINT chk_item_tipo CHECK (tipo_item IN ('consumible', 'activo')),
    CONSTRAINT chk_item_estado CHECK (estado IN ('disponible', 'prestado', 'mantenimiento', 'baja')),
    CONSTRAINT chk_item_stock_total_no_negativo CHECK (stock_total >= 0),
    CONSTRAINT chk_item_stock_minimo_no_negativo CHECK (stock_minimo >= 0),
    CONSTRAINT chk_item_stock_disponible_rango CHECK (
        stock_disponible >= 0 AND stock_disponible <= stock_total
    )
);

-- 7. PRESTAMOS
CREATE TABLE IF NOT EXISTS prestamos (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
    responsable_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    registrado_por_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    cantidad INTEGER NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'activo',
    fecha_prestamo TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    fecha_devolucion_estimada TIMESTAMPTZ NOT NULL,
    fecha_devolucion_real TIMESTAMPTZ,
    observaciones TEXT,
    CONSTRAINT chk_prestamo_cantidad_positiva CHECK (cantidad > 0),
    CONSTRAINT chk_prestamo_estado CHECK (estado IN ('activo', 'devuelto', 'atrasado', 'cancelado')),
    CONSTRAINT chk_prestamo_fecha_estimada CHECK (fecha_devolucion_estimada >= fecha_prestamo),
    CONSTRAINT chk_prestamo_fecha_real CHECK (
        fecha_devolucion_real IS NULL OR fecha_devolucion_real >= fecha_prestamo
    )
);

-- 8. MOVIMIENTOS_STOCK
CREATE TABLE IF NOT EXISTS movimientos_stock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organizacion_id UUID NOT NULL REFERENCES organizaciones(id) ON DELETE CASCADE,
    item_id UUID NOT NULL REFERENCES items(id) ON DELETE RESTRICT,
    usuario_id UUID NOT NULL REFERENCES usuarios(id) ON DELETE RESTRICT,
    tipo_movimiento VARCHAR(20) NOT NULL,
    cantidad INTEGER NOT NULL,
    motivo TEXT,
    creado_en TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_mov_tipo CHECK (
        tipo_movimiento IN ('entrada', 'salida', 'ajuste', 'prestamo', 'devolucion')
    ),
    CONSTRAINT chk_mov_cantidad_positiva CHECK (cantidad > 0)
);

-- Índices para consultas filtradas por organización y relaciones frecuentes
CREATE INDEX IF NOT EXISTS idx_membresias_org ON membresias_organizacion(organizacion_id);
CREATE INDEX IF NOT EXISTS idx_membresias_usuario ON membresias_organizacion(usuario_id);
CREATE INDEX IF NOT EXISTS idx_categorias_org ON categorias(organizacion_id);
CREATE INDEX IF NOT EXISTS idx_ubicaciones_org ON ubicaciones(organizacion_id);
CREATE INDEX IF NOT EXISTS idx_items_org ON items(organizacion_id);
CREATE INDEX IF NOT EXISTS idx_items_categoria ON items(categoria_id);
CREATE INDEX IF NOT EXISTS idx_items_ubicacion ON items(ubicacion_id);
CREATE INDEX IF NOT EXISTS idx_prestamos_org_estado ON prestamos(organizacion_id, estado);
CREATE INDEX IF NOT EXISTS idx_prestamos_item ON prestamos(item_id);
CREATE INDEX IF NOT EXISTS idx_prestamos_responsable ON prestamos(responsable_id);
CREATE INDEX IF NOT EXISTS idx_movimientos_org_item ON movimientos_stock(organizacion_id, item_id);