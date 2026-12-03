import { Router } from 'express';
import { 
  getPeriodos, 
  getPeriodo, 
  postPeriodo, 
  putPeriodo, 
  removePeriodo 
} from '../controllers/periodo.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/', verificarToken, requierePermiso('pagos.consultar'), getPeriodos);
router.get('/:id', verificarToken, requierePermiso('pagos.consultar'), getPeriodo);
router.post('/', verificarToken, soloAdministrador, postPeriodo);
router.put('/:id', verificarToken, soloAdministrador, putPeriodo);
router.delete('/:id', verificarToken, soloAdministrador, removePeriodo);

export default router;