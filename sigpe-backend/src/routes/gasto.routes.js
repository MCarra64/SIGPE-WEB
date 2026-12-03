import { Router } from 'express';
import { getGastos, postGasto, getListaCategorias, putGasto, removeGasto, crearCategoriaGasto, actualizarCategoriaGasto, eliminarCategoriaGasto } from '../controllers/gasto.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';
import { soloAdministrador } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', verificarToken, requierePermiso('gastos.consultar'), getGastos);
router.post('/', verificarToken, postGasto);
router.get('/categorias', verificarToken, requierePermiso('gastos.consultar'), getListaCategorias);
router.post('/categorias', verificarToken, soloAdministrador, crearCategoriaGasto);
router.put('/categorias/:id', verificarToken, soloAdministrador, actualizarCategoriaGasto);
router.delete('/categorias/:id', verificarToken, soloAdministrador, eliminarCategoriaGasto);
router.put('/:id', verificarToken, putGasto);
router.delete('/:id', verificarToken, removeGasto);

export default router;