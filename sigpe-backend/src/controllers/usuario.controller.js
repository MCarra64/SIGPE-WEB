import { 
  getAllUsuarios, 
  createUsuario, 
  updateUsuario, 
  deleteUsuario,
  getUsuarioById,
  updatePassword,
  updateEstadoUsuario,
  getHistorialUsuario
} from '../models/usuario.model.js';
import bcrypt from 'bcryptjs';
import { obtenerPermisosUsuario, PERMISOS_DISPONIBLES } from '../middlewares/permisos.middleware.js';

export const getPermisosPropios = async (req, res) => {\n  try { res.json({ permisos: await obtenerPermisosUsuario(req.usuario.id_usuario) }); }\n  catch (error) { console.error(error); res.status(500).json({ error: 'No se pudieron cargar los permisos.' }); }\n};\n\nexport const getUsuarios = async (req, res) => {
  try {
    const usuarios = await getAllUsuarios();
    res.json(usuarios);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const postUsuario = async (req, res) => {
  try {
    const { id_rol, nombre, apellido, username, password } = req.body;\n    const permisos_extra = Array.isArray(req.body.permisos_extra) ? [...new Set(req.body.permisos_extra)].filter(p => PERMISOS_DISPONIBLES.includes(p)) : [];

    if (!username || !password || !id_rol || !nombre || !apellido) {
      return res.status(400).json({ error: 'Faltan campos obligatorios (username, password, id_rol)' });
    }

    if (String(password).length < 8 || ![1,2,3,4].includes(Number(id_rol))) {
      return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres y el perfil debe ser válido.' });
    }

    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash(password, salt);

    const nuevoUsuario = { id_rol, nombre, apellido, username, password_hash, permisos_extra };
    const idInsertado = await createUsuario(nuevoUsuario);

    res.status(201).json({ 
      mensaje: 'Usuario creado exitosamente', 
      id_usuario: idInsertado 
    });
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'El username ya está en uso' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const putUsuario = async (req, res) => {
  try {
    const { id } = req.params; // id va en la URL
    const { id_rol, nombre, apellido, username } = req.body;\n    const permisos_extra = Array.isArray(req.body.permisos_extra) ? [...new Set(req.body.permisos_extra)].filter(p => PERMISOS_DISPONIBLES.includes(p)) : [];

    if (!id_rol || !username || !nombre || !apellido || ![1,2,3,4].includes(Number(id_rol))) {
      return res.status(400).json({ error: 'Faltan campos obligatorios (id_rol, username)' });
    }

    if (Number(req.usuario?.id_usuario) === Number(id) && Number(id_rol) !== 1) {
      return res.status(400).json({ error: 'No puedes quitarte el perfil de Administrador a ti mismo.' });
    }
    const filasAfectadas = await updateUsuario(id, { id_rol, nombre, apellido, username, permisos_extra });

    if (filasAfectadas === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ mensaje: 'Usuario actualizado correctamente' });
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'El username ya está en uso' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const removeUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    if (Number(req.usuario?.id_usuario) === Number(id)) {
      return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta.' });
    }
    const filasAfectadas = await deleteUsuario(id);

    if (filasAfectadas === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ mensaje: 'Usuario desactivado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const cambiarEstadoUsuario = async (req, res) => {
  try {
    const { id } = req.params;
    const estado = req.body?.estado;
    if (!['Activo', 'Inactivo'].includes(estado)) {
      return res.status(400).json({ error: 'Estado de usuario no válido.' });
    }
    if (Number(req.usuario?.id_usuario) === Number(id) && estado === 'Inactivo') {
      return res.status(400).json({ error: 'No puedes desactivar tu propia cuenta.' });
    }
    const filas = await updateEstadoUsuario(id, estado);
    if (!filas) return res.status(404).json({ error: 'Usuario no encontrado.' });
    res.json({ mensaje: estado === 'Activo' ? 'Usuario reactivado.' : 'Usuario desactivado.' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'No se pudo actualizar el estado del usuario.' });
  }
};

export const cambiarPassword = async (req, res) => {
  try {
    const { id } = req.params;
    const idSolicitante = Number(req.usuario?.id_usuario);
    const rolSolicitante = Number(req.usuario?.id_rol);
    if (rolSolicitante !== 1 && idSolicitante !== Number(id)) {
      return res.status(403).json({ error: 'Solo puedes cambiar tu propia contraseña.' });
    }
    const { currentPassword, newPassword } = req.body;
    if (typeof newPassword !== 'string' || newPassword.length < 8) {
      return res.status(400).json({ error: 'La nueva contraseña debe tener al menos 8 caracteres.' });
    }

    // 1. Buscar el usuario
    const usuario = await getUsuarioById(id);
    if (!usuario) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    // 2. Verificar que la contraseña actual sea correcta
    if (rolSolicitante !== 1) {
      if (!currentPassword) return res.status(400).json({ error: 'Debes indicar tu contraseña actual.' });
      const passwordValido = await bcrypt.compare(currentPassword, usuario.password_hash);
      if (!passwordValido) return res.status(401).json({ error: 'La contraseña actual es incorrecta' });
    }

    // 3. Encriptar la nueva contraseña y guardarla
    const salt = await bcrypt.genSalt(10);
    const newHash = await bcrypt.hash(newPassword, salt);

    await updatePassword(id, newHash);
    
    res.json({ mensaje: 'Contraseña actualizada correctamente' });

  } catch (error) {
    console.error("Error al cambiar contraseña:", error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getHistorial = async (req, res) => {
  try {
    const { id } = req.params;
    const historial = await getHistorialUsuario(id);
    res.json(historial);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno' });
  }
};