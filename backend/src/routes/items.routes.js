const express = require('express');

const {
    listarItems,
    obtenerItem,
    crearItem,
    actualizarItem,
    eliminarItem
} = require('../controllers/items.controller');

const {
    autenticar
} = require('../middleware/auth.middleware');

const {
    validarOrganizacion,
    autorizarRoles
} = require('../middleware/organizacion.middleware');

const router = express.Router();

// Seguridad general del módulo
router.use(autenticar);
router.use(validarOrganizacion);

// Consultar todos los ítems
router.get('/', listarItems);

// Consultar un ítem específico
router.get('/:id', obtenerItem);

// Crear ítem
router.post(
    '/',
    autorizarRoles('owner', 'admin', 'operador'),
    crearItem
);

// Actualizar ítem
router.put(
    '/:id',
    autorizarRoles('owner', 'admin', 'operador'),
    actualizarItem
);

// Dar de baja un ítem
router.delete(
    '/:id',
    autorizarRoles('owner', 'admin'),
    eliminarItem
);

module.exports = router;