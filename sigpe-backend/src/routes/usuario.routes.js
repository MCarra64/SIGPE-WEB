import { Router } from 'express';
import { 
  getUsuarios,\n  getPermisosPropios, 
  postUsuario, 
  putUsuario, 
  removeUsuario,
  cambiarPassword,
  cambiarEstadoUsuario,
  getHistorial
} from '../controllers/usuario.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/permisos', verificarToken, getPermisosPropios);\nrouter.get('/', verificarToken, soloAdministrador, getUsuarios);
router.post('/', verificarToken, soloAdministrador, postUsuario);
router.put('/:id', verificarToken, soloAdministrador, putUsuario);
router.put('/:id/password', verificarToken, cambiarPassword);
router.put('/:id/estado', verificarToken, soloAdministrador, cambiarEstadoUsuario);
router.delete('/:id', verificarToken, soloAdministrador, removeUsuario);
router.get('/:id/historial', verificarToken, getHistorial);

export default router;