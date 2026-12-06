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

// Generar errores de negocio
function errorNegocio(mensaje, status = 400) {
    const error = new Error(mensaje);
    error.status = status;
    throw error;
}

// LISTAR PRÉSTAMOS
async function listarPrestamos(req, res) {
    try {
        const prestamos = await conContexto(req, async (client) => {

            const resultado = await client.query(`
                SELECT
                    p.*,
                    i.nombre AS item,
                    i.codigo_sku,
                    u.nombre_completo AS responsable,
                    r.nombre_completo AS registrado_por
                FROM prestamos p
                INNER JOIN items i
                    ON i.id = p.item_id
                INNER JOIN usuarios u
                    ON u.id = p.responsable_id
                INNER JOIN usuarios r
                    ON r.id = p.registrado_por_id
                WHERE p.organizacion_id = $1
                ORDER BY p.fecha_prestamo DESC
            `, [req.organizacion.id]);

            return resultado.rows;
        });

        res.json({ ok: true, prestamos });

    } catch (error) {
        manejarError(error, res);
    }
}

// CREAR PRÉSTAMO
async function crearPrestamo(req, res) {

    const {
        itemId,
        responsableId,
        cantidad,
        fechaDevolucionEstimada,
        observaciones
    } = req.body || {};

    if (
        !itemId ||
        !responsableId ||
        !Number.isInteger(cantidad) ||
        cantidad <= 0 ||
        !fechaDevolucionEstimada
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del préstamo incompletos o inválidos'
        });
    }

    try {
        const prestamo = await conContexto(req, async (client) => {

            // Validar responsable dentro de la organización
            const membresia = await client.query(`
                SELECT m.id
                FROM membresias_organizacion m
                INNER JOIN usuarios u
                    ON u.id = m.usuario_id
                WHERE m.usuario_id = $1
                AND m.organizacion_id = $2
                AND m.activa = TRUE
                AND u.activo = TRUE
            `, [
                responsableId,
                req.organizacion.id
            ]);

            if (membresia.rows.length === 0) {
                errorNegocio(
                    'El responsable no pertenece a la organización'
                );
            }

            // Bloquear el activo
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

            if (item.tipo_item !== 'activo') {
                errorNegocio('No se pueden prestar consumibles');
            }

            if (['mantenimiento', 'baja'].includes(item.estado)) {
                errorNegocio('El activo no admite préstamos', 409);
            }

            if (item.stock_disponible < cantidad) {
                errorNegocio('Stock disponible insuficiente', 409);
            }

            // Registrar préstamo
            const resultado = await client.query(`
                INSERT INTO prestamos (
                    organizacion_id,
                    item_id,
                    responsable_id,
                    registrado_por_id,
                    cantidad,
                    estado,
                    fecha_prestamo,
                    fecha_devolucion_estimada,
                    observaciones
                )
                VALUES (
                    $1, $2, $3, $4, $5,
                    'activo', NOW(), $6, $7
                )
                RETURNING *
            `, [
                req.organizacion.id,
                itemId,
                responsableId,
                req.usuario.id,
                cantidad,
                fechaDevolucionEstimada,
                observaciones || null
            ]);

            const nuevoPrestamo = resultado.rows[0];

            // Actualizar disponibilidad
            await client.query(`
                UPDATE items
                SET stock_disponible = stock_disponible - $1,
                    estado = 'prestado',
                    actualizado_en = NOW()
                WHERE id = $2
                AND organizacion_id = $3
            `, [
                cantidad,
                itemId,
                req.organizacion.id
            ]);

            // Registrar movimiento
            await client.query(`
                INSERT INTO movimientos_stock (
                    organizacion_id,
                    item_id,
                    usuario_id,
                    tipo_movimiento,
                    cantidad,
                    motivo
                )
                VALUES ($1, $2, $3, 'prestamo', $4, $5)
            `, [
                req.organizacion.id,
                itemId,
                req.usuario.id,
                cantidad,
                `Préstamo ${nuevoPrestamo.id}`
            ]);

            return nuevoPrestamo;
        });

        res.status(201).json({
            ok: true,
            mensaje: 'Préstamo registrado correctamente',
            prestamo
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// REGISTRAR DEVOLUCIÓN
async function devolverPrestamo(req, res) {

    try {
        const prestamo = await conContexto(req, async (client) => {

            // Bloquear préstamo
            const consulta = await client.query(`
                SELECT *
                FROM prestamos
                WHERE id = $1
                AND organizacion_id = $2
                FOR UPDATE
            `, [
                req.params.id,
                req.organizacion.id
            ]);

            const registro = consulta.rows[0];

            if (!registro) {
                errorNegocio('Préstamo no encontrado', 404);
            }

            if (!['activo', 'atrasado'].includes(registro.estado)) {
                errorNegocio('El préstamo no admite devolución', 409);
            }

            // Bloquear activo
            const consultaItem = await client.query(`
                SELECT *
                FROM items
                WHERE id = $1
                AND organizacion_id = $2
                FOR UPDATE
            `, [
                registro.item_id,
                req.organizacion.id
            ]);

            const item = consultaItem.rows[0];

            if (!item) {
                errorNegocio('Activo no encontrado', 404);
            }

            const nuevoStock =
                item.stock_disponible + registro.cantidad;

            if (nuevoStock > item.stock_total) {
                errorNegocio('Inconsistencia en el inventario', 409);
            }

            // Determinar estado del activo
            const nuevoEstado =
                ['mantenimiento', 'baja'].includes(item.estado)
                    ? item.estado
                    : nuevoStock === item.stock_total
                        ? 'disponible'
                        : 'prestado';

            // Actualizar inventario
            await client.query(`
                UPDATE items
                SET stock_disponible = $1,
                    estado = $2,
                    actualizado_en = NOW()
                WHERE id = $3
                AND organizacion_id = $4
            `, [
                nuevoStock,
                nuevoEstado,
                registro.item_id,
                req.organizacion.id
            ]);

            // Cerrar préstamo
            const resultado = await client.query(`
                UPDATE prestamos
                SET estado = 'devuelto',
                    fecha_devolucion_real = NOW()
                WHERE id = $1
                AND organizacion_id = $2
                RETURNING *
            `, [
                registro.id,
                req.organizacion.id
            ]);

            // Registrar movimiento de devolución
            await client.query(`
                INSERT INTO movimientos_stock (
                    organizacion_id,
                    item_id,
                    usuario_id,
                    tipo_movimiento,
                    cantidad,
                    motivo
                )
                VALUES ($1, $2, $3, 'devolucion', $4, $5)
            `, [
                req.organizacion.id,
                registro.item_id,
                req.usuario.id,
                registro.cantidad,
                `Devolución ${registro.id}`
            ]);

            return resultado.rows[0];
        });

        res.json({
            ok: true,
            mensaje: 'Devolución registrada correctamente',
            prestamo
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
        '22007',
        '22008',
        '22001',
        '22003'
    ].includes(error.code)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del préstamo inválidos'
        });
    }

    res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar el préstamo'
    });
}

module.exports = {
    listarPrestamos,
    crearPrestamo,
    devolverPrestamo
};