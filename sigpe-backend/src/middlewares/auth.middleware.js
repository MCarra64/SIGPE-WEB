import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';
import { pool } from '../config/db.js';

dotenv.config();

export const verificarToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Acceso denegado. Token no proporcionado.' });

  let verificado;
  try {
    verificado = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    return res.status(403).json({ error: 'Token inválido o expirado' });
  }

  try {
    const [usuarios] = await pool.execute(
      "SELECT id_usuario, id_rol, estado FROM usuarios WHERE id_usuario = ? LIMIT 1",
      [verificado.id_usuario]
    );
    if (!usuarios.length || usuarios[0].estado !== 'Activo') {
      return res.status(401).json({ error: 'La cuenta no existe o está inactiva.' });
    }
    // El rol actual de la base de datos prevalece sobre el rol guardado en el JWT.
    req.usuario = { ...verificado, id_rol: Number(usuarios[0].id_rol) };
    return next();
  } catch (error) {
    console.error('Error al validar la sesión:', error);
    return res.status(500).json({ error: 'No se pudo validar la sesión.' });
  }
};

export const soloAdministrador = (req, res, next) => {
  if (Number(req.usuario?.id_rol) !== 1) {
    return res.status(403).json({ error: 'Acceso denegado. Solo el Administrador puede realizar esta operación.' });
  }
  next();
};
