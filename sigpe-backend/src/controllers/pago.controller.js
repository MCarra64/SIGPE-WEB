import { pool } from '../config/db.js';
import { 
  getAllPagos, 
  getPagoById, 
  createPago, 
  updatePago, 
  deletePago,
  getPagosByCuenta
} from '../models/pago.model.js';
import { usuarioTienePermiso } from '../middlewares/permisos.middleware.js';

export const getPagos = async (req, res) => {
  try {
    const pagos = await getAllPagos();
    res.json(pagos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getPago = async (req, res) => {
  try {
    const { id } = req.params;
    const pago = await getPagoById(id);

    if (!pago) {
      return res.status(404).json({ error: 'Pago no encontrado' });
    }

    res.json(pago);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const postPago = async (req, res) => {
  try {
    const { id_cuenta, id_periodo, fecha_pago, monto_pagado, numero_recibo, observacion } = req.body;

    console.log("Datos del usuario extraídos del Token:", req.usuario); 
    
    const id_usuario = req.usuario.id_usuario;
    if (!(await usuarioTienePermiso(req, 'pagos.registrar'))) return res.status(403).json({ error: 'No tienes permiso para registrar pagos.' });

    console.log("ID Usuario a insertar:", id_usuario); 

    if (!id_cuenta || !id_periodo || !monto_pagado) {
      return res.status(400).json({ error: 'Faltan campos obligatorios (id_cuenta, id_periodo, monto_pagado)' });
    }

    const nuevoPago = { 
      id_cuenta, id_periodo, id_usuario, fecha_pago, monto_pagado, numero_recibo, observacion 
    };
    
    const idInsertado = await createPago(nuevoPago);

    res.status(201).json({ 
      mensaje: 'Pago registrado exitosamente', 
      id_pago: idInsertado 
    });
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_NO_REFERENCED_ROW_2') {
      return res.status(400).json({ error: 'Error: La cuenta o el periodo especificado no existe' });
    }
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'El número de recibo ya ha sido registrado' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};


export const putPago = async (req, res) => {
  try {
    const { id } = req.params;
    const { monto_pagado, numero_recibo, observacion } = req.body;
    const idUsuario = Number(req.usuario?.id_usuario);
    const idRol = Number(req.usuario?.id_rol);
    const [registros] = await pool.execute('SELECT id_usuario FROM pagos WHERE id_pago = ?', [id]);
    if (registros.length === 0) return res.status(404).json({ error: 'Pago no encontrado' });
    const puedeEditarTodos = await usuarioTienePermiso(req, 'pagos.editar_todos');
    const puedeEditarPropios = await usuarioTienePermiso(req, 'pagos.editar_propios');
    if (!puedeEditarTodos && !(puedeEditarPropios && Number(registros[0].id_usuario) === idUsuario)) return res.status(403).json({ error: 'No tienes permiso para modificar este pago.' });

    if (!monto_pagado) {
      return res.status(400).json({ error: 'El monto_pagado es obligatorio' });
    }

    const filasAfectadas = await updatePago(id, { monto_pagado, numero_recibo, observacion });

    if (filasAfectadas === 0) {
      return res.status(404).json({ error: 'Pago no encontrado' });
    }

    res.json({ mensaje: 'Pago actualizado correctamente' });
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'El número de recibo ya ha sido registrado' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const removePago = async (req, res) => {
  try {
    const { id } = req.params;
    const idUsuario = Number(req.usuario?.id_usuario);
    const idRol = Number(req.usuario?.id_rol);

    const [registros] = await pool.execute(
      'SELECT id_usuario FROM pagos WHERE id_pago = ?',
      [id]
    );
    if (registros.length === 0) {
      return res.status(404).json({ error: 'Pago no encontrado' });
    }

    const puedeEliminarTodos = await usuarioTienePermiso(req, 'pagos.eliminar_todos');
    const puedeEliminarPropios = await usuarioTienePermiso(req, 'pagos.eliminar_propios');
    if (!puedeEliminarTodos && !(puedeEliminarPropios && Number(registros[0].id_usuario) === idUsuario)) return res.status(403).json({ error: 'No tienes permiso para eliminar este pago.' });

    await deletePago(id);
    res.json({ mensaje: 'Registro de pago eliminado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getPagosCuenta = async (req, res) => {
  try {
    const { id_cuenta } = req.params;
    const pagos = await getPagosByCuenta(id_cuenta);
    res.json(pagos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};