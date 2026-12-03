import { pool } from '../config/db.js';

export const getAllUsuarios = async () => {
  const query = `
    SELECT u.id_usuario, u.id_rol, u.permisos_extra, r.nombre_rol, u.nombre, u.apellido, u.username, u.estado, u.fecha_creacion
    FROM usuarios u
    INNER JOIN roles r ON r.id_rol = u.id_rol
    ORDER BY u.estado ASC, u.apellido ASC, u.nombre ASC
  `;
  const [rows] = await pool.execute(query);
  return rows;
};

export const createUsuario = async (usuarioData) => {
  const { id_rol, nombre, apellido, username, password_hash, permisos_extra = [] } = usuarioData;
  const query = `
    INSERT INTO usuarios (id_rol, permisos_extra, nombre, apellido, username, password_hash) 
    VALUES (?, ?, ?, ?, ?, ?)
  `;
  const [result] = await pool.execute(query, [id_rol, JSON.stringify(permisos_extra), nombre, apellido, username, password_hash]);
  return result.insertId;
};

export const updateUsuario = async (id, usuarioData) => {
  const { id_rol, nombre, apellido, username, permisos_extra = [] } = usuarioData;
  const query = `
    UPDATE usuarios 
    SET id_rol = ?, permisos_extra = ?, nombre = ?, apellido = ?, username = ? 
    WHERE id_usuario = ?
  `;
  const [result] = await pool.execute(query, [id_rol, JSON.stringify(permisos_extra), nombre, apellido, username, id]);
  return result.affectedRows;
};

export const deleteUsuario = async (id) => {
  const query = `UPDATE usuarios SET estado = 'Inactivo' WHERE id_usuario = ?`;
  const [result] = await pool.execute(query, [id]);
  return result.affectedRows;
};

export const updateEstadoUsuario = async (id, estado) => {
  const [result] = await pool.execute('UPDATE usuarios SET estado = ? WHERE id_usuario = ?', [estado, id]);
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
  const [user] = await pool.execute('SELECT nombre, apellido, username, id_rol, permisos_extra FROM usuarios WHERE id_usuario = ?', [id_usuario]);
  const [gastos] = await pool.execute(`
    SELECT g.id_gasto, g.id_usuario, g.titular, g.descripcion, g.monto, g.fecha,
           g.id_categoria_gasto, cg.nombre AS nombre_categoria
    FROM gastos g
    LEFT JOIN categorias_gasto cg ON cg.id_categoria_gasto = g.id_categoria_gasto
    WHERE g.id_usuario = ?
    ORDER BY g.fecha DESC, g.id_gasto DESC
  `, [id_usuario]);
  const [pagos] = await pool.execute(`
    SELECT p.id_pago, p.id_usuario, p.numero_recibo, p.monto_pagado, p.fecha_pago,
           cs.numero_cuenta, CONCAT(a.nombres, ' ', a.apellidos) AS nombre_abonado,
           pe.mes AS periodo_mes, pe.anio AS periodo_anio
    FROM pagos p
    LEFT JOIN cuentas_servicio cs ON cs.id_cuenta = p.id_cuenta
    LEFT JOIN abonados a ON a.id_abonado = cs.id_abonado
    LEFT JOIN periodos pe ON pe.id_periodo = p.id_periodo
    WHERE p.id_usuario = ?
    ORDER BY p.fecha_pago DESC, p.id_pago DESC
  `, [id_usuario]);
  
  // Calcular totales
  const totalGastos = gastos.reduce((sum, g) => sum + Number(g.monto), 0);
  const totalPagos = pagos.reduce((sum, p) => sum + Number(p.monto_pagado), 0);

  return { usuario: user[0], gastos, pagos, totalGastos, totalPagos };
};