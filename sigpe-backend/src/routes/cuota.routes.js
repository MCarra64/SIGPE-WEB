import { Router } from 'express';
import { 
  getCuotas, 
  getCuota, 
  postCuota, 
  putCuota, 
  removeCuota 
} from '../controllers/cuota.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/', verificarToken, requierePermiso('pagos.consultar'), getCuotas);
router.get('/:id', verificarToken, requierePermiso('pagos.consultar'), getCuota);
router.post('/', verificarToken, soloAdministrador, postCuota);
router.put('/:id', verificarToken, soloAdministrador, putCuota);
router.delete('/:id', verificarToken, soloAdministrador, removeCuota);

export default router;