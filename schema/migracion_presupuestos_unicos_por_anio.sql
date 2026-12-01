USE sigpe_db;

-- Ejecutar una sola vez para impedir más de un presupuesto por año.
-- Primero comprueba que no existan duplicados:
-- SELECT anio, COUNT(*) AS cantidad
-- FROM presupuestos
-- GROUP BY anio
-- HAVING COUNT(*) > 1;

ALTER TABLE presupuestos
ADD UNIQUE KEY uq_presupuestos_anio (anio);
