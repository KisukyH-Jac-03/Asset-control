const { ejecutarConContexto } = require('../db');

// CONSULTAR CATEGORÍAS
async function listarCategorias(req, res) {
    try {
        const categorias = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    SELECT id, nombre, descripcion, creado_en
                    FROM categorias
                    WHERE organizacion_id = $1
                    ORDER BY nombre ASC
                `, [req.organizacion.id]);

                return resultado.rows;
            }
        );

        res.json({ ok: true, categorias });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar categorías'
        });
    }
}

// CREAR CATEGORÍA
async function crearCategoria(req, res) {

    const { nombre, descripcion } = req.body || {};

    if (typeof nombre !== 'string' || !nombre.trim()) {
        return res.status(400).json({
            ok: false,
            mensaje: 'El nombre es obligatorio'
        });
    }

    try {
        const categoria = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    INSERT INTO categorias (
                        organizacion_id,
                        nombre,
                        descripcion
                    )
                    VALUES ($1, $2, $3)
                    RETURNING *
                `, [
                    req.organizacion.id,
                    nombre.trim(),
                    descripcion || null
                ]);

                return resultado.rows[0];
            }
        );

        res.status(201).json({
            ok: true,
            mensaje: 'Categoría creada correctamente',
            categoria
        });

    } catch (error) {

        if (error.code === '23505') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La categoría ya existe'
            });
        }

        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al crear categoría'
        });
    }
}

// ACTUALIZAR CATEGORÍA
async function actualizarCategoria(req, res) {

    const { id } = req.params;
    const { nombre, descripcion } = req.body || {};

    if (typeof nombre !== 'string' || !nombre.trim()) {
        return res.status(400).json({
            ok: false,
            mensaje: 'El nombre es obligatorio'
        });
    }

    try {
        const categoria = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    UPDATE categorias
                    SET nombre = $1, descripcion = $2
                    WHERE id = $3 AND organizacion_id = $4
                    RETURNING *
                `, [
                    nombre.trim(),
                    descripcion || null,
                    id,
                    req.organizacion.id
                ]);

                return resultado.rows[0];
            }
        );

        if (!categoria) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Categoría no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Categoría actualizada',
            categoria
        });

    } catch (error) {

        if (error.code === '23505') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La categoría ya existe'
            });
        }

        if (error.code === '22P02') {
            return res.status(400).json({
                ok: false,
                mensaje: 'Identificador inválido'
            });
        }

        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al actualizar categoría'
        });
    }
}

// ELIMINAR CATEGORÍA
async function eliminarCategoria(req, res) {

    const { id } = req.params;

    try {
        const categoria = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {
                const resultado = await client.query(`
                    DELETE FROM categorias
                    WHERE id = $1 AND organizacion_id = $2
                    RETURNING id
                `, [id, req.organizacion.id]);

                return resultado.rows[0];
            }
        );

        if (!categoria) {
            return res.status(404).json({
                ok: false,
                mensaje: 'Categoría no encontrada'
            });
        }

        res.json({
            ok: true,
            mensaje: 'Categoría eliminada'
        });

    } catch (error) {

        if (error.code === '23503') {
            return res.status(409).json({
                ok: false,
                mensaje: 'La categoría tiene ítems asociados'
            });
        }

        if (error.code === '22P02') {
            return res.status(400).json({
                ok: false,
                mensaje: 'Identificador inválido'
            });
        }

        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al eliminar categoría'
        });
    }
}

module.exports = {
    listarCategorias,
    crearCategoria,
    actualizarCategoria,
    eliminarCategoria
};