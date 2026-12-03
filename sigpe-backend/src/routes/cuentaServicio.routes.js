import { Router } from 'express';
import { 
  getCuentas, 
  getCuenta, 
  getCuentasDeAbonado,
  postCuenta, 
  putCuenta, 
  removeCuenta,
  getPendientesCuenta
} from '../controllers/cuentaServicio.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/', verificarToken, requierePermiso('cuentas.consultar'), getCuentas);
router.get('/:id', verificarToken, requierePermiso('cuentas.consultar'), getCuenta);
router.get('/abonado/:idAbonado', verificarToken, requierePermiso('cuentas.consultar'), getCuentasDeAbonado);
router.post('/', verificarToken, postCuenta);
router.put('/:id', verificarToken, putCuenta);
router.delete('/:id', verificarToken, removeCuenta);
router.get('/:id/pendientes', verificarToken, requierePermiso('pagos.consultar'), getPendientesCuenta);

export default router;