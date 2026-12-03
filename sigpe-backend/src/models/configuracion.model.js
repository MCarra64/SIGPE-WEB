import { pool } from '../config/db.js';

export const getConfiguracionAdministrativa = async () => {
  const [rows] = await pool.execute(
    "SELECT clave, valor, descripcion, actualizado_en FROM configuracion_sistema ORDER BY clave"
  );
  const config = Object.fromEntries(rows.map(row => [row.clave, row.valor]));
  return {
    cuota_mensual: Number(config.cuota_mensual || 500),
    actualizado_en: rows.find(row => row.clave === 'cuota_mensual')?.actualizado_en || null
  };
};

export const actualizarCuotaMensual = async (monto, idUsuario, aplicarFuturos = false) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    await connection.execute(
      `INSERT INTO configuracion_sistema (clave, valor, descripcion, actualizado_por)
       VALUES ('cuota_mensual', ?, 'Monto predeterminado de la cuota mensual en lempiras', ?)
       ON DUPLICATE KEY UPDATE valor = VALUES(valor), actualizado_por = VALUES(actualizado_por)`,
      [Number(monto).toFixed(2), idUsuario]
    );
    let periodosActualizados = 0;
    if (aplicarFuturos) {
      const [result] = await connection.execute(`
        UPDATE cuotas c
        INNER JOIN periodos pe ON pe.id_periodo = c.id_periodo
        SET c.monto = ?
        WHERE (pe.anio > YEAR(CURRENT_DATE())
          OR (pe.anio = YEAR(CURRENT_DATE()) AND pe.mes >= MONTH(CURRENT_DATE())))
          AND NOT EXISTS (SELECT 1 FROM pagos pg WHERE pg.id_periodo = pe.id_periodo)
      `, [monto]);
      periodosActualizados = result.affectedRows;
    }
    await connection.commit();
    return { periodos_actualizados: periodosActualizados };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
