-- SIGPE: configuración administrativa persistente.
-- Ejecutar una sola vez en sigpe_db.
CREATE TABLE IF NOT EXISTS configuracion_sistema (
  clave VARCHAR(80) NOT NULL,
  valor VARCHAR(255) NOT NULL,
  descripcion VARCHAR(255) NULL,
  actualizado_en TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  actualizado_por INT NULL,
  PRIMARY KEY (clave),
  CONSTRAINT fk_configuracion_usuario
    FOREIGN KEY (actualizado_por) REFERENCES usuarios(id_usuario)
    ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO configuracion_sistema (clave, valor, descripcion)
VALUES ('cuota_mensual', '500.00', 'Monto predeterminado de la cuota mensual en lempiras')
ON DUPLICATE KEY UPDATE descripcion = VALUES(descripcion);
