const { Pool } = require('pg');
require('dotenv').config();

// Configuración de la conexión a PostgreSQL
const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT) || 5432,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD
});

// Manejo de errores inesperados
pool.on('error', (err) => {
    console.error(
        'Error inesperado en PostgreSQL:',
        err.message
    );
});

// Ejecutar operaciones con contexto multitenant
async function ejecutarConContexto({ userId, orgId }, callback) {

    if (!userId || !orgId) {
        throw new Error('Contexto de usuario y organización requerido');
    }

    const client = await pool.connect();

    try {

        await client.query('BEGIN');

        // Contexto del usuario para auditoría
        await client.query(
            "SELECT set_config('app.current_user_id', $1, TRUE)",
            [userId]
        );

        // Contexto de la organización para RLS
        await client.query(
            "SELECT set_config('app.current_org_id', $1, TRUE)",
            [orgId]
        );

        const resultado = await callback(client);

        await client.query('COMMIT');

        return resultado;

    } catch (error) {

        await client.query('ROLLBACK');

        throw error;

    } finally {

        client.release();

    }
}

// Exportar funciones y conexión
module.exports = {
    pool,
    ejecutarConContexto
};