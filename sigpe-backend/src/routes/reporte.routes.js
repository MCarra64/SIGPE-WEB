import { Router } from 'express';
import { 
    getEstadoCuenta, 
    getCajaDelDia, 
    getMorosos,
    getDashboardData,
    getReporteCompletoData,
    getActividadCompletaData
} from '../controllers/reporte.controller.js';
import { verificarToken } from '../middlewares/auth.middleware.js';

const router = Router();

router.get('/estado-cuenta/:id_cuenta', verificarToken, getEstadoCuenta);
router.get('/caja-hoy', verificarToken, getCajaDelDia);
router.get('/morosos', verificarToken, getMorosos);
router.get('/dashboard', verificarToken, getDashboardData);
router.get('/completo', verificarToken, getReporteCompletoData);
router.get('/actividad', verificarToken, getActividadCompletaData);

export default router;