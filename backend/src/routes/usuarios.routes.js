const express = require('express');

const {
    listarUsuarios,
    crearUsuario,
    actualizarMembresia
} = require('../controllers/usuarios.controller');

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

router.get('/', listarUsuarios);

router.post(
    '/',
    autorizarRoles('owner', 'admin'),
    crearUsuario
);

router.patch(
    '/membresias/:id',
    autorizarRoles('owner', 'admin'),
    actualizarMembresia
);

module.exports = router;