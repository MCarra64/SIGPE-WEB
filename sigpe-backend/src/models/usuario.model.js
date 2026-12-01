import { pool } from '../config/db.js';

export const getAllUsuarios = async () => {
  const query = `
    SELECT id_usuario, id_rol, nombre, apellido, username, estado, fecha_creacion
    FROM usuarios
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

export const createUsuario = async (usuarioData) => {
  const { id_rol, nombre, apellido, username, password_hash } = usuarioData;
  const query = `
    INSERT INTO usuarios (id_rol, nombre, apellido, username, password_hash) 
    VALUES (?, ?, ?, ?, ?)
  `;
  const [result] = await pool.execute(query, [id_rol, nombre, apellido, username, password_hash]);
  return result.insertId;
};

export const updateUsuario = async (id, usuarioData) => {
  const { id_rol, nombre, apellido, username } = usuarioData;
  const query = `
    UPDATE usuarios 
    SET id_rol = ?, nombre = ?, apellido = ?, username = ? 
    WHERE id_usuario = ?
  `;
  const [result] = await pool.execute(query, [id_rol, nombre, apellido, username, id]);
  return result.affectedRows;
};

export const deleteUsuario = async (id) => {
  const query = `UPDATE usuarios SET estado = 'Inactivo' WHERE id_usuario = ?`;
  const [result] = await pool.execute(query, [id]);
  return result.affectedRows;
};

export const getUsuarioByUsername = async (username) => {
  const query = `SELECT * FROM usuarios WHERE username = ?`;
  const [rows] = await pool.execute(query, [username]);
  return rows[0];
};

// Actualizar solo la contraseña
export const updatePassword = async (id, newPasswordHash) => {
  const query = `UPDATE usuarios SET password_hash = ? WHERE id_usuario = ?`;
  const [result] = await pool.execute(query, [newPasswordHash, id]);
  return result.affectedRows;
};

export const getUsuarioById = async (id) => {
  const query = `SELECT * FROM usuarios WHERE id_usuario = ?`;
  const [rows] = await pool.execute(query, [id]);
  return rows[0];
};

export const getHistorialUsuario = async (id_usuario) => {
  const [user] = await pool.execute('SELECT nombre, apellido, username, id_rol FROM usuarios WHERE id_usuario = ?', [id_usuario]);
  const [gastos] = await pool.execute('SELECT id_gasto, id_usuario, titular, descripcion, monto, fecha FROM gastos WHERE id_usuario = ? ORDER BY fecha DESC', [id_usuario]);
  const [pagos] = await pool.execute('SELECT id_pago, id_usuario, numero_recibo, monto_pagado, fecha_pago FROM pagos WHERE id_usuario = ? ORDER BY fecha_pago DESC', [id_usuario]);
  
  // Calcular totales
  const totalGastos = gastos.reduce((sum, g) => sum + Number(g.monto), 0);
  const totalPagos = pagos.reduce((sum, p) => sum + Number(p.monto_pagado), 0);

  return { usuario: user[0], gastos, pagos, totalGastos, totalPagos };
};