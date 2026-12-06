const express = require('express');

const {
    listarMovimientos,
    crearMovimiento
} = require('../controllers/movimientos.controller');

const {
    autenticar
} = require('../middleware/auth.middleware');

const {
    validarOrganizacion,
    autorizarRoles
} = require('../middleware/organizacion.middleware');

const router = express.Router();

router.use(autenticar);
router.use(validarOrganizacion);

// Consultar historial
router.get('/', listarMovimientos);

// Registrar movimiento
router.post(
    '/',
    autorizarRoles('owner', 'admin', 'operador'),
    crearMovimiento
);

module.exports = router;