const express = require('express');

const {
    listarOrganizaciones,
    crearOrganizacion,
    actualizarOrganizacion
} = require('../controllers/organizaciones.controller');

const {
    autenticar
} = require('../middleware/auth.middleware');

const {
    validarOrganizacion,
    autorizarRoles
} = require('../middleware/organizacion.middleware');

const router = express.Router();

router.use(autenticar);

// Consultar organizaciones del usuario
router.get('/', listarOrganizaciones);

// Crear nueva organización
router.post('/', crearOrganizacion);

// Actualizar organización activa
router.put(
    '/',
    validarOrganizacion,
    autorizarRoles('owner'),
    actualizarOrganizacion
);

module.exports = router;