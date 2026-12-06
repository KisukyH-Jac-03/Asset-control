const { ejecutarConContexto } = require('../db');

// CONSULTAR REGISTROS DE AUDITORÍA
async function listarAuditoria(req, res) {

    try {
        const registros = await ejecutarConContexto(
            {
                userId: req.usuario.id,
                orgId: req.organizacion.id
            },
            async (client) => {

                const resultado = await client.query(`
                    SELECT
                        a.id,
                        a.organizacion_id,
                        a.usuario_id,
                        u.nombre_completo AS usuario,
                        a.tabla_afectada,
                        a.registro_id,
                        a.operacion,
                        a.datos_anteriores,
                        a.datos_nuevos,
                        a.creado_en
                    FROM auditoria_logs a
                    LEFT JOIN usuarios u
                        ON u.id = a.usuario_id
                    WHERE a.organizacion_id = $1
                    ORDER BY a.id DESC
                    LIMIT 200
                `, [req.organizacion.id]);

                return resultado.rows;
            }
        );

        res.json({
            ok: true,
            total: registros.length,
            registros
        });

    } catch (error) {

        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'Error al consultar la auditoría'
        });
    }
}

module.exports = {
    listarAuditoria
};