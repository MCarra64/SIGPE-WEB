import { Router } from 'express';
import { 
  getPagos, 
  getPago, 
  postPago, 
  putPago, 
  removePago,
  getPagosCuenta
} from '../controllers/pago.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/', getPagos);
router.get('/cuenta/:id_cuenta', verificarToken, getPagosCuenta);
router.get('/:id', getPago);
router.post('/', verificarToken, postPago); 
router.put('/:id', verificarToken, putPago);
router.delete('/:id', verificarToken, removePago);

export default router;