// src/models/presupuesto.model.js
import { pool } from '../config/db.js';

// Asegura un único registro vacío para el año calendario actual.
const asegurarPresupuestoDelAnioActual = async () => {
  const anioActual = new Date().getFullYear();
  const connection = await pool.getConnection();
  const nombreBloqueo = `presupuesto_anual_${anioActual}`;
  let bloqueoAdquirido = false;
  try {
    const [bloqueos] = await connection.execute('SELECT GET_LOCK(?, 10) AS adquirido', [nombreBloqueo]);
    bloqueoAdquirido = Number(bloqueos[0]?.adquirido) === 1;
    if (!bloqueoAdquirido) throw new Error('No se pudo asegurar la creación del presupuesto anual.');
    const [existentes] = await connection.execute('SELECT id_presupuesto FROM presupuestos WHERE anio = ? LIMIT 1', [anioActual]);
    if (!existentes.length) {
      await connection.execute(
        'INSERT INTO presupuestos (anio, descripcion, monto_total, estado) VALUES (?, ?, 0, ?)',
        [anioActual, 'Presupuesto anual pendiente de aprobación', 'Pendiente']
      );
    }
  } finally {
    if (bloqueoAdquirido) await connection.execute('SELECT RELEASE_LOCK(?)', [nombreBloqueo]);
    connection.release();
  }
};

// 1. Obtener todos los presupuestos con cálculos.
export const getAllPresupuestos = async () => {
  await asegurarPresupuestoDelAnioActual();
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
  await asegurarPresupuestoDelAnioActual();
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
      c.nombre AS categoria, c.icono AS icono,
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


// Elimina la planificación anual y sus asignaciones, sin tocar pagos ni gastos.
export const deletePresupuesto = async (idPresupuesto) => {
  const anioActual = new Date().getFullYear();
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [presupuestos] = await connection.execute(
      'SELECT id_presupuesto, anio FROM presupuestos WHERE id_presupuesto = ? FOR UPDATE',
      [idPresupuesto]
    );
    if (!presupuestos.length) {
      const error = new Error('Presupuesto no encontrado');
      error.code = 'PRESUPUESTO_NOT_FOUND';
      throw error;
    }
    if (Number(presupuestos[0].anio) === anioActual) {
      const error = new Error('El presupuesto del año en curso se genera automáticamente y no puede eliminarse.');
      error.code = 'PRESUPUESTO_ANIO_ACTUAL';
      throw error;
    }
    await connection.execute('DELETE FROM detalle_presupuesto WHERE id_presupuesto = ?', [idPresupuesto]);
    await connection.execute('DELETE FROM presupuestos WHERE id_presupuesto = ?', [idPresupuesto]);
    await connection.commit();
    return Number(presupuestos[0].anio);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Recalcula el monto total del presupuesto a partir de sus asignaciones.
const recalcularMontoPresupuesto = async (connection, idPresupuesto) => {
  const [rows] = await connection.execute(
    'SELECT IFNULL(SUM(monto_asignado), 0) AS total FROM detalle_presupuesto WHERE id_presupuesto = ?',
    [idPresupuesto]
  );
  await connection.execute(
    'UPDATE presupuestos SET monto_total = ? WHERE id_presupuesto = ?',
    [Number(rows[0].total), idPresupuesto]
  );
};

// Agrega una categoría existente a un presupuesto.
export const addCategoriaPresupuesto = async (idPresupuesto, idCategoria, montoAsignado) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [presupuestos] = await connection.execute(
      'SELECT id_presupuesto FROM presupuestos WHERE id_presupuesto = ? FOR UPDATE',
      [idPresupuesto]
    );
    if (!presupuestos.length) {
      const error = new Error('Presupuesto no encontrado');
      error.code = 'PRESUPUESTO_NOT_FOUND';
      throw error;
    }

    const [duplicada] = await connection.execute(
      'SELECT id_detalle FROM detalle_presupuesto WHERE id_presupuesto = ? AND id_categoria_gasto = ?',
      [idPresupuesto, idCategoria]
    );
    if (duplicada.length) {
      const error = new Error('Esta categoría ya está incluida en el presupuesto');
      error.code = 'CATEGORIA_DUPLICADA';
      throw error;
    }

    await connection.execute(
      'INSERT INTO detalle_presupuesto (id_presupuesto, id_categoria_gasto, monto_asignado) VALUES (?, ?, ?)',
      [idPresupuesto, idCategoria, montoAsignado]
    );
    await recalcularMontoPresupuesto(connection, idPresupuesto);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Modifica la categoría o el monto asignado a una línea del presupuesto.
export const updateCategoriaPresupuesto = async (idPresupuesto, idDetalle, idCategoria, montoAsignado) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [presupuestos] = await connection.execute(
      'SELECT id_presupuesto FROM presupuestos WHERE id_presupuesto = ? FOR UPDATE',
      [idPresupuesto]
    );
    if (!presupuestos.length) {
      const error = new Error('Presupuesto no encontrado');
      error.code = 'PRESUPUESTO_NOT_FOUND';
      throw error;
    }

    const [detalle] = await connection.execute(
      'SELECT id_detalle FROM detalle_presupuesto WHERE id_detalle = ? AND id_presupuesto = ?',
      [idDetalle, idPresupuesto]
    );
    if (!detalle.length) {
      const error = new Error('La asignación no existe en este presupuesto');
      error.code = 'DETALLE_NOT_FOUND';
      throw error;
    }

    const [duplicada] = await connection.execute(
      'SELECT id_detalle FROM detalle_presupuesto WHERE id_presupuesto = ? AND id_categoria_gasto = ? AND id_detalle <> ?',
      [idPresupuesto, idCategoria, idDetalle]
    );
    if (duplicada.length) {
      const error = new Error('Esta categoría ya está incluida en el presupuesto');
      error.code = 'CATEGORIA_DUPLICADA';
      throw error;
    }

    await connection.execute(
      'UPDATE detalle_presupuesto SET id_categoria_gasto = ?, monto_asignado = ? WHERE id_detalle = ? AND id_presupuesto = ?',
      [idCategoria, montoAsignado, idDetalle, idPresupuesto]
    );
    await recalcularMontoPresupuesto(connection, idPresupuesto);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Elimina únicamente la asignación del presupuesto; no elimina la categoría global ni sus gastos.
export const deleteCategoriaPresupuesto = async (idPresupuesto, idDetalle) => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();

    const [presupuestos] = await connection.execute(
      'SELECT id_presupuesto FROM presupuestos WHERE id_presupuesto = ? FOR UPDATE',
      [idPresupuesto]
    );
    if (!presupuestos.length) {
      const error = new Error('Presupuesto no encontrado');
      error.code = 'PRESUPUESTO_NOT_FOUND';
      throw error;
    }

    const [result] = await connection.execute(
      'DELETE FROM detalle_presupuesto WHERE id_detalle = ? AND id_presupuesto = ?',
      [idDetalle, idPresupuesto]
    );
    if (!result.affectedRows) {
      const error = new Error('La asignación no existe en este presupuesto');
      error.code = 'DETALLE_NOT_FOUND';
      throw error;
    }

    await recalcularMontoPresupuesto(connection, idPresupuesto);
    await connection.commit();
    return true;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
