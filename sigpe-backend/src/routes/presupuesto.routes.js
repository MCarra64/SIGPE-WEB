import { Router } from 'express';
import { getPresupuestos, getPresupuesto, deletePresupuestoAnual, getResumen, getAnios, postCategoriaPresupuesto, putCategoriaPresupuesto, deleteCategoriaPresupuesto } from '../controllers/presupuesto.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/anios', verificarToken, requierePermiso('presupuesto.consultar'), getAnios);
router.post('/:id/detalles', verificarToken, requierePermiso('presupuesto.modificar'), postCategoriaPresupuesto);
router.put('/:id/detalles/:idDetalle', verificarToken, requierePermiso('presupuesto.modificar'), putCategoriaPresupuesto);
router.delete('/:id/detalles/:idDetalle', verificarToken, requierePermiso('presupuesto.modificar'), deleteCategoriaPresupuesto);
router.get('/resumen/:anio', verificarToken, requierePermiso('presupuesto.consultar'), getResumen);
router.get('/', verificarToken, requierePermiso('presupuesto.consultar'), getPresupuestos);
router.get('/:id', verificarToken, requierePermiso('presupuesto.consultar'), getPresupuesto);
router.delete('/:id', verificarToken, requierePermiso('presupuesto.eliminar'), deletePresupuestoAnual);

export default router;