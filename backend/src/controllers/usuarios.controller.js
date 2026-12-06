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

// LISTAR USUARIOS DE LA ORGANIZACIÓN
async function listarUsuarios(req, res) {

    try {
        const usuarios = await conContexto(req, async (client) => {

            const resultado = await client.query(`
                SELECT
                    u.id,
                    u.email,
                    u.nombre_completo,
                    u.activo,
                    m.id AS membresia_id,
                    m.rol,
                    m.activa AS membresia_activa,
                    m.creado_en
                FROM membresias_organizacion m
                INNER JOIN usuarios u
                    ON u.id = m.usuario_id
                WHERE m.organizacion_id = $1
                ORDER BY u.nombre_completo ASC
            `, [req.organizacion.id]);

            return resultado.rows;
        });

        res.json({
            ok: true,
            usuarios
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// REGISTRAR NUEVO USUARIO
async function crearUsuario(req, res) {

    const {
        email,
        nombreCompleto,
        password,
        rol = 'lector'
    } = req.body || {};

    if (
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof nombreCompleto !== 'string' ||
        !nombreCompleto.trim() ||
        typeof password !== 'string' ||
        password.length < 10 ||
        Buffer.byteLength(password, 'utf8') > 72 ||
        !['admin', 'operador', 'lector'].includes(rol)
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del usuario inválidos'
        });
    }

    if (
        req.organizacion.rol !== 'owner' &&
        rol === 'admin'
    ) {
        return res.status(403).json({
            ok: false,
            mensaje: 'No tienes permiso para asignar este rol'
        });
    }

    try {
        const usuario = await conContexto(req, async (client) => {

            // Verificar si el correo ya existe
            const existente = await client.query(`
                SELECT id
                FROM usuarios
                WHERE email = $1
            `, [email.trim().toLowerCase()]);

            if (existente.rows.length > 0) {
                errorNegocio(
                    'No se puede registrar este correo',
                    409
                );
            }

            // Crear usuario con contraseña cifrada mediante bcrypt
            const resultado = await client.query(`
                INSERT INTO usuarios (
                    email,
                    nombre_completo,
                    password_hash,
                    activo
                )
                VALUES (
                    $1,
                    $2,
                    crypt($3, gen_salt('bf', 12)),
                    TRUE
                )
                RETURNING id, email, nombre_completo, activo
            `, [
                email.trim().toLowerCase(),
                nombreCompleto.trim(),
                password
            ]);

            const nuevoUsuario = resultado.rows[0];

            // Crear membresía
            await client.query(`
                INSERT INTO membresias_organizacion (
                    organizacion_id,
                    usuario_id,
                    rol,
                    activa
                )
                VALUES ($1, $2, $3, TRUE)
            `, [
                req.organizacion.id,
                nuevoUsuario.id,
                rol
            ]);

            return {
                ...nuevoUsuario,
                rol
            };
        });

        res.status(201).json({
            ok: true,
            mensaje: 'Usuario registrado correctamente',
            usuario
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// ACTUALIZAR MEMBRESÍA
async function actualizarMembresia(req, res) {

    const { id } = req.params;
    const { rol, activa } = req.body || {};

    if (
        !['admin', 'operador', 'lector'].includes(rol) ||
        typeof activa !== 'boolean'
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Rol o estado inválido'
        });
    }

    try {
        const membresia = await conContexto(req, async (client) => {

            const consulta = await client.query(`
                SELECT *
                FROM membresias_organizacion
                WHERE id = $1
                AND organizacion_id = $2
                FOR UPDATE
            `, [
                id,
                req.organizacion.id
            ]);

            const registro = consulta.rows[0];

            if (!registro) {
                errorNegocio('Membresía no encontrada', 404);
            }

            if (registro.rol === 'owner') {
                errorNegocio(
                    'No se puede modificar al propietario',
                    403
                );
            }

            if (registro.usuario_id === req.usuario.id) {
                errorNegocio(
                    'No puedes modificar tu propia membresía',
                    403
                );
            }

            if (
                req.organizacion.rol !== 'owner' &&
                (registro.rol === 'admin' || rol === 'admin')
            ) {
                errorNegocio(
                    'No tienes permisos para modificar administradores',
                    403
                );
            }

            const resultado = await client.query(`
                UPDATE membresias_organizacion
                SET rol = $1,
                    activa = $2
                WHERE id = $3
                AND organizacion_id = $4
                RETURNING *
            `, [
                rol,
                activa,
                id,
                req.organizacion.id
            ]);

            return resultado.rows[0];
        });

        res.json({
            ok: true,
            mensaje: 'Membresía actualizada correctamente',
            membresia
        });

    } catch (error) {
        manejarError(error, res);
    }
}

// MANEJO DE ERRORES
function manejarError(error, res) {

    console.error(error.code || 'Error de usuarios');

    if (error.status) {
        return res.status(error.status).json({
            ok: false,
            mensaje: error.message
        });
    }

    if (error.code === '23505') {
        return res.status(409).json({
            ok: false,
            mensaje: 'No se puede registrar este usuario'
        });
    }

    if (['23514', '23502', '22P02', '22001'].includes(error.code)) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos del usuario inválidos'
        });
    }

    res.status(500).json({
        ok: false,
        mensaje: 'Error al procesar el usuario'
    });
}

module.exports = {
    listarUsuarios,
    crearUsuario,
    actualizarMembresia
};