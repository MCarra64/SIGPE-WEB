import { Router } from 'express';
import { 
  getCuotas, 
  getCuota, 
  postCuota, 
  putCuota, 
  removeCuota 
} from '../controllers/cuota.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', getCuotas);
router.get('/:id', getCuota);
router.post('/', verificarToken, soloAdministrador, postCuota);
router.put('/:id', verificarToken, soloAdministrador, putCuota);
router.delete('/:id', verificarToken, soloAdministrador, removeCuota);

export default router;