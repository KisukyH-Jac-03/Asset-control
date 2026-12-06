const express = require('express');

const { rateLimit } = require('express-rate-limit');

const {
    login,
    registrarUsuario
} = require('../controllers/auth.controller');

const {
    autenticar
} = require('../middleware/auth.middleware');

const router = express.Router();

// Límite de intentos de registro
const registroLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        ok: false,
        mensaje: 'Demasiados intentos de registro. Intenta nuevamente en 15 minutos'
    }
});

// Límite de intentos de inicio de sesión
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: {
        ok: false,
        mensaje: 'Demasiados intentos de inicio de sesión'
    }
});

// Rutas públicas
router.post('/register', registroLimiter, registrarUsuario);

router.post('/login', loginLimiter, login);

// Ruta protegida
router.get('/me', autenticar, (req, res) => {
    res.json({
        ok: true,
        mensaje: 'Token válido',
        usuario: req.usuario
    });
});

module.exports = router;