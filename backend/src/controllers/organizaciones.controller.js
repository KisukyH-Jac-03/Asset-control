const { pool, ejecutarConContexto } = require('../db');

// LISTAR ORGANIZACIONES DEL USUARIO
async function listarOrganizaciones(req, res) {

    try {
        const resultado = await pool.query(`
            SELECT
                o.id,
                o.nombre,
                o.slug,
                o.plan,
                o.activa,
                m.rol,
                o.creado_en
            FROM organizaciones o
            INNER JOIN membresias_organizacion m
                ON m.organizacion_id = o.id
            INNER JOIN usuarios u
                ON u.id = m.usuario_id
            WHERE m.usuario_id = $1
            AND m.activa = TRUE
            AND o.activa = TRUE
            AND u.activo = TRUE
            ORDER BY o.nombre ASC
        `, [req.usuario.id]);

        res.json({
            ok: true,
            organizaciones: resultado.rows
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// CREAR ORGANIZACIÓN
async function crearOrganizacion(req, res) {

    const { nombre, slug } = req.body || {};

    if (
        typeof nombre !== 'string' ||
        !nombre.trim() ||
        typeof slug !== 'string' ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Nombre o slug inválido'
        });
    }

    let client;

    try {
        client = await pool.connect();

        await client.query('BEGIN');

        const usuario = await client.query(`
            SELECT id
            FROM usuarios
            WHERE id = $1
            AND activo = TRUE
            FOR SHARE
        `, [req.usuario.id]);

        if (usuario.rows.length === 0) {
            await client.query('ROLLBACK');

            return res.status(403).json({
                ok: false,
                mensaje: 'Usuario inactivo'
            });
        }

        // Crear organización
        const resultado = await client.query(`
            INSERT INTO organizaciones (
                nombre,
                slug,
                plan,
                activa
            )
            VALUES ($1, $2, 'free', TRUE)
            RETURNING *
        `, [
            nombre.trim(),
            slug
        ]);

        const organizacion = resultado.rows[0];

        // Establecer contexto para auditoría
        await client.query(
            "SELECT set_config('app.current_user_id', $1, TRUE)",
            [req.usuario.id]
        );

        await client.query(
            "SELECT set_config('app.current_org_id', $1, TRUE)",
            [organizacion.id]
        );

        // Asignar propietario
        await client.query(`
            INSERT INTO membresias_organizacion (
                organizacion_id,
                usuario_id,
                rol,
                activa
            )
            VALUES ($1, $2, 'owner', TRUE)
        `, [
            organizacion.id,
            req.usuario.id
        ]);

        await client.query('COMMIT');

        res.status(201).json({
            ok: true,
            mensaje: 'Organización creada correctamente',
            organizacion: {
                ...organizacion,
                rol: 'owner'
            }
        });

    } catch (error) {

        if (client) {
            await client.query('ROLLBACK');
        }

        manejarError(error, res);

    } finally {

        if (client) {
            client.release();
        }
    }
}

// ACTUALIZAR ORGANIZACIÓN
async function actualizarOrganizacion(req, res) {

    const { nombre, slug } = req.body || {};

    if (
        typeof nombre !== 'string' ||
        !nombre.trim() ||
        typeof slug !== 'string' ||
        !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Nombre o slug inválido'
        });
    }

    try {
        const organizacion = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {

                const resultado = await client.query(`
                    UPDATE organizaciones
                    SET nombre = $1,
                        slug = $2
                    WHERE id = $3
                    RETURNING *
                `, [
                    nombre.trim(),
                    slug,
                    req.organizacion.id
                ]);

                return resultado.rows[0];
            }
        );

        if (!organizacion) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Organización no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Organización actualizada correctamente',
            organizacion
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
            mensaje: 'El slug de la organización ya existe'
        });
    }

    if (['23514', '23502', '22001', '22P02'].includes(error.code)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos de organización inválidos'
        });
    }

    res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar la organización'
    });
}

module.exports = {
    listarOrganizaciones,
    crearOrganizacion,
    actualizarOrganizacion
};