USE sigpe_db;

-- Permisos adicionales por usuario. El rol base conserva sus permisos originales.
ALTER TABLE usuarios
  ADD COLUMN permisos_extra JSON NULL AFTER id_rol;
