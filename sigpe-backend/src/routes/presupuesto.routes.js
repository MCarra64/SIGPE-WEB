import { Router } from 'express';
import { getPresupuestos, getPresupuesto, deletePresupuestoAnual, getResumen, getAnios, postCategoriaPresupuesto, putCategoriaPresupuesto, deleteCategoriaPresupuesto } from '../controllers/presupuesto.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/anios', verificarToken, getAnios);
router.post('/:id/detalles', verificarToken, requierePermiso('presupuesto.modificar'), postCategoriaPresupuesto);
router.put('/:id/detalles/:idDetalle', verificarToken, requierePermiso('presupuesto.modificar'), putCategoriaPresupuesto);
router.delete('/:id/detalles/:idDetalle', verificarToken, requierePermiso('presupuesto.modificar'), deleteCategoriaPresupuesto);
router.get('/resumen/:anio', verificarToken, getResumen);
router.get('/', verificarToken, getPresupuestos);
router.get('/:id', verificarToken, getPresupuesto);
router.delete('/:id', verificarToken, requierePermiso('presupuesto.modificar'), deletePresupuestoAnual);

export default router;