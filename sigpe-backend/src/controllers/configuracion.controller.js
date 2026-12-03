import { getConfiguracionAdministrativa, actualizarCuotaMensual } from '../models/configuracion.model.js';

export const getConfiguracion = async (req, res) => {
  try {
    res.json(await getConfiguracionAdministrativa());
  } catch (error) {
    console.error('Error al consultar configuración:', error);
    res.status(500).json({ error: 'No se pudo cargar la configuración administrativa. Verifica que se haya ejecutado la migración.' });
  }
};

export const putCuotaMensual = async (req, res) => {
  try {
    const monto = Number(req.body?.monto);
    const aplicarFuturos = req.body?.aplicar_futuros === true;
    if (!Number.isFinite(monto) || monto <= 0 || monto > 1000000) {
      return res.status(400).json({ error: 'El monto debe ser mayor que cero y no superar L 1,000,000.' });
    }
    const resultado = await actualizarCuotaMensual(monto, Number(req.usuario.id_usuario), aplicarFuturos);
    res.json({
      mensaje: 'Cuota mensual predeterminada actualizada.',
      cuota_mensual: Number(monto.toFixed(2)),
      periodos_actualizados: resultado.periodos_actualizados
    });
  } catch (error) {
    console.error('Error al actualizar cuota mensual:', error);
    res.status(500).json({ error: 'No se pudo actualizar la cuota mensual.' });
  }
};
