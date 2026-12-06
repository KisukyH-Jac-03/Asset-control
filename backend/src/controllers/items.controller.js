const { ejecutarConContexto } = require('../db');

// Ejecutar consultas con contexto multitenant
function conContexto(req, callback) {
    return ejecutarConContexto(
        {
            userId: req.usuario.id,
            orgId: req.organizacion.id
        },
        callback
    );
}

// LISTAR ÍTEMS
async function listarItems(req, res) {
    try {
        const items = await conContexto(req, async (client) => {
            const resultado = await client.query(`
                SELECT
                    i.*,
                    c.nombre AS categoria,
                    u.nombre AS ubicacion
                FROM items i
                INNER JOIN categorias c
                    ON c.id = i.categoria_id
                INNER JOIN ubicaciones u
                    ON u.id = i.ubicacion_id
                WHERE i.organizacion_id = $1
                ORDER BY i.nombre ASC
            `, [req.organizacion.id]);

            return resultado.rows;
        });

        res.json({ ok: true, items });

    } catch (error) {
        manejarError(error, res);
    }
}

// CONSULTAR UN ÍTEM
async function obtenerItem(req, res) {
    try {
        const item = await conContexto(req, async (client) => {
            const resultado = await client.query(`
                SELECT
                    i.*,
                    c.nombre AS categoria,
                    u.nombre AS ubicacion
                FROM items i
                INNER JOIN categorias c
                    ON c.id = i.categoria_id
                INNER JOIN ubicaciones u
                    ON u.id = i.ubicacion_id
                WHERE i.id = $1
                AND i.organizacion_id = $2
            `, [req.params.id, req.organizacion.id]);

            return resultado.rows[0];
        });

        if (!item) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Ítem no encontrado'
            });
        }

        res.json({ ok: true, item });

    } catch (error) {
        manejarError(error, res);
    }
}

// CREAR ÍTEM
async function crearItem(req, res) {

    const {
        categoriaId,
        ubicacionId,
        codigoSku,
        nombre,
        tipoItem = 'activo',
        stockTotal = 1,
        stockMinimo = 0
    } = req.body || {};

    if (
        !categoriaId ||
        !ubicacionId ||
        typeof codigoSku !== 'string' ||
        !codigoSku.trim() ||
        typeof nombre !== 'string' ||
        !nombre.trim()
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Categoría, ubicación, SKU y nombre son obligatorios'
        });
    }

    if (
        !Number.isInteger(stockTotal) ||
        !Number.isInteger(stockMinimo) ||
        stockTotal < 0 ||
        stockMinimo < 0 ||
        !['activo', 'consumible'].includes(tipoItem)
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Tipo de ítem o cantidades inválidas'
        });
    }

    try {
        const item = await conContexto(req, async (client) => {

            const resultado = await client.query(`
                INSERT INTO items (
                    organizacion_id,
                    categoria_id,
                    ubicacion_id,
                    codigo_sku,
                    nombre,
                    tipo_item,
                    estado,
                    stock_total,
                    stock_disponible,
                    stock_minimo
                )
                VALUES (
                    $1, $2, $3, $4, $5,
                    $6, 'disponible', $7, $7, $8
                )
                RETURNING *
            `, [
                req.organizacion.id,
                categoriaId,
                ubicacionId,
                codigoSku.trim(),
                nombre.trim(),
                tipoItem,
                stockTotal,
                stockMinimo
            ]);

            const nuevoItem = resultado.rows[0];

            // Registrar el movimiento de entrada inicial
            if (stockTotal > 0) {
                await client.query(`
                    INSERT INTO movimientos_stock (
                        organizacion_id,
                        item_id,
                        usuario_id,
                        tipo_movimiento,
                        cantidad,
                        motivo
                    )
                    VALUES ($1, $2, $3, 'entrada', $4, $5)
                `, [
                    req.organizacion.id,
                    nuevoItem.id,
                    req.usuario.id,
                    stockTotal,
                    'Registro inicial del inventario'
                ]);
            }

            return nuevoItem;
        });

        res.status(201).json({
            ok: true,
            mensaje: 'Ítem creado correctamente',
            item
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// ACTUALIZAR ÍTEM
async function actualizarItem(req, res) {

    const {
        categoriaId,
        ubicacionId,
        codigoSku,
        nombre,
        stockMinimo
    } = req.body || {};

    if (
        !categoriaId ||
        !ubicacionId ||
        typeof codigoSku !== 'string' ||
        !codigoSku.trim() ||
        typeof nombre !== 'string' ||
        !nombre.trim() ||
        !Number.isInteger(stockMinimo) ||
        stockMinimo < 0
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del ítem inválidos o incompletos'
        });
    }

    try {
        const item = await conContexto(req, async (client) => {
            const resultado = await client.query(`
                UPDATE items
                SET categoria_id = $1,
                    ubicacion_id = $2,
                    codigo_sku = $3,
                    nombre = $4,
                    stock_minimo = $5,
                    actualizado_en = NOW()
                WHERE id = $6
                AND organizacion_id = $7
                RETURNING *
            `, [
                categoriaId,
                ubicacionId,
                codigoSku.trim(),
                nombre.trim(),
                stockMinimo,
                req.params.id,
                req.organizacion.id
            ]);

            return resultado.rows[0];
        });

        if (!item) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Ítem no encontrado'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Ítem actualizado correctamente',
            item
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// DAR DE BAJA UN ÍTEM
async function eliminarItem(req, res) {
    try {
        const resultado = await conContexto(req, async (client) => {

            // Bloquear el registro durante la operación
            const consulta = await client.query(`
                SELECT *
                FROM items
                WHERE id = $1
                AND organizacion_id = $2
                FOR UPDATE
            `, [req.params.id, req.organizacion.id]);

            const item = consulta.rows[0];

            if (!item) {
                return { estado: 'no_encontrado' };
            }

            const prestamos = await client.query(`
                SELECT id
                FROM prestamos
                WHERE item_id = $1
                AND organizacion_id = $2
                AND estado IN ('activo', 'atrasado')
                LIMIT 1
            `, [item.id, req.organizacion.id]);

            if (
                prestamos.rows.length > 0 ||
                item.stock_disponible !== item.stock_total
            ) {
                return { estado: 'prestado' };
            }

            await client.query(`
                UPDATE items
                SET estado = 'baja',
                    actualizado_en = NOW()
                WHERE id = $1
                AND organizacion_id = $2
            `, [item.id, req.organizacion.id]);

            return { estado: 'eliminado' };
        });

        if (resultado.estado === 'no_encontrado') {
            return res.status(404).json({
                ok: false,
                mensaje: 'Ítem no encontrado'
            });
        }

        if (resultado.estado === 'prestado') {
            return res.status(409).json({
                ok: false,
                mensaje: 'El ítem tiene unidades no disponibles o préstamos pendientes'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Ítem dado de baja correctamente'
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// MANEJO DE ERRORES
function manejarError(error, res) {

    console.error(error.message);

    if (error.code === '23505') {
        return res.status(409).json({
            ok: false,
            mensaje: 'El SKU ya existe en esta organización'
        });
    }

    if (error.code === '23503') {
        return res.status(400).json({
            ok: false,
            mensaje: 'Categoría o ubicación inválida'
        });
    }

    if (['23514', '23502', '22P02', '22001', '22003'].includes(error.code)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del ítem inválidos'
        });
    }

    res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar el ítem'
    });
}

module.exports = {
    listarItems,
    obtenerItem,
    crearItem,
    actualizarItem,
    eliminarItem
};