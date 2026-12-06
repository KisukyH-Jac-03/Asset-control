const express = require('express');

const {
    listarPrestamos,
    crearPrestamo,
    devolverPrestamo
} = require('../controllers/prestamos.controller');

const {
    autenticar
} = require('../middleware/auth.middleware');

const {
    validarOrganizacion,
    autorizarRoles
} = require('../middleware/organizacion.middleware');

const router = express.Router();

// Seguridad del módulo
router.use(autenticar);
router.use(validarOrganizacion);

// Consultar préstamos
router.get('/', listarPrestamos);

// Registrar préstamo
router.post(
    '/',
    autorizarRoles('owner', 'admin', 'operador'),
    crearPrestamo
);

// Registrar devolución
router.patch(
    '/:id/devolver',
    autorizarRoles('owner', 'admin', 'operador'),
    devolverPrestamo
);

module.exports = router;