const jwt = require('jsonwebtoken');
const { pool } = require('../db');

// Controlador de inicio de sesión
async function login(req, res) {
    try {
        const { email, password } = req.body;

        // Validar los datos recibidos
        if (
            typeof email !== 'string' ||
            typeof password !== 'string' ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Correo y contraseña obligatorios'
            });
        }

        // Buscar usuario y verificar contraseña
        const resultado = await pool.query(
            `SELECT id, email, nombre_completo
             FROM usuarios
             WHERE email = $1
             AND activo = TRUE
             AND password_hash = crypt($2, password_hash)`,
            [email.trim().toLowerCase(), password]
        );

        if (resultado.rows.length === 0) {
            return res.status(401).json({
                ok: false,
                mensaje: 'Credenciales incorrectas'
            });
        }

        const usuario = resultado.rows[0];

        // Consultar organizaciones autorizadas
        const membresias = await pool.query(
            `SELECT
                o.id AS organizacion_id,
                o.nombre,
                m.rol
             FROM membresias_organizacion m
             INNER JOIN organizaciones o
                ON o.id = m.organizacion_id
             WHERE m.usuario_id = $1
             AND m.activa = TRUE
             AND o.activa = TRUE`,
            [usuario.id]
        );

        // Generar token de autenticación
        const token = jwt.sign(
            { sub: usuario.id },
            process.env.JWT_SECRET,
            {
                algorithm: 'HS256',
                expiresIn: process.env.JWT_EXPIRES_IN || '8h'
            }
        );

        return res.status(200).json({
            ok: true,
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario,
            organizaciones: membresias.rows
        });

    } catch (error) {
        console.error('Error de autenticación:', error.message);

        return res.status(500).json({
            ok: false,
            mensaje: 'Error interno del servidor'
        });
    }
}

// REGISTRO PÚBLICO DE USUARIOS
async function registrarUsuario(req, res) {

    const {
        email,
        nombreCompleto,
        password
    } = req.body || {};

    // Validar datos de entrada
    if (
        typeof email !== 'string' ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof nombreCompleto !== 'string' ||
        nombreCompleto.trim().length < 3 ||
        typeof password !== 'string' ||
        password.length < 12 ||
        Buffer.byteLength(password, 'utf8') > 72
    ) {
        return res.status(400).json({
            ok: false,
            mensaje: 'Datos inválidos. La contraseña debe tener al menos 12 caracteres'
        });
    }

    try {

        const resultado = await pool.query(`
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
            RETURNING
                id,
                email,
                nombre_completo,
                activo,
                creado_en
        `, [
            email.trim().toLowerCase(),
            nombreCompleto.trim(),
            password
        ]);

        res.status(201).json({
            ok: true,
            mensaje: 'Cuenta creada correctamente',
            usuario: resultado.rows[0]
        });

    } catch (error) {

        console.error(error.code || 'Error de registro');

        if (error.code === '23505') {
            return res.status(409).json({
                ok: false,
                mensaje: 'No se pudo registrar este correo'
            });
        }

        if (['22001', '23514', '23502'].includes(error.code)) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Datos de registro inválidos'
            });
        }

        res.status(500).json({
            ok: false,
            mensaje: 'Error al registrar el usuario'
        });
    }
}

module.exports = {
    login,
    registrarUsuario
};