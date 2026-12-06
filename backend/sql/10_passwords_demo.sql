-- 10_passwords_demo.sql
-- Generación de contraseñas para usuarios de prueba

BEGIN;

UPDATE usuarios
SET password_hash = crypt(
    'AssetControl2026!',
    gen_salt('bf', 12)
)
WHERE email IN (
    'ana.admin@labnorte.test',
    'luis.op@labnorte.test',
    'sofia.owner@tallercentral.test'
);

COMMIT;