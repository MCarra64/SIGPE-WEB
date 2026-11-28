// src/routes/presupuesto.routes.js
import { Router } from 'express';
import { getPresupuestos, getPresupuesto, postPresupuesto } from '../controllers/presupuesto.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', verificarToken, getPresupuestos);
router.get('/:id', verificarToken, getPresupuesto);
router.post('/', verificarToken, postPresupuesto);

export default router;