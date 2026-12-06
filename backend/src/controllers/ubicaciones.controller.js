const { ejecutarConContexto } = require('../db');

// CONSULTAR UBICACIONES
async function listarUbicaciones(req, res) {
    try {
        const ubicaciones = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    SELECT id, nombre, codigo, descripcion, creado_en
                    FROM ubicaciones
                    WHERE organizacion_id = $1
                    ORDER BY nombre ASC
                `, [req.organizacion.id]);

                return resultado.rows;
            }
        );

        res.json({ ok: true, ubicaciones });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar ubicaciones'
        });
    }
}

// CREAR UBICACIÓN
async function crearUbicacion(req, res) {

    const { nombre, codigo, descripcion } = req.body || {};

    if (
        typeof nombre !== 'string' || !nombre.trim() ||
        typeof codigo !== 'string' || !codigo.trim()
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'El nombre y el código son obligatorios'
        });
    }

    try {
        const ubicacion = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    INSERT INTO ubicaciones (
                        organizacion_id,
                        nombre,
                        codigo,
                        descripcion
                    )
                    VALUES ($1, $2, $3, $4)
                    RETURNING *
                `, [
                    req.organizacion.id,
                    nombre.trim(),
                    codigo.trim(),
                    descripcion || null
                ]);

                return resultado.rows[0];
            }
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Ubicación creada correctamente',
            ubicacion
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// ACTUALIZAR UBICACIÓN
async function actualizarUbicacion(req, res) {

    const { id } = req.params;
    const { nombre, codigo, descripcion } = req.body || {};

    if (
        typeof nombre !== 'string' || !nombre.trim() ||
        typeof codigo !== 'string' || !codigo.trim()
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'El nombre y el código son obligatorios'
        });
    }

    try {
        const ubicacion = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    UPDATE ubicaciones
                    SET nombre = $1,
                        codigo = $2,
                        descripcion = $3
                    WHERE id = $4 AND organizacion_id = $5
                    RETURNING *
                `, [
                    nombre.trim(),
                    codigo.trim(),
                    descripcion || null,
                    id,
                    req.organizacion.id
                ]);

                return resultado.rows[0];
            }
        );

        if (!ubicacion) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Ubicación no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Ubicación actualizada',
            ubicacion
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// ELIMINAR UBICACIÓN
async function eliminarUbicacion(req, res) {

    const { id } = req.params;

    try {
        const ubicacion = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    DELETE FROM ubicaciones
                    WHERE id = $1 AND organizacion_id = $2
                    RETURNING id
                `, [id, req.organizacion.id]);

                return resultado.rows[0];
            }
        );

        if (!ubicacion) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Ubicación no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Ubicación eliminada'
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// MANEJO CENTRALIZADO DE ERRORES
function manejarError(error, res) {

    console.error(error.message);

    if (error.code === '23505') {
        return res.status(409).json({
            ok: false,
            mensaje: 'El nombre o código de ubicación ya existe'
        });
    }

    if (error.code === '23503') {
        return res.status(409).json({
            ok: false,
            mensaje: 'La ubicación tiene registros asociados'
        });
    }

    if (['22P02', '22001', '23502'].includes(error.code)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos de ubicación inválidos'
        });
    }

    return res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar la ubicación'
    });
}

module.exports = {
    listarUbicaciones,
    crearUbicacion,
    actualizarUbicacion,
    eliminarUbicacion
};