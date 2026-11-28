// src/models/presupuesto.model.js
import { pool } from '../config/db.js';

// 1. Obtener todos los presupuestos con cálculos
export const getAllPresupuestos = async () => {
  const query = `
    SELECT 
      p.id_presupuesto,
      p.anio,
      p.descripcion,
      p.monto_total,
      p.estado,
      -- Total asignado a categorías
      (SELECT IFNULL(SUM(dp.monto_asignado), 0) FROM detalle_presupuesto dp WHERE dp.id_presupuesto = p.id_presupuesto) AS total_asignado,
      -- Total gastado realmente en ese año
      (SELECT IFNULL(SUM(g.monto), 0) FROM gastos g WHERE YEAR(g.fecha) = p.anio) AS total_gastado
    FROM presupuestos p
    ORDER BY p.anio DESC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

// 2. Obtener detalles de un presupuesto específico
export const getPresupuestoById = async (id) => {
  const [presupuesto] = await pool.execute('SELECT * FROM presupuestos WHERE id_presupuesto = ?', [id]);
  if (presupuesto.length === 0) return null;

  const [detalles] = await pool.execute(`
    SELECT 
      dp.id_detalle,
      dp.monto_asignado,
      c.nombre AS categoria,
      (SELECT IFNULL(SUM(g.monto), 0) FROM gastos g WHERE g.id_categoria_gasto = c.id_categoria_gasto AND YEAR(g.fecha) = ?) AS gasto_real
    FROM detalle_presupuesto dp
    INNER JOIN categorias_gasto c ON dp.id_categoria_gasto = c.id_categoria_gasto
    WHERE dp.id_presupuesto = ?
  `, [presupuesto[0].anio, id]);

  return { ...presupuesto[0], detalles };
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