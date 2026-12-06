const express = require('express');

const {
    listarAuditoria
} = require('../controllers/auditoria.controller');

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

// Consultar registros de auditoría
router.get(
    '/',
    autorizarRoles('owner', 'admin'),
    listarAuditoria
);

module.exports = router;