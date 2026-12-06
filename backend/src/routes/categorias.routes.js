const express = require('express');

const {
    listarCategorias,
    crearCategoria,
    actualizarCategoria,
    eliminarCategoria
} = require('../controllers/categorias.controller');

const {
    autenticar
} = require('../middleware/auth.middleware');

const {
    validarOrganizacion,
    autorizarRoles
} = require('../middleware/organizacion.middleware');

const router = express.Router();

// Seguridad para todas las rutas de categorías
router.use(autenticar);
router.use(validarOrganizacion);

// Consultar categorías
router.get('/', listarCategorias);

// Crear categoría
router.post(
    '/',
    autorizarRoles('owner', 'admin'),
    crearCategoria
);

// Actualizar categoría
router.put(
    '/:id',
    autorizarRoles('owner', 'admin'),
    actualizarCategoria
);

// Eliminar categoría
router.delete(
    '/:id',
    autorizarRoles('owner', 'admin'),
    eliminarCategoria
);

module.exports = router;