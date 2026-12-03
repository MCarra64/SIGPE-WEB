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
       OR EXISTS (
         SELECT 1
         FROM pagos pg_historico
         WHERE pg_historico.id_cuenta = cs.id_cuenta
           AND pg_historico.id_periodo = p.id_periodo
       )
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
      GREATEST(c.monto - IFNULL(pg.total_pagado, 0), 0) AS monto_debido
    FROM cuentas_servicio cs
    INNER JOIN abonados a ON cs.id_abonado = a.id_abonado
    INNER JOIN periodos p
      ON (p.anio > YEAR(cs.fecha_inicio)
          OR (p.anio = YEAR(cs.fecha_inicio) AND p.mes >= MONTH(cs.fecha_inicio)))
    INNER JOIN cuotas c ON c.id_periodo = p.id_periodo
    LEFT JOIN (
      SELECT id_cuenta, id_periodo, SUM(monto_pagado) AS total_pagado
      FROM pagos
      GROUP BY id_cuenta, id_periodo
    ) pg ON pg.id_cuenta = cs.id_cuenta AND pg.id_periodo = p.id_periodo
    WHERE cs.estado = 'Activo'
      AND a.estado = 'Activo'
      AND (p.anio < YEAR(CURRENT_DATE())
           OR (p.anio = YEAR(CURRENT_DATE()) AND p.mes < MONTH(CURRENT_DATE())))
      AND c.monto > IFNULL(pg.total_pagado, 0)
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
          SUM(GREATEST(c.monto - IFNULL((
              SELECT SUM(p.monto_pagado) 
              FROM pagos p 
              WHERE p.id_periodo = pe.id_periodo AND p.id_cuenta = cs.id_cuenta
          ), 0), 0)) AS total_deuda
        FROM cuentas_servicio cs
        CROSS JOIN periodos pe
        INNER JOIN cuotas c ON c.id_periodo = pe.id_periodo
        WHERE cs.estado = 'Activo'
          AND EXISTS (SELECT 1 FROM abonados a WHERE a.id_abonado = cs.id_abonado AND a.estado = 'Activo')
          AND (pe.anio > YEAR(cs.fecha_inicio) OR (pe.anio = YEAR(cs.fecha_inicio) AND pe.mes >= MONTH(cs.fecha_inicio)))
          AND (pe.anio < YEAR(CURRENT_DATE()) OR (pe.anio = YEAR(CURRENT_DATE()) AND pe.mes <= MONTH(CURRENT_DATE())))
        GROUP BY cs.id_cuenta
        HAVING SUM(CASE WHEN pe.anio < YEAR(CURRENT_DATE()) OR (pe.anio = YEAR(CURRENT_DATE()) AND pe.mes < MONTH(CURRENT_DATE())) THEN GREATEST(c.monto - IFNULL((SELECT SUM(p2.monto_pagado) FROM pagos p2 WHERE p2.id_periodo = pe.id_periodo AND p2.id_cuenta = cs.id_cuenta), 0), 0) ELSE 0 END) > 0
      ) t
    `);

    // Cinco cuentas con mayor deuda pendiente, considerando pagos parciales.
    const [topDeudores] = await pool.execute(`
      SELECT
        cs.id_cuenta,
        cs.numero_cuenta,
        CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
        SUM(GREATEST(c.monto - IFNULL(pg.total_pagado, 0), 0)) AS total_deuda
      FROM cuentas_servicio cs
      INNER JOIN abonados a ON a.id_abonado = cs.id_abonado
      INNER JOIN periodos pe
        ON (pe.anio > YEAR(cs.fecha_inicio)
            OR (pe.anio = YEAR(cs.fecha_inicio) AND pe.mes >= MONTH(cs.fecha_inicio)))
      INNER JOIN cuotas c ON c.id_periodo = pe.id_periodo
      LEFT JOIN (
        SELECT id_cuenta, id_periodo, SUM(monto_pagado) AS total_pagado
        FROM pagos
        GROUP BY id_cuenta, id_periodo
      ) pg ON pg.id_cuenta = cs.id_cuenta AND pg.id_periodo = pe.id_periodo
      WHERE cs.estado = 'Activo'
        AND a.estado = 'Activo'
        AND (pe.anio < YEAR(CURRENT_DATE())
             OR (pe.anio = YEAR(CURRENT_DATE()) AND pe.mes < MONTH(CURRENT_DATE())))
      GROUP BY cs.id_cuenta, cs.numero_cuenta, a.nombres, a.apellidos
      HAVING total_deuda > 0
      ORDER BY total_deuda DESC
      LIMIT 5
    `);

    // Calcular Al Día
    const totalActivos = totalCuentas[0].total;
    const totalDeudores = deudores[0].cantidad_deudores;
    const alDia = Math.max(0, totalActivos - totalDeudores);

    // 4. Actividad reciente: pagos y gastos en una sola línea de tiempo.
    const [actividades] = await pool.execute(`
      SELECT *
      FROM (
        SELECT
          p.id_pago AS id_actividad,
          'pago' AS tipo,
          p.fecha_pago AS fecha,
          p.monto_pagado AS monto,
          CONCAT('Pago recibido · ', cs.numero_cuenta) AS titulo,
          CONCAT(CONCAT(a.nombres, ' ', a.apellidos), ' · Recibo ', COALESCE(p.numero_recibo, 'Sin número')) AS detalle,
          cs.id_cuenta,
          NULL AS id_gasto
        FROM pagos p
        INNER JOIN cuentas_servicio cs ON p.id_cuenta = cs.id_cuenta
        INNER JOIN abonados a ON cs.id_abonado = a.id_abonado

        UNION ALL

        SELECT
          g.id_gasto AS id_actividad,
          'gasto' AS tipo,
          g.fecha AS fecha,
          g.monto AS monto,
          CONCAT('Gasto registrado · ', cg.nombre) AS titulo,
          COALESCE(NULLIF(g.titular, ''), g.descripcion) AS detalle,
          NULL AS id_cuenta,
          g.id_gasto
        FROM gastos g
        INNER JOIN categorias_gasto cg ON g.id_categoria_gasto = cg.id_categoria_gasto

        UNION ALL

        SELECT
          a.id_abonado AS id_actividad,
          'abonado' AS tipo,
          a.fecha_registro AS fecha,
          0 AS monto,
          'Nuevo abonado registrado' AS titulo,
          CONCAT(a.nombres, ' ', a.apellidos, ' · ', COALESCE(a.direccion, 'Sin dirección')) AS detalle,
          cs.id_cuenta,
          NULL AS id_gasto
        FROM abonados a
        LEFT JOIN cuentas_servicio cs ON cs.id_abonado = a.id_abonado
        WHERE a.estado = 'Activo'
      ) actividad
      ORDER BY fecha DESC, id_actividad DESC
      LIMIT 10
    `);

    // 5. Gráfica (Últimos 6 meses)
    const [ingresosMeses] = await pool.execute(`
      SELECT DATE_FORMAT(fecha_pago, '%Y-%m') AS mes_anio, SUM(monto_pagado) AS total
      FROM pagos WHERE fecha_pago >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), INTERVAL 5 MONTH), '%Y-%m-01')
      GROUP BY mes_anio ORDER BY mes_anio ASC
    `);

    const [gastosMeses] = await pool.execute(`
      SELECT DATE_FORMAT(fecha, '%Y-%m') AS mes_anio, SUM(monto) AS total
      FROM gastos WHERE fecha >= DATE_FORMAT(DATE_SUB(CURRENT_DATE(), INTERVAL 5 MONTH), '%Y-%m-01')
      GROUP BY mes_anio ORDER BY mes_anio ASC
    `);

    return {
      caja_hoy: cajaHoy[0].total,
      total_abonados: totalActivos,
      al_dia: alDia,
      deudores: deudores[0],
      top_deudores: topDeudores,
      actividades: actividades,
      ingresos_meses: ingresosMeses,
      gastos_meses: gastosMeses
    };
  } catch (error) {
    console.error("Error en getDashboardStats:", error);
    throw error;
  }
};


export const getActividadCompleta = async () => {
  const [rows] = await pool.execute(`
    SELECT *
    FROM (
      SELECT
        p.id_pago AS id_actividad,
        'pago' AS tipo,
        p.fecha_pago AS fecha,
        p.monto_pagado AS monto,
        CONCAT('Pago recibido · ', cs.numero_cuenta) AS titulo,
        CONCAT(a.nombres, ' ', a.apellidos, ' · Recibo ', COALESCE(p.numero_recibo, 'Sin número')) AS detalle,
        cs.id_cuenta,
        NULL AS id_gasto
      FROM pagos p
      INNER JOIN cuentas_servicio cs ON cs.id_cuenta = p.id_cuenta
      INNER JOIN abonados a ON a.id_abonado = cs.id_abonado

      UNION ALL

      SELECT
        g.id_gasto AS id_actividad,
        'gasto' AS tipo,
        g.fecha AS fecha,
        g.monto AS monto,
        CONCAT('Gasto registrado · ', cg.nombre) AS titulo,
        COALESCE(NULLIF(g.titular, ''), g.descripcion) AS detalle,
        NULL AS id_cuenta,
        g.id_gasto
      FROM gastos g
      INNER JOIN categorias_gasto cg ON cg.id_categoria_gasto = g.id_categoria_gasto

      UNION ALL

      SELECT
        a.id_abonado AS id_actividad,
        'abonado' AS tipo,
        a.fecha_registro AS fecha,
        0 AS monto,
        'Nuevo abonado registrado' AS titulo,
        CONCAT(a.nombres, ' ', a.apellidos, ' · ', COALESCE(a.direccion, 'Sin dirección')) AS detalle,
        cs.id_cuenta,
        NULL AS id_gasto
      FROM abonados a
      LEFT JOIN cuentas_servicio cs ON cs.id_abonado = a.id_abonado
      WHERE a.estado = 'Activo'
    ) actividad
    ORDER BY fecha DESC, id_actividad DESC
    LIMIT 200
  `);
  return rows;
};

export const getReporteCompleto = async () => {
  const [aniosDisponibles] = await pool.execute(`
    SELECT DISTINCT anio FROM (
      SELECT YEAR(fecha_pago) AS anio FROM pagos
      UNION ALL SELECT YEAR(fecha) AS anio FROM gastos
      UNION ALL SELECT anio FROM presupuestos
      UNION ALL SELECT YEAR(fecha_registro) AS anio FROM abonados
      UNION ALL SELECT anio FROM periodos WHERE EXISTS (
        SELECT 1 FROM cuotas c WHERE c.id_periodo = periodos.id_periodo
      )
    ) registros
    WHERE anio IS NOT NULL
    ORDER BY anio DESC
  `);

  const [resumen] = await pool.execute(`
    SELECT
      (SELECT IFNULL(SUM(monto_pagado), 0) FROM pagos) AS total_recaudado,
      (SELECT IFNULL(SUM(monto), 0) FROM gastos) AS total_gastado,
      (SELECT COUNT(*) FROM abonados WHERE estado = 'Activo') AS abonados_activos,
      (SELECT COUNT(*) FROM cuentas_servicio WHERE estado = 'Activo') AS cuentas_activas
  `);

  const [flujoMensual] = await pool.execute(`
    SELECT mes_anio, SUM(ingresos) AS ingresos, SUM(egresos) AS egresos
    FROM (
      SELECT DATE_FORMAT(fecha_pago, '%Y-%m') AS mes_anio,
             SUM(monto_pagado) AS ingresos, 0 AS egresos
      FROM pagos
      WHERE fecha_pago >= DATE_SUB(CURRENT_DATE(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(fecha_pago, '%Y-%m')
      UNION ALL
      SELECT DATE_FORMAT(fecha, '%Y-%m') AS mes_anio,
             0 AS ingresos, SUM(monto) AS egresos
      FROM gastos
      WHERE fecha >= DATE_SUB(CURRENT_DATE(), INTERVAL 12 MONTH)
      GROUP BY DATE_FORMAT(fecha, '%Y-%m')
    ) movimientos
    GROUP BY mes_anio
    ORDER BY mes_anio ASC
  `);

  const [gastosPorCategoria] = await pool.execute(`
    SELECT cg.nombre AS categoria, COUNT(g.id_gasto) AS cantidad,
           IFNULL(SUM(g.monto), 0) AS total
    FROM categorias_gasto cg
    LEFT JOIN gastos g ON g.id_categoria_gasto = cg.id_categoria_gasto
    GROUP BY cg.id_categoria_gasto, cg.nombre
    ORDER BY total DESC, cg.nombre ASC
  `);

  const [morosos] = await pool.execute(`
    SELECT
      cs.id_cuenta, cs.numero_cuenta,
      CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
      a.telefono,
      COUNT(CASE WHEN c.monto > IFNULL(pg.total_pagado, 0) THEN 1 END) AS periodos_pendientes,
      MIN(CASE WHEN c.monto > IFNULL(pg.total_pagado, 0) THEN pe.anio * 100 + pe.mes END) AS periodo_mas_antiguo,
      SUM(GREATEST(c.monto - IFNULL(pg.total_pagado, 0), 0)) AS deuda_total
    FROM cuentas_servicio cs
    INNER JOIN abonados a ON a.id_abonado = cs.id_abonado
    INNER JOIN periodos pe
      ON (pe.anio > YEAR(cs.fecha_inicio)
          OR (pe.anio = YEAR(cs.fecha_inicio) AND pe.mes >= MONTH(cs.fecha_inicio)))
    INNER JOIN cuotas c ON c.id_periodo = pe.id_periodo
    LEFT JOIN (
      SELECT id_cuenta, id_periodo, SUM(monto_pagado) AS total_pagado
      FROM pagos
      GROUP BY id_cuenta, id_periodo
    ) pg ON pg.id_cuenta = cs.id_cuenta AND pg.id_periodo = pe.id_periodo
    WHERE cs.estado = 'Activo' AND a.estado = 'Activo'
      AND (pe.anio < YEAR(CURRENT_DATE())
           OR (pe.anio = YEAR(CURRENT_DATE()) AND pe.mes < MONTH(CURRENT_DATE())))
    GROUP BY cs.id_cuenta, cs.numero_cuenta, a.nombres, a.apellidos, a.telefono
    HAVING deuda_total > 0
    ORDER BY deuda_total DESC, nombre_abonado ASC
  `);

  const [pagosRecientes] = await pool.execute(`
    SELECT p.id_pago, p.fecha_pago, p.monto_pagado, p.numero_recibo, p.id_usuario,
           cs.id_cuenta, cs.numero_cuenta, a.id_abonado,
           pe.mes, pe.anio,
           CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
           CONCAT(u.nombre, ' ', u.apellido) AS nombre_cajero
    FROM pagos p
    INNER JOIN cuentas_servicio cs ON cs.id_cuenta = p.id_cuenta
    INNER JOIN abonados a ON a.id_abonado = cs.id_abonado
    INNER JOIN usuarios u ON u.id_usuario = p.id_usuario
    INNER JOIN periodos pe ON pe.id_periodo = p.id_periodo
    ORDER BY p.fecha_pago DESC, p.id_pago DESC
  `);

  const [gastosRecientes] = await pool.execute(`
    SELECT g.id_gasto, g.fecha, g.titular, g.descripcion, g.monto,
           g.id_categoria_gasto, g.id_usuario, cg.nombre AS categoria,
           CONCAT(u.nombre, ' ', u.apellido) AS registrado_por
    FROM gastos g
    INNER JOIN categorias_gasto cg ON cg.id_categoria_gasto = g.id_categoria_gasto
    INNER JOIN usuarios u ON u.id_usuario = g.id_usuario
    ORDER BY g.fecha DESC, g.id_gasto DESC
  `);

  const [presupuestoCategorias] = await pool.execute(`
    SELECT pr.anio, cg.id_categoria_gasto, cg.nombre AS categoria,
           dp.monto_asignado AS planificado,
           IFNULL(SUM(g.monto), 0) AS gasto_real
    FROM presupuestos pr
    INNER JOIN detalle_presupuesto dp ON dp.id_presupuesto = pr.id_presupuesto
    INNER JOIN categorias_gasto cg ON cg.id_categoria_gasto = dp.id_categoria_gasto
    LEFT JOIN gastos g
      ON g.id_categoria_gasto = dp.id_categoria_gasto
     AND YEAR(g.fecha) = pr.anio
    GROUP BY pr.id_presupuesto, pr.anio, cg.id_categoria_gasto, cg.nombre, dp.monto_asignado
    ORDER BY pr.anio DESC, cg.nombre ASC
  `);

  const [abonados] = await pool.execute(`
    SELECT a.id_abonado, a.nombres, a.apellidos, a.telefono, a.direccion, a.estado,
           a.fecha_registro, cs.id_cuenta, cs.numero_cuenta
    FROM abonados a
    LEFT JOIN cuentas_servicio cs ON cs.id_abonado = a.id_abonado
    ORDER BY a.apellidos ASC, a.nombres ASC
  `);

  const [usuarios] = await pool.execute(`
    SELECT id_usuario, nombre, apellido, username
    FROM usuarios
    WHERE estado = 'Activo'
    ORDER BY apellido ASC, nombre ASC
  `);

  return {
    resumen: resumen[0],
    anios_disponibles: aniosDisponibles.map(row => Number(row.anio)),
    presupuesto_categorias: presupuestoCategorias,
    abonados,
    usuarios,
    flujo_mensual: flujoMensual,
    gastos_por_categoria: gastosPorCategoria,
    morosos,
    pagos_recientes: pagosRecientes,
    gastos_recientes: gastosRecientes
  };
};
