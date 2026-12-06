const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Conexión a PostgreSQL
const { pool } = require('./db');

// Importar módulos de rutas
const authRoutes = require('./routes/auth.routes');
const categoriasRoutes = require('./routes/categorias.routes');
const ubicacionesRoutes = require('./routes/ubicaciones.routes');
const itemsRoutes = require('./routes/items.routes');
const prestamosRoutes = require('./routes/prestamos.routes');
const movimientosRoutes = require('./routes/movimientos.routes');
const auditoriaRoutes = require('./routes/auditoria.routes');
const usuariosRoutes = require('./routes/usuarios.routes');
const organizacionesRoutes = require('./routes/organizaciones.routes');


// Configuración del servidor
const app = express();
const PORT = process.env.PORT || 3000;

// Validar configuración JWT
if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET no está configurado');
}

// Middlewares globales
app.use(cors());
app.use(express.json());

// ==========================================
// RUTA PRINCIPAL
// ==========================================

app.get('/', (req, res) => {
    res.json({
        ok: true,
        aplicacion: 'AssetControl API',
        version: '1.0.0',
        mensaje: 'Servidor funcionando correctamente'
    });
});

// ==========================================
// ESTADO DEL SERVIDOR
// ==========================================

app.get('/api/health', async (req, res) => {
    try {
        const resultado = await pool.query(`
            SELECT
                NOW() AS hora_servidor,
                current_database() AS bd,
                current_user AS rol_bd
        `);

        res.json({
            ok: true,
            mensaje: 'Servidor y base de datos conectados correctamente',
            data: resultado.rows[0]
        });

    } catch (error) {
        console.error(error.message);

        res.status(500).json({
            ok: false,
            mensaje: 'No se pudo consultar la base de datos'
        });
    }
});

// ==========================================
// MÓDULOS DE LA API
// ==========================================

app.use('/api/auth', authRoutes);
app.use('/api/categorias', categoriasRoutes);
app.use('/api/ubicaciones', ubicacionesRoutes);
app.use('/api/items', itemsRoutes);
app.use('/api/prestamos', prestamosRoutes);
app.use('/api/movimientos', movimientosRoutes);
app.use('/api/auditoria', auditoriaRoutes);
app.use('/api/usuarios', usuariosRoutes);
app.use('/api/organizaciones', organizacionesRoutes);

// ==========================================
// RUTAS NO ENCONTRADAS
// ==========================================

app.use((req, res) => {
    res.status(404).json({
        ok: false,
        mensaje: 'Ruta no encontrada'
    });
});

// ==========================================
// INICIAR SERVIDOR
// ==========================================

app.listen(PORT, () => {
    console.log(
        `Servidor AssetControl corriendo en http://localhost:${PORT}`
    );
});