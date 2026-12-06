const { pool } = require('../db');

// Verificar pertenencia a una organización
async function validarOrganizacion(req, res, next) {

    try {

        const organizacionId = req.headers['x-organizacion-id'];
        const usuarioId = req.usuario.id;

        // Validar formato UUID
        const uuidRegex =
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

        if (
            typeof organizacionId !== 'string' ||
            !uuidRegex.test(organizacionId)
        ) {
            return res.status(400).json({
                ok: false,
                mensaje: 'Organización inválida o no especificada'
            });
        }

        // Consultar membresía activa
        const resultado = await pool.query(
            `SELECT
                m.organizacion_id,
                m.rol,
                o.nombre
             FROM membresias_organizacion m
             INNER JOIN organizaciones o
                ON o.id = m.organizacion_id
             INNER JOIN usuarios u
                ON u.id = m.usuario_id
             WHERE m.usuario_id = $1
             AND m.organizacion_id = $2
             AND m.activa = TRUE
             AND o.activa = TRUE
             AND u.activo = TRUE`,
            [usuarioId, organizacionId]
        );

        // Denegar acceso si no existe membresía
        if (resultado.rows.length === 0) {
            return res.status(403).json({
                ok: false,
                mensaje: 'No tienes acceso a esta organización'
            });
        }

        const membresia = resultado.rows[0];

        // Establecer contexto de la organización
        req.organizacion = {
            id: membresia.organizacion_id,
            nombre: membresia.nombre,
            rol: membresia.rol
        };

        next();

    } catch (error) {

        console.error('Error de autorización:', error.message);

        return res.status(500).json({
            ok: false,
            mensaje: 'Error interno del servidor'
        });

    }
}

// Verificar permisos según el rol
function autorizarRoles(...rolesPermitidos) {

    return (req, res, next) => {

        if (
            !req.organizacion ||
            !rolesPermitidos.includes(req.organizacion.rol)
        ) {
            return res.status(403).json({
                ok: false,
                mensaje: 'Permisos insuficientes'
            });
        }

        next();
    };
}

module.exports = {
    validarOrganizacion,
    autorizarRoles
};