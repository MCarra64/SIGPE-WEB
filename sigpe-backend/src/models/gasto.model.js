import { pool } from '../config/db.js';

export const getAllGastos = async () => {
  const query = `
    SELECT 
      g.id_gasto, g.fecha, g.titular, g.descripcion, g.monto, g.id_usuario,
      c.nombre AS nombre_categoria,
      CONCAT(u.nombre, ' ', u.apellido) AS nombre_cajero
    FROM gastos g
    INNER JOIN categorias_gasto c ON g.id_categoria_gasto = c.id_categoria_gasto
    INNER JOIN usuarios u ON g.id_usuario = u.id_usuario
    ORDER BY g.fecha DESC, g.id_gasto DESC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

export const createGasto = async (gastoData) => {
  const { id_categoria_gasto, id_usuario, fecha, titular, descripcion, monto } = gastoData;
  const query = `
    INSERT INTO gastos (id_categoria_gasto, id_usuario, fecha, titular, descripcion, monto) 
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const [result] = await pool.execute(query, [id_categoria_gasto, id_usuario, fecha, titular, descripcion, monto]);
  return result.insertId;
};

export const updateGasto = async (id, gastoData) => {
  const { id_categoria_gasto, fecha, titular, descripcion, monto } = gastoData;
  const query = `
    UPDATE gastos 
    SET id_categoria_gasto = ?, fecha = ?, titular = ?, descripcion = ?, monto = ? 
    WHERE id_gasto = ?
  `;
  const [result] = await pool.execute(query, [id_categoria_gasto, fecha, titular, descripcion, monto, id]);
  return result.affectedRows;
};

export const getCategorias = async () => {
  const query = `SELECT id_categoria_gasto, nombre, icono FROM categorias_gasto ORDER BY nombre ASC`;
  const [rows] = await pool.execute(query);
  return rows;
};

export const deleteGasto = async (id) => {
  const query = `DELETE FROM gastos WHERE id_gasto = ?`;
  const [result] = await pool.execute(query, [id]);
  return result.affectedRows;
};