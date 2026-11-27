-- La llave secreta del servidor (service_role) se usa solo en el webhook de pagos.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
