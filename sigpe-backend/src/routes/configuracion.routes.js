import { Router } from 'express';
import { getConfiguracion, putCuotaMensual } from '../controllers/configuracion.controller.js';
import { verificarToken, soloAdministrador } from '../middlewares/auth.middleware.js';

const router = Router();
router.get('/', verificarToken, soloAdministrador, getConfiguracion);
router.put('/cuota-mensual', verificarToken, soloAdministrador, putCuotaMensual);
export default router;
