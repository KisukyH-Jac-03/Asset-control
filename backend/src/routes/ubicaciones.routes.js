const express = require('express');

const {
    listarUbicaciones,
    crearUbicacion,
    actualizarUbicacion,
    eliminarUbicacion
} = require('../controllers/ubicaciones.controller');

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

router.get('/', listarUbicaciones);

router.post(
    '/',
    autorizarRoles('owner', 'admin'),
    crearUbicacion
);

router.put(
    '/:id',
    autorizarRoles('owner', 'admin'),
    actualizarUbicacion
);

router.delete(
    '/:id',
    autorizarRoles('owner', 'admin'),
    eliminarUbicacion
);

module.exports = router;