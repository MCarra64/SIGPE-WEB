// src/controllers/presupuesto.controller.js
import { getAllPresupuestos, getAniosDisponibles, getPresupuestoById, createPresupuesto, getResumenGlobalYAnual, addCategoriaPresupuesto, updateCategoriaPresupuesto, deleteCategoriaPresupuesto as eliminarCategoriaPresupuesto } from '../models/presupuesto.model.js';

export const getPresupuestos = async (req, res) => {
  try {
    const presupuestos = await getAllPresupuestos();
    res.json(presupuestos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getPresupuesto = async (req, res) => {
  try {
    const presupuesto = await getPresupuestoById(req.params.id);
    if (!presupuesto) return res.status(404).json({ error: 'Presupuesto no encontrado' });
    res.json(presupuesto);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const postPresupuesto = async (req, res) => {
  try {
    const idInsertado = await createPresupuesto(req.body);
    res.status(201).json({ mensaje: 'Presupuesto creado exitosamente', id_presupuesto: idInsertado });
  } catch (error) {
    console.error(error);
    if (error.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({ error: 'Ya existe un presupuesto para este año' });
    }
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getResumen = async (req, res) => {
  try {
    const { anio } = req.params;
    const data = await getResumenGlobalYAnual(anio);
    res.json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};
export const getAnios = async (req, res) => {
  try {
    res.json(await getAniosDisponibles());
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};


const validarAsignacion = (req, res) => {
  const idCategoria = Number(req.body.id_categoria_gasto);
  const monto = Number(req.body.monto_asignado);
  if (!Number.isInteger(idCategoria) || idCategoria <= 0 || !Number.isFinite(monto) || monto <= 0) {
    res.status(400).json({ error: 'Selecciona una categoría y un monto mayor que cero.' });
    return null;
  }
  return { idCategoria, monto };
};

const responderErrorAsignacion = (res, error) => {
  if (error.code === 'PRESUPUESTO_NOT_FOUND' || error.code === 'DETALLE_NOT_FOUND') {
    return res.status(404).json({ error: error.message });
  }
  if (error.code === 'CATEGORIA_DUPLICADA') {
    return res.status(409).json({ error: error.message });
  }
  if (error.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'La categoría seleccionada no existe.' });
  }
  console.error(error);
  return res.status(500).json({ error: 'Error interno del servidor' });
};

export const postCategoriaPresupuesto = async (req, res) => {
  const datos = validarAsignacion(req, res);
  if (!datos) return;
  try {
    await addCategoriaPresupuesto(req.params.id, datos.idCategoria, datos.monto);
    res.status(201).json({ mensaje: 'Categoría agregada al presupuesto.' });
  } catch (error) {
    responderErrorAsignacion(res, error);
  }
};

export const putCategoriaPresupuesto = async (req, res) => {
  const datos = validarAsignacion(req, res);
  if (!datos) return;
  try {
    await updateCategoriaPresupuesto(req.params.id, req.params.idDetalle, datos.idCategoria, datos.monto);
    res.json({ mensaje: 'Asignación actualizada correctamente.' });
  } catch (error) {
    responderErrorAsignacion(res, error);
  }
};

export const deleteCategoriaPresupuesto = async (req, res) => {
  try {
    await eliminarCategoriaPresupuesto(req.params.id, req.params.idDetalle);
    res.json({ mensaje: 'Categoría retirada del presupuesto.' });
  } catch (error) {
    responderErrorAsignacion(res, error);
  }
};
