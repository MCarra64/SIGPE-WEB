// src/models/presupuesto.model.js
import { pool } from '../config/db.js';

// 1. Obtener todos los presupuestos con cálculos
export const getAllPresupuestos = async () => {
  const query = `
    SELECT p.id_presupuesto, p.anio, p.descripcion, p.monto_total, p.estado,
      (SELECT IFNULL(SUM(dp.monto_asignado), 0) FROM detalle_presupuesto dp WHERE dp.id_presupuesto = p.id_presupuesto) AS total_asignado,
      (SELECT IFNULL(SUM(g.monto), 0) FROM gastos g WHERE YEAR(g.fecha) = p.anio) AS total_gastado
    FROM presupuestos p ORDER BY p.anio DESC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

// Años con presupuesto, pagos o gastos registrados.
export const getAniosDisponibles = async () => {
  const [rows] = await pool.execute(`
    SELECT anio FROM (
      SELECT anio FROM presupuestos
      UNION
      SELECT YEAR(fecha_pago) AS anio FROM pagos WHERE fecha_pago IS NOT NULL
      UNION
      SELECT YEAR(fecha) AS anio FROM gastos WHERE fecha IS NOT NULL
    ) AS anios
    WHERE anio IS NOT NULL
    ORDER BY anio DESC
  `);
  return rows.map(row => Number(row.anio));
};

// 2. Obtener detalles de presupuesto con gastos individuales por categoría.
export const getPresupuestoById = async (id) => {
  const [presupuesto] = await pool.execute('SELECT * FROM presupuestos WHERE id_presupuesto = ?', [id]);
  if (presupuesto.length === 0) return null;
  const anio = presupuesto[0].anio;

  const [detalles] = await pool.execute(`
    SELECT dp.id_detalle, dp.id_categoria_gasto, dp.monto_asignado,
      c.nombre AS categoria,
      (SELECT IFNULL(SUM(g.monto), 0) FROM gastos g
       WHERE g.id_categoria_gasto = c.id_categoria_gasto AND YEAR(g.fecha) = ?) AS gasto_real
    FROM detalle_presupuesto dp
    INNER JOIN categorias_gasto c ON dp.id_categoria_gasto = c.id_categoria_gasto
    WHERE dp.id_presupuesto = ?
    ORDER BY c.nombre
  `, [anio, id]);

  const [gastos] = await pool.execute(`
    SELECT id_gasto, id_categoria_gasto, fecha, titular, descripcion, monto
    FROM gastos WHERE YEAR(fecha) = ?
    ORDER BY fecha DESC, id_gasto DESC
  `, [anio]);

  const porCategoria = new Map();
  for (const gasto of gastos) {
    const lista = porCategoria.get(gasto.id_categoria_gasto) || [];
    lista.push({
      id_gasto: gasto.id_gasto,
      fecha: gasto.fecha,
      titular: gasto.titular,
      descripcion: gasto.descripcion,
      monto: Number(gasto.monto)
    });
    porCategoria.set(gasto.id_categoria_gasto, lista);
  }

  const detallesConGastos = detalles.map(detalle => ({
    ...detalle,
    gasto_real: Number(detalle.gasto_real),
    gastos: porCategoria.get(detalle.id_categoria_gasto) || []
  }));
  return { ...presupuesto[0], detalles: detallesConGastos };
};

// 3. Crear un presupuesto
export const createPresupuesto = async (data) => {
  const { anio, descripcion, monto_total, detalles } = data;

  // Iniciamos una transacción por si falla la inserción de detalles
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    // Insertar cabecera
    const [result] = await connection.execute(
      'INSERT INTO presupuestos (anio, descripcion, monto_total, estado) VALUES (?, ?, ?, ?)',
      [anio, descripcion, monto_total, 'Activo']
    );
    const idPresupuesto = result.insertId;

    // Insertar detalles (categorías)
    if (detalles && detalles.length > 0) {
      const values = detalles.map(d => [idPresupuesto, d.id_categoria_gasto, d.monto_asignado]);
      await connection.query(
        'INSERT INTO detalle_presupuesto (id_presupuesto, id_categoria_gasto, monto_asignado) VALUES ?',
        [values]
      );
    }

    await connection.commit();
    return idPresupuesto;

  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

export const getResumenGlobalYAnual = async (anio) => {
  const [ingresosHistoricos] = await pool.execute('SELECT IFNULL(SUM(monto_pagado), 0) AS total FROM pagos');
  const [gastosHistoricos] = await pool.execute('SELECT IFNULL(SUM(monto), 0) AS total FROM gastos');
  const [ingresosAnio] = await pool.execute(
    'SELECT IFNULL(SUM(monto_pagado), 0) AS total FROM pagos WHERE YEAR(fecha_pago) = ?', [anio]
  );
  const [gastosAnio] = await pool.execute(
    'SELECT IFNULL(SUM(monto), 0) AS total FROM gastos WHERE YEAR(fecha) = ?', [anio]
  );

  const ingresosAnuales = Number(ingresosAnio[0].total);
  const gastosAnuales = Number(gastosAnio[0].total);
  return {
    tesoreria_global: {
      recaudado: ingresosAnuales,
      gastado: gastosAnuales,
      saldo: Number(ingresosHistoricos[0].total) - Number(gastosHistoricos[0].total)
    },
    resumen_anual: {
      ingresos_reales: ingresosAnuales,
      gastos_reales: gastosAnuales,
      resultado: ingresosAnuales - gastosAnuales
    }
  };
};
