// src/controllers/presupuesto.controller.js
import { getAllPresupuestos, getAniosDisponibles, getPresupuestoById, createPresupuesto, getResumenGlobalYAnual } from '../models/presupuesto.model.js';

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
