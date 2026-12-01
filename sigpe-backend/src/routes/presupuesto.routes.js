import { Router } from 'express';
import { getPresupuestos, getPresupuesto, postPresupuesto, getResumen, getAnios } from '../controllers/presupuesto.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/anios', verificarToken, getAnios);
router.get('/resumen/:anio', verificarToken, getResumen);
router.get('/', verificarToken, getPresupuestos);
router.get('/:id', verificarToken, getPresupuesto);
router.post('/', verificarToken, postPresupuesto);

export default router;