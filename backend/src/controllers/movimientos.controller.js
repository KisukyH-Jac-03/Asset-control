const { ejecutarConContexto } = require('../db');

function conContexto(req, callback) {
    return ejecutarConContexto(
        {
            userId: req.usuario.id,
            orgId: req.organizacion.id
        },
        callback
    );
}

function errorNegocio(mensaje, status = 400) {
    const error = new Error(mensaje);
    error.status = status;
    throw error;
}

// LISTAR MOVIMIENTOS
async function listarMovimientos(req, res) {

    try {
        const movimientos = await conContexto(req, async (client) => {

            const resultado = await client.query(`
                SELECT
                    m.*,
                    i.nombre AS item,
                    i.codigo_sku,
                    u.nombre_completo AS usuario
                FROM movimientos_stock m
                INNER JOIN items i
                    ON i.id = m.item_id
                INNER JOIN usuarios u
                    ON u.id = m.usuario_id
                WHERE m.organizacion_id = $1
                ORDER BY m.creado_en DESC
            `, [req.organizacion.id]);

            return resultado.rows;
        });

        res.json({
            ok: true,
            movimientos
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// REGISTRAR MOVIMIENTO
async function crearMovimiento(req, res) {

    const {
        itemId,
        tipoMovimiento,
        cantidad,
        motivo
    } = req.body || {};

    if (
        !itemId ||
        !['entrada', 'salida', 'ajuste'].includes(tipoMovimiento) ||
        !Number.isInteger(cantidad) ||
        cantidad < 0 ||
        (tipoMovimiento !== 'ajuste' && cantidad === 0) ||
        typeof motivo !== 'string' ||
        !motivo.trim()
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del movimiento inválidos'
        });
    }

    try {
        const resultado = await conContexto(req, async (client) => {

            // Bloquear el ítem durante la transacción
            const consulta = await client.query(`
                SELECT *
                FROM items
                WHERE id = $1
                AND organizacion_id = $2
                FOR UPDATE
            `, [
                itemId,
                req.organizacion.id
            ]);

            const item = consulta.rows[0];

            if (!item) {
                errorNegocio('Ítem no encontrado', 404);
            }

            if (['baja', 'mantenimiento'].includes(item.estado)) {
                errorNegocio(
                    'El ítem no admite movimientos de stock',
                    409
                );
            }

            let nuevoTotal = item.stock_total;
            let nuevoDisponible = item.stock_disponible;
            let cantidadMovimiento = cantidad;
            let motivoMovimiento = motivo.trim();

            // ENTRADA
            if (tipoMovimiento === 'entrada') {

                nuevoTotal += cantidad;
                nuevoDisponible += cantidad;
            }

            // SALIDA
            if (tipoMovimiento === 'salida') {

                if (cantidad > item.stock_disponible) {
                    errorNegocio(
                        'Stock disponible insuficiente',
                        409
                    );
                }

                nuevoTotal -= cantidad;
                nuevoDisponible -= cantidad;
            }

            // AJUSTE
            if (tipoMovimiento === 'ajuste') {

                const unidadesNoDisponibles =
                    item.stock_total - item.stock_disponible;

                if (cantidad < unidadesNoDisponibles) {
                    errorNegocio(
                        'El nuevo stock no puede ser inferior a las unidades no disponibles',
                        409
                    );
                }

                nuevoTotal = cantidad;

                nuevoDisponible =
                    nuevoTotal - unidadesNoDisponibles;

                const diferencia =
                    nuevoTotal - item.stock_total;

                if (diferencia === 0) {
                    errorNegocio(
                        'El ajuste no genera cambios en el inventario'
                    );
                }

                cantidadMovimiento = Math.abs(diferencia);

                motivoMovimiento =
                    `${motivo.trim()} | Ajuste: ${item.stock_total} a ${nuevoTotal}`;
            }

            // Actualizar inventario
            const actualizacion = await client.query(`
                UPDATE items
                SET stock_total = $1,
                    stock_disponible = $2,
                    actualizado_en = NOW()
                WHERE id = $3
                AND organizacion_id = $4
                RETURNING *
            `, [
                nuevoTotal,
                nuevoDisponible,
                itemId,
                req.organizacion.id
            ]);

            // Registrar historial del movimiento
            const movimiento = await client.query(`
                INSERT INTO movimientos_stock (
                    organizacion_id,
                    item_id,
                    usuario_id,
                    tipo_movimiento,
                    cantidad,
                    motivo
                )
                VALUES ($1, $2, $3, $4, $5, $6)
                RETURNING *
            `, [
                req.organizacion.id,
                itemId,
                req.usuario.id,
                tipoMovimiento,
                cantidadMovimiento,
                motivoMovimiento
            ]);

            return {
                item: actualizacion.rows[0],
                movimiento: movimiento.rows[0]
            };
        });

        res.status(201).json({
            ok: true,
            mensaje: 'Movimiento registrado correctamente',
            item: resultado.item,
            movimiento: resultado.movimiento
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// MANEJO DE ERRORES
function manejarError(error, res) {

    console.error(error.message);

    if (error.status) {
        return res.status(error.status).json({
            ok: false,
            mensaje: error.message
        });
    }

    if ([
        '23514',
        '23502',
        '23503',
        '22P02',
        '22001',
        '22003'
    ].includes(error.code)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del movimiento inválidos'
        });
    }

    res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar el movimiento'
    });
}

module.exports = {
    listarMovimientos,
    crearMovimiento
};