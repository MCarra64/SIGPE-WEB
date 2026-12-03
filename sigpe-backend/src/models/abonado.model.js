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
      a.estado AS estado_abonado,
      cs.id_cuenta,
      cs.numero_cuenta,
      cs.fecha_inicio,
      (SELECT MAX(fecha_pago) FROM pagos pg WHERE pg.id_cuenta = cs.id_cuenta) as ultimo_pago,
      
      -- Deuda total
      (
        (SELECT IFNULL(SUM(c.monto), 0) FROM cuotas c INNER JOIN periodos p ON c.id_periodo = p.id_periodo WHERE ((p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio))) OR EXISTS (SELECT 1 FROM pagos pg_h WHERE pg_h.id_cuenta = cs.id_cuenta AND pg_h.id_periodo = p.id_periodo)))
        - 
        (SELECT IFNULL(SUM(pg.monto_pagado), 0)
         FROM pagos pg
         INNER JOIN periodos pp ON pp.id_periodo = pg.id_periodo
         WHERE pg.id_cuenta = cs.id_cuenta
           AND (pp.anio > YEAR(cs.fecha_inicio) OR (pp.anio = YEAR(cs.fecha_inicio) AND pp.mes >= MONTH(cs.fecha_inicio))))
      ) as deuda_total,
      
      -- Deuda de mora (meses anteriores)
      (
        (SELECT IFNULL(SUM(c.monto), 0) FROM cuotas c INNER JOIN periodos p ON c.id_periodo = p.id_periodo WHERE (p.anio < YEAR(CURRENT_DATE()) OR (p.anio = YEAR(CURRENT_DATE()) AND p.mes < MONTH(CURRENT_DATE()))) AND ((p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio))) OR EXISTS (SELECT 1 FROM pagos pg_h WHERE pg_h.id_cuenta = cs.id_cuenta AND pg_h.id_periodo = p.id_periodo)))
        - 
        (SELECT IFNULL(SUM(monto_pagado), 0) FROM pagos pg INNER JOIN periodos p ON pg.id_periodo = p.id_periodo WHERE pg.id_cuenta = cs.id_cuenta
             AND (p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio)))
             AND (p.anio < YEAR(CURRENT_DATE()) OR (p.anio = YEAR(CURRENT_DATE()) AND p.mes < MONTH(CURRENT_DATE()))))
      ) as deuda_mora,

      (
        SELECT GROUP_CONCAT(DISTINCT p.id_periodo) 
        FROM cuotas c 
        INNER JOIN periodos p ON c.id_periodo = p.id_periodo 
        WHERE ((p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio))) OR EXISTS (SELECT 1 FROM pagos pg_h WHERE pg_h.id_cuenta = cs.id_cuenta AND pg_h.id_periodo = p.id_periodo))
          AND c.monto > (
              SELECT IFNULL(SUM(pg.monto_pagado), 0) 
              FROM pagos pg 
              WHERE pg.id_periodo = p.id_periodo AND pg.id_cuenta = cs.id_cuenta
          )
      ) as periodos_pendientes

    FROM abonados a
    INNER JOIN cuentas_servicio cs ON a.id_abonado = cs.id_abonado
    ORDER BY a.apellidos ASC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};
export const getAbonadosInactivos = async () => {
  const [rows] = await pool.execute(
    "SELECT a.id_abonado, a.nombres, a.apellidos, a.telefono, a.direccion, cs.id_cuenta, cs.numero_cuenta, cs.fecha_inicio FROM abonados a LEFT JOIN cuentas_servicio cs ON cs.id_abonado = a.id_abonado WHERE a.estado = 'Inactivo' ORDER BY a.apellidos ASC, a.nombres ASC"
  );
  return rows;
};

export const reactivarAbonado = async (id, mes, anio) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [abonados] = await connection.execute("SELECT id_abonado FROM abonados WHERE id_abonado = ? AND estado = 'Inactivo' FOR UPDATE", [id]);
    if (!abonados.length) { await connection.rollback(); return false; }

    let montoCuota = 500;
    try {
      const [config] = await connection.execute("SELECT valor FROM configuracion_sistema WHERE clave = 'cuota_mensual' LIMIT 1");
      montoCuota = Number(config[0]?.valor || 500);
    } catch (errorConfig) {
      if (errorConfig.code !== 'ER_NO_SUCH_TABLE') throw errorConfig;
    }

    const hoy = new Date();
    const anioActual = hoy.getFullYear();
    const mesActual = hoy.getMonth() + 1;
    let anioPeriodo = anio;
    let mesPeriodo = mes;
    while (anioPeriodo < anioActual || (anioPeriodo === anioActual && mesPeriodo <= mesActual)) {
      const [periodos] = await connection.execute('SELECT id_periodo FROM periodos WHERE mes = ? AND anio = ? LIMIT 1', [mesPeriodo, anioPeriodo]);
      let idPeriodo = periodos[0]?.id_periodo;
      if (!idPeriodo) {
        const fechaInicioPeriodo = anioPeriodo + '-' + String(mesPeriodo).padStart(2, '0') + '-01';
        const ultimoDia = new Date(anioPeriodo, mesPeriodo, 0).getDate();
        const fechaFin = anioPeriodo + '-' + String(mesPeriodo).padStart(2, '0') + '-' + ultimoDia;
        const [nuevoPeriodo] = await connection.execute('INSERT INTO periodos (mes, anio, fecha_inicio, fecha_fin) VALUES (?, ?, ?, ?)', [mesPeriodo, anioPeriodo, fechaInicioPeriodo, fechaFin]);
        idPeriodo = nuevoPeriodo.insertId;
      }
      const [cuotas] = await connection.execute('SELECT id_cuota FROM cuotas WHERE id_periodo = ? LIMIT 1', [idPeriodo]);
      if (!cuotas.length) {
        await connection.execute('INSERT INTO cuotas (id_periodo, monto, descripcion, estado) VALUES (?, ?, ?, ?)', [idPeriodo, montoCuota, 'Cuota Mensual ' + mesPeriodo + '/' + anioPeriodo, 'Pendiente']);
      }
      mesPeriodo += 1;
      if (mesPeriodo > 12) { mesPeriodo = 1; anioPeriodo += 1; }
    }

    const fechaInicioCuenta = anio + '-' + String(mes).padStart(2, '0') + '-01';
    const [cuentas] = await connection.execute('SELECT id_cuenta FROM cuentas_servicio WHERE id_abonado = ? ORDER BY id_cuenta DESC LIMIT 1 FOR UPDATE', [id]);
    if (cuentas.length) {
      await connection.execute("UPDATE cuentas_servicio SET estado = 'Activo', fecha_inicio = ? WHERE id_cuenta = ?", [fechaInicioCuenta, cuentas[0].id_cuenta]);
    } else {
      const numeroCuenta = 'SRV-' + id + '-' + Date.now().toString().slice(-6);
      await connection.execute("INSERT INTO cuentas_servicio (id_abonado, numero_cuenta, fecha_inicio, estado) VALUES (?, ?, ?, 'Activo')", [id, numeroCuenta, fechaInicioCuenta]);
    }
    await connection.execute("UPDATE abonados SET estado = 'Activo' WHERE id_abonado = ?", [id]);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
