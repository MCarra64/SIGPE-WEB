import { Router } from 'express';
import { getGastos, postGasto, getListaCategorias, putGasto, removeGasto } from '../controllers/gasto.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/', verificarToken, requierePermiso('gastos.consultar'), getGastos);
router.post('/', verificarToken, postGasto);
router.get('/categorias', verificarToken, requierePermiso('gastos.consultar'), getListaCategorias);
router.put('/:id', verificarToken, putGasto);
router.delete('/:id', verificarToken, removeGasto);

export default router;