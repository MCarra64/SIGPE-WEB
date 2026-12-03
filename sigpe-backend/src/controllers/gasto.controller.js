import { pool } from '../config/db.js';
import { usuarioTienePermiso } from '../middlewares/permisos.middleware.js';
import { getAllGastos, createGasto, getCategorias, updateGasto, deleteGasto } from '../models/gasto.model.js';

export const getGastos = async (req, res) => {
  try {
    const gastos = await getAllGastos();
    res.json(gastos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const postGasto = async (req, res) => {
  try {
    // El id_usuario viene del token (gracias al middleware)
    const id_usuario = req.usuario.id_usuario;
    if (!(await usuarioTienePermiso(req, 'gastos.registrar'))) return res.status(403).json({ error: 'No tienes permiso para registrar gastos.' });
    const { id_categoria_gasto, fecha, titular, descripcion, monto } = req.body;

    if (!id_categoria_gasto || !descripcion || !monto) {
      return res.status(400).json({ error: 'Faltan campos obligatorios (categoría, descripción, monto)' });
    }

    // Si no envían fecha, usamos la actual
    const fechaGasto = fecha || new Date().toISOString().split('T')[0];

    const nuevoGasto = { id_categoria_gasto, id_usuario, fecha: fechaGasto, titular, descripcion, monto };

    const idInsertado = await createGasto(nuevoGasto);

    res.status(201).json({
      mensaje: 'Gasto registrado exitosamente',
      id_gasto: idInsertado
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getListaCategorias = async (req, res) => {
  try {
    const categorias = await getCategorias();
    res.json(categorias);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const putGasto = async (req, res) => {
  try {
    const { id } = req.params;
    const { id_categoria_gasto, fecha, titular, descripcion, monto } = req.body;
    const idUsuario = Number(req.usuario?.id_usuario);
    const idRol = Number(req.usuario?.id_rol);
    const [registros] = await pool.execute('SELECT id_usuario FROM gastos WHERE id_gasto = ?', [id]);
    if (registros.length === 0) return res.status(404).json({ error: 'Gasto no encontrado' });
    const puedeEditarTodos = await usuarioTienePermiso(req, 'gastos.editar_todos');
    const puedeEditarPropios = await usuarioTienePermiso(req, 'gastos.editar_propios');
    if (!puedeEditarTodos && !(puedeEditarPropios && Number(registros[0].id_usuario) === idUsuario)) return res.status(403).json({ error: 'No tienes permiso para modificar este gasto.' });

    if (!id_categoria_gasto || !descripcion || !monto) {
      return res.status(400).json({ error: 'Faltan campos obligatorios' });
    }

    const filasAfectadas = await updateGasto(id, { id_categoria_gasto, fecha, titular, descripcion, monto });
    if (filasAfectadas === 0) return res.status(404).json({ error: 'Gasto no encontrado' });

    res.json({ mensaje: 'Gasto actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const removeGasto = async (req, res) => {
  try {
    const { id } = req.params;
    const idUsuarioLogueado = Number(req.usuario?.id_usuario);
    const idRolLogueado = Number(req.usuario?.id_rol);

    const [registros] = await pool.execute(
      'SELECT id_usuario FROM gastos WHERE id_gasto = ?',
      [id]
    );
    if (registros.length === 0) {
      return res.status(404).json({ error: 'Gasto no encontrado' });
    }

    const puedeEliminarTodos = await usuarioTienePermiso(req, 'gastos.eliminar_todos');
    const puedeEliminarPropios = await usuarioTienePermiso(req, 'gastos.eliminar_propios');
    if (!puedeEliminarTodos && !(puedeEliminarPropios && Number(registros[0].id_usuario) === idUsuarioLogueado)) return res.status(403).json({ error: 'No tienes permiso para eliminar este gasto.' });

    await deleteGasto(id);
    res.json({ mensaje: 'Gasto eliminado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};
