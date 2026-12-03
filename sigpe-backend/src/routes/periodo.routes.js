import { Router } from 'express';
import { 
  getPeriodos, 
  getPeriodo, 
  postPeriodo, 
  putPeriodo, 
  removePeriodo 
} from '../controllers/periodo.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', getPeriodos);
router.get('/:id', getPeriodo);
router.post('/', verificarToken, soloAdministrador, postPeriodo);
router.put('/:id', verificarToken, soloAdministrador, putPeriodo);
router.delete('/:id', verificarToken, soloAdministrador, removePeriodo);

export default router;