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
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/', verificarToken, requierePermiso('pagos.consultar'), getPagos);
router.get('/cuenta/:id_cuenta', verificarToken, requierePermiso('pagos.consultar'), getPagosCuenta);
router.get('/:id', verificarToken, requierePermiso('pagos.consultar'), getPago);
router.post('/', verificarToken, postPago); 
router.put('/:id', verificarToken, putPago);
router.delete('/:id', verificarToken, removePago);

export default router;