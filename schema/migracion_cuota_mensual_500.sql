-- SIGPE: actualizar la cuota mensual a L 500.
-- Ejecutar una sola vez en la base de datos activa si ya existen periodos/cuotas.
-- No modifica pagos registrados ni elimina información.
UPDATE cuotas
SET monto = 500.00,
    descripcion = CASE
      WHEN descripcion IS NULL OR descripcion = '' THEN 'Cuota mensual'
      ELSE descripcion
    END;
