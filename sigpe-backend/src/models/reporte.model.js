import { pool } from '../config/db.js';

export const getInfoCuenta = async (id_cuenta) => {
  const query = `
    SELECT 
      c.id_cuenta, 
      c.numero_cuenta, 
      CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
      a.telefono
    FROM cuentas_servicio c
    INNER JOIN abonados a ON c.id_abonado = a.id_abonado
    WHERE c.id_cuenta = ?
  `;
  const [rows] = await pool.execute(query, [id_cuenta]);
  return rows[0];
};

export const getHistorialCuenta = async (id_cuenta) => {
  const query = `
    SELECT 
      p.id_periodo,
      p.mes,
      p.anio,
      c.monto AS monto_esperado,
      c.descripcion AS concepto,
      IFNULL(SUM(pg.monto_pagado), 0) AS monto_pagado
    FROM periodos p
    INNER JOIN cuotas c ON c.id_periodo = p.id_periodo
    INNER JOIN cuentas_servicio cs ON cs.id_cuenta = ?
    LEFT JOIN pagos pg ON pg.id_periodo = p.id_periodo AND pg.id_cuenta = ?
    WHERE (p.anio > YEAR(cs.fecha_inicio) OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio)))
    GROUP BY p.id_periodo, p.mes, p.anio, c.monto, c.descripcion
    ORDER BY p.anio DESC, p.mes DESC
  `;
  const [rows] = await pool.execute(query, [id_cuenta, id_cuenta]);
  return rows;
};


export const getResumenCajaHoy = async () => {
  const query = `
    SELECT 
      COUNT(id_pago) AS cantidad_transacciones,
      IFNULL(SUM(monto_pagado), 0) AS total_recaudado
    FROM pagos
    WHERE DATE(fecha_pago) = CURRENT_DATE()
  `;
  const [rows] = await pool.execute(query);
  return rows[0];
};

export const getDetallePagosHoy = async () => {
  const query = `
    SELECT 
      p.id_pago,
      p.numero_recibo,
      p.monto_pagado,
      p.fecha_pago,
      cs.numero_cuenta,
      CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
      CONCAT(u.nombre, ' ', u.apellido) AS nombre_cajero
    FROM pagos p
    INNER JOIN cuentas_servicio cs ON p.id_cuenta = cs.id_cuenta
    INNER JOIN abonados a ON cs.id_abonado = a.id_abonado
    INNER JOIN usuarios u ON p.id_usuario = u.id_usuario
    WHERE DATE(p.fecha_pago) = CURRENT_DATE()
    ORDER BY p.fecha_pago DESC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

export const getReporteMorosos = async () => {
  const query = `
    SELECT 
      a.id_abonado,
      CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
      a.telefono,
      cs.id_cuenta,
      cs.numero_cuenta,
      p.id_periodo,
      p.mes AS periodo_mes,
      p.anio AS periodo_anio,
      c.monto AS monto_debido
    FROM cuentas_servicio cs
    INNER JOIN abonados a ON cs.id_abonado = a.id_abonado
    CROSS JOIN periodos p
    INNER JOIN cuotas c ON c.id_periodo = p.id_periodo
    LEFT JOIN pagos pg ON pg.id_cuenta = cs.id_cuenta AND pg.id_periodo = p.id_periodo
    WHERE pg.id_pago IS NULL 
      AND cs.estado = 'Activo'
    ORDER BY p.anio DESC, p.mes DESC, a.apellidos ASC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

export const getDashboardStats = async () => {
  try {
    // 1. Caja del día (Recaudado hoy)
    const [cajaHoy] = await pool.execute(`
      SELECT IFNULL(SUM(monto_pagado), 0) AS total 
      FROM pagos WHERE CAST(fecha_pago AS DATE) = CURDATE()
    `);

    // 2. Total de cuentas activas
    const [totalCuentas] = await pool.execute(`
      SELECT COUNT(id_cuenta) AS total FROM cuentas_servicio WHERE estado = 'Activo'
    `);

    // 3. Calcular Deudores y Deuda Total Real
    // Busca todas las cuentas, calcula su deuda histórica válida y filtra las que deben > 0
    const [deudores] = await pool.execute(`
      SELECT 
        COUNT(DISTINCT t.id_cuenta) AS cantidad_deudores,
        IFNULL(SUM(t.total_deuda), 0) AS deuda_total
      FROM (
        SELECT 
          cs.id_cuenta,
          SUM(c.monto - IFNULL((
              SELECT SUM(p.monto_pagado) 
              FROM pagos p 
              WHERE p.id_periodo = pe.id_periodo AND p.id_cuenta = cs.id_cuenta
          ), 0)) AS total_deuda
        FROM cuentas_servicio cs
        CROSS JOIN periodos pe
        INNER JOIN cuotas c ON c.id_periodo = pe.id_periodo
        WHERE (pe.anio > YEAR(cs.fecha_inicio) OR (pe.anio = YEAR(cs.fecha_inicio) AND pe.mes >= MONTH(cs.fecha_inicio)))
        GROUP BY cs.id_cuenta
        HAVING total_deuda > 0
      ) t
    `);

    // Calcular Al Día
    const totalActivos = totalCuentas[0].total;
    const totalDeudores = deudores[0].cantidad_deudores;
    const alDia = Math.max(0, totalActivos - totalDeudores);

    // 4. Últimos 5 pagos
    const [actividades] = await pool.execute(`
      SELECT 
        p.id_pago, p.monto_pagado, p.fecha_pago, p.numero_recibo,
        CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
        cs.numero_cuenta
      FROM pagos p
      INNER JOIN cuentas_servicio cs ON p.id_cuenta = cs.id_cuenta
      INNER JOIN abonados a ON cs.id_abonado = a.id_abonado
      ORDER BY p.fecha_pago DESC, p.id_pago DESC
      LIMIT 5
    `);

    // 5. Gráfica (Últimos 6 meses)
    const [ingresosMeses] = await pool.execute(`
      SELECT DATE_FORMAT(fecha_pago, '%Y-%m') AS mes_anio, SUM(monto_pagado) AS total
      FROM pagos WHERE fecha_pago >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
      GROUP BY mes_anio ORDER BY mes_anio ASC
    `);

    const [gastosMeses] = await pool.execute(`
      SELECT DATE_FORMAT(fecha, '%Y-%m') AS mes_anio, SUM(monto) AS total
      FROM gastos WHERE fecha >= DATE_SUB(CURRENT_DATE(), INTERVAL 6 MONTH)
      GROUP BY mes_anio ORDER BY mes_anio ASC
    `);

    return {
      caja_hoy: cajaHoy[0].total,
      total_abonados: totalActivos,
      al_dia: alDia,
      deudores: deudores[0],
      actividades: actividades,
      ingresos_meses: ingresosMeses,
      gastos_meses: gastosMeses
    };
  } catch (error) {
    console.error("Error en getDashboardStats:", error);
    throw error;
  }
};