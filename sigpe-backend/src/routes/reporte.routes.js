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
import { requierePermiso } from '../middlewares/permisos.middleware.js';

const router = Router();

router.get('/estado-cuenta/:id_cuenta', verificarToken, requierePermiso('pagos.consultar'), getEstadoCuenta);
router.get('/caja-hoy', verificarToken, requierePermiso('reportes.consultar'), getCajaDelDia);
router.get('/morosos', verificarToken, requierePermiso('reportes.consultar'), getMorosos);
router.get('/dashboard', verificarToken, requierePermiso('reportes.consultar'), getDashboardData);
router.get('/completo', verificarToken, requierePermiso('reportes.consultar'), getReporteCompletoData);
router.get('/actividad', verificarToken, requierePermiso('reportes.consultar'), getActividadCompletaData);

export default router;