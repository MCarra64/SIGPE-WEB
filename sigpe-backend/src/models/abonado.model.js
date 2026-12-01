import { pool } from '../config/db.js';

export const getAllAbonados = async () => {
  const query = `
    SELECT id_abonado, nombres, apellidos, telefono, direccion, fecha_registro, estado 
    FROM abonados
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

export const getAbonadoById = async (id) => {
  const query = `
    SELECT id_abonado, nombres, apellidos, telefono, direccion, fecha_registro, estado 
    FROM abonados 
    WHERE id_abonado = ?
  `;
  const [rows] = await pool.execute(query, [id]);
  return rows[0];
};

export const createAbonado = async (abonadoData) => {
  const { nombres, apellidos, telefono, direccion } = abonadoData;
  const query = `
    INSERT INTO abonados (nombres, apellidos, telefono, direccion) 
    VALUES (?, ?, ?, ?)
  `;
  const [result] = await pool.execute(query, [nombres, apellidos, telefono, direccion]);
  return result.insertId;
};

export const updateAbonado = async (id, abonadoData) => {
  const { nombres, apellidos, telefono, direccion } = abonadoData;
  const query = `
    UPDATE abonados 
    SET nombres = ?, apellidos = ?, telefono = ?, direccion = ? 
    WHERE id_abonado = ?
  `;
  const [result] = await pool.execute(query, [nombres, apellidos, telefono, direccion, id]);
  return result.affectedRows;
};

export const deleteAbonado = async (id) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [abonado] = await connection.execute(
      'SELECT id_abonado FROM abonados WHERE id_abonado = ? FOR UPDATE',
      [id]
    );
    if (abonado.length === 0) {
      await connection.rollback();
      return 0;
    }
    await connection.execute(
      "UPDATE abonados SET estado = 'Inactivo' WHERE id_abonado = ?",
      [id]
    );
    await connection.execute(
      "UPDATE cuentas_servicio SET estado = 'Inactivo' WHERE id_abonado = ?",
      [id]
    );
    await connection.commit();
    return 1;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getResidentesConEstado = async () => {
  const query = `
    SELECT 
      a.id_abonado,
      CONCAT(a.nombres, ' ', a.apellidos) AS nombre_completo,
      a.nombres,
      a.apellidos,
      a.telefono,
      a.direccion,
      a.fecha_registro,
      cs.id_cuenta,
      cs.numero_cuenta,
      cs.fecha_inicio,
      (SELECT MAX(fecha_pago) FROM pagos pg WHERE pg.id_cuenta = cs.id_cuenta) as ultimo_pago,
      
      -- Deuda total
      (
        (SELECT IFNULL(SUM(c.monto), 0) FROM cuotas c INNER JOIN periodos p ON c.id_periodo = p.id_periodo WHERE (p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio))))
        - 
        (SELECT IFNULL(SUM(monto_pagado), 0) FROM pagos pg WHERE pg.id_cuenta = cs.id_cuenta)
      ) as deuda_total,
      
      -- Deuda de mora (meses anteriores)
      (
        (SELECT IFNULL(SUM(c.monto), 0) FROM cuotas c INNER JOIN periodos p ON c.id_periodo = p.id_periodo WHERE (p.anio < YEAR(CURRENT_DATE()) OR (p.anio = YEAR(CURRENT_DATE()) AND p.mes < MONTH(CURRENT_DATE()))) AND (p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio))))
        - 
        (SELECT IFNULL(SUM(monto_pagado), 0) FROM pagos pg INNER JOIN periodos p ON pg.id_periodo = p.id_periodo WHERE pg.id_cuenta = cs.id_cuenta AND (p.anio < YEAR(CURRENT_DATE()) OR (p.anio = YEAR(CURRENT_DATE()) AND p.mes < MONTH(CURRENT_DATE()))))
      ) as deuda_mora,

      (
        SELECT GROUP_CONCAT(DISTINCT p.id_periodo) 
        FROM cuotas c 
        INNER JOIN periodos p ON c.id_periodo = p.id_periodo 
        WHERE (p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio)))
          AND c.monto > (
              SELECT IFNULL(SUM(pg.monto_pagado), 0) 
              FROM pagos pg 
              WHERE pg.id_periodo = p.id_periodo AND pg.id_cuenta = cs.id_cuenta
          )
      ) as periodos_pendientes

    FROM abonados a
    INNER JOIN cuentas_servicio cs ON a.id_abonado = cs.id_abonado
    WHERE a.estado = 'Activo'
    ORDER BY a.apellidos ASC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};