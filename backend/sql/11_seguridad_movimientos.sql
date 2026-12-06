BEGIN;

REVOKE UPDATE, DELETE, TRUNCATE
ON TABLE public.movimientos_stock
FROM asset_app_role;

GRANT SELECT, INSERT
ON TABLE public.movimientos_stock
TO asset_app_role;

COMMIT;