import { Router } from 'express';
import { getPresupuestos, getPresupuesto, deletePresupuestoAnual, getResumen, getAnios, postCategoriaPresupuesto, putCategoriaPresupuesto, deleteCategoriaPresupuesto } from '../controllers/presupuesto.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/anios', verificarToken, getAnios);
router.post('/:id/detalles', verificarToken, soloAdministrador, postCategoriaPresupuesto);
router.put('/:id/detalles/:idDetalle', verificarToken, soloAdministrador, putCategoriaPresupuesto);
router.delete('/:id/detalles/:idDetalle', verificarToken, soloAdministrador, deleteCategoriaPresupuesto);
router.get('/resumen/:anio', verificarToken, getResumen);
router.get('/', verificarToken, getPresupuestos);
router.get('/:id', verificarToken, getPresupuesto);
router.delete('/:id', verificarToken, soloAdministrador, deletePresupuestoAnual);

export default router;