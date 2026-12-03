import { Router } from 'express';
import { 
  getAbonados, 
  getAbonado, 
  postAbonado, 
  putAbonado, 
  removeAbonado,
  getTablaResidentes,
  getInactivos,
  postReactivarAbonado
} from '../controllers/abonado.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/inactivos', verificarToken, requierePermiso('abonados.consultar'), getInactivos);
router.post('/:id/reactivar', verificarToken, requierePermiso('abonados.reactivar'), postReactivarAbonado);
router.get('/tabla', verificarToken, requierePermiso('abonados.consultar'), getTablaResidentes);
router.get('/', verificarToken, requierePermiso('abonados.consultar'), getAbonados);
router.get('/:id', verificarToken, requierePermiso('abonados.consultar'), getAbonado);
router.post('/', verificarToken, postAbonado);
router.put('/:id', verificarToken, putAbonado);
router.delete('/:id', verificarToken, removeAbonado);

export default router;