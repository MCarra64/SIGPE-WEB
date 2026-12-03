-- Ejecutar una sola vez en la base de datos sigpe_db.
ALTER TABLE categorias_gasto
  ADD COLUMN icono VARCHAR(50) NOT NULL DEFAULT 'category';
