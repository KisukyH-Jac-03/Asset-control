-- 06_integridad_multitenant.sql
-- Protección de relaciones entre organizaciones

BEGIN;

-- Claves únicas compuestas
ALTER TABLE categorias
ADD CONSTRAINT uq_categoria_org_id
UNIQUE (organizacion_id, id);

ALTER TABLE ubicaciones
ADD CONSTRAINT uq_ubicacion_org_id
UNIQUE (organizacion_id, id);

ALTER TABLE items
ADD CONSTRAINT uq_item_org_id
UNIQUE (organizacion_id, id);

-- Validar categoría del ítem
ALTER TABLE items
ADD CONSTRAINT fk_item_categoria_org
FOREIGN KEY (organizacion_id, categoria_id)
REFERENCES categorias (organizacion_id, id);

-- Validar ubicación del ítem
ALTER TABLE items
ADD CONSTRAINT fk_item_ubicacion_org
FOREIGN KEY (organizacion_id, ubicacion_id)
REFERENCES ubicaciones (organizacion_id, id);

-- Validar ítem del préstamo
ALTER TABLE prestamos
ADD CONSTRAINT fk_prestamo_item_org
FOREIGN KEY (organizacion_id, item_id)
REFERENCES items (organizacion_id, id);

-- Validar ítem del movimiento
ALTER TABLE movimientos_stock
ADD CONSTRAINT fk_movimiento_item_org
FOREIGN KEY (organizacion_id, item_id)
REFERENCES items (organizacion_id, id);

COMMIT;