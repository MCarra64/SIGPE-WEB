import { 
  getAllAbonados, 
  getAbonadoById, 
  createAbonado, 
  updateAbonado, 
  deleteAbonado,
  getResidentesConEstado,
  getAbonadosInactivos,
  reactivarAbonado
} from '../models/abonado.model.js';
import { createCuenta } from '../models/cuentaServicio.model.js';
import { pool } from '../config/db.js';
import { usuarioTienePermiso } from '../middlewares/permisos.middleware.js';

export const getAbonados = async (req, res) => {
  try {
    const abonados = await getAllAbonados();
    res.json(abonados);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getAbonado = async (req, res) => {
  try {
    const { id } = req.params;
    const abonado = await getAbonadoById(id);

    if (!abonado) {
      return res.status(404).json({ error: 'Abonado no encontrado' });
    }

    res.json(abonado);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const postAbonado = async (req, res) => {
  try {
    if (!(await usuarioTienePermiso(req, 'abonados.crear'))) return res.status(403).json({ error: 'No tienes permiso para registrar abonados.' });
    const { nombres, apellidos, telefono, direccion, mes_inicio, anio_inicio } = req.body;

    if (!nombres || !apellidos) {
      return res.status(400).json({ error: 'Los nombres y apellidos son obligatorios' });
    }

    // 1. Crear el abonado
    const nuevoAbonado = { nombres, apellidos, telefono, direccion };
    const idInsertado = await createAbonado(nuevoAbonado);

    // 2. Validar que el periodo de inicio exista (Si no, lo creamos con su cuota)
    const [periodoExistente] = await pool.execute(
      'SELECT id_periodo FROM periodos WHERE mes = ? AND anio = ?',
      [mes_inicio, anio_inicio]
    );

    let idPeriodo;

    if (periodoExistente.length === 0) {
      // Si el periodo no existe, lo creamos (asumiendo día 1 al último día del mes)
      const fechaInicio = `${anio_inicio}-${String(mes_inicio).padStart(2, '0')}-01`;
      const ultimoDia = new Date(anio_inicio, mes_inicio, 0).getDate();
      const fechaFin = `${anio_inicio}-${String(mes_inicio).padStart(2, '0')}-${ultimoDia}`;

      const [resultPeriodo] = await pool.execute(
        'INSERT INTO periodos (mes, anio, fecha_inicio, fecha_fin) VALUES (?, ?, ?, ?)',
        [mes_inicio, anio_inicio, fechaInicio, fechaFin]
      );
      idPeriodo = resultPeriodo.insertId;
    } else {
      idPeriodo = periodoExistente[0].id_periodo;
    }

    // 3. Validar que la cuota para ese periodo exista
    const [cuotaExistente] = await pool.execute(
      'SELECT id_cuota FROM cuotas WHERE id_periodo = ?',
      [idPeriodo]
    );

    if (cuotaExistente.length === 0) {
      // Aplicar el monto mensual configurado por el administrador.
      let montoCuota = 500;
      try {
        const [configCuota] = await pool.execute(
          "SELECT valor FROM configuracion_sistema WHERE clave = 'cuota_mensual' LIMIT 1"
        );
        montoCuota = Number(configCuota[0]?.valor || 500);
      } catch (configError) {
        if (configError.code !== 'ER_NO_SUCH_TABLE') throw configError;
      }
      await pool.execute(
        'INSERT INTO cuotas (id_periodo, monto, descripcion, estado) VALUES (?, ?, ?, ?)',
        [idPeriodo, montoCuota, `Cuota Mensual ${mes_inicio}/${anio_inicio}`, 'Pendiente']
      );
    }

    // 4. Crear la cuenta de servicio con la fecha calculada
    const fechaInicioCuenta = `${anio_inicio}-${String(mes_inicio).padStart(2, '0')}-01`;
    const numeroCuentaGenerado = `SRV-${idInsertado}-${Math.floor(Math.random() * 1000)}`;
    
    await createCuenta({
      id_abonado: idInsertado,
      numero_cuenta: numeroCuentaGenerado,
      fecha_inicio: fechaInicioCuenta
    });

    res.status(201).json({ 
      mensaje: 'Abonado, cuenta y periodo creados exitosamente', 
      id_abonado: idInsertado 
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};


export const putAbonado = async (req, res) => {
  try {
    if (!(await usuarioTienePermiso(req, 'abonados.editar'))) return res.status(403).json({ error: 'No tienes permiso para modificar abonados.' });
    const { id } = req.params;
    const { nombres, apellidos, telefono, direccion } = req.body;

    if (!nombres || !apellidos) {
      return res.status(400).json({ error: 'Los nombres y apellidos son obligatorios' });
    }

    const filasAfectadas = await updateAbonado(id, { nombres, apellidos, telefono, direccion });

    if (filasAfectadas === 0) {
      return res.status(404).json({ error: 'Abonado no encontrado' });
    }

    res.json({ mensaje: 'Abonado actualizado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const removeAbonado = async (req, res) => {
  try {
    const { id } = req.params;
    if (!(await usuarioTienePermiso(req, 'abonados.eliminar'))) return res.status(403).json({ error: 'No tienes permiso para desactivar abonados.' });
    const filasAfectadas = await deleteAbonado(id);

    if (filasAfectadas === 0) {
      return res.status(404).json({ error: 'Abonado no encontrado' });
    }

    res.json({ mensaje: 'Abonado desactivado correctamente' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};

export const getTablaResidentes = async (req, res) => {
  try {
    const residentes = await getResidentesConEstado();
    res.json(residentes);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Error interno del servidor' });
  }
};
export const getInactivos = async (req, res) => {
  try {
    const inactivos = await getAbonadosInactivos();
    res.json(inactivos);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'No se pudieron cargar los abonados inactivos.' });
  }
};

export const postReactivarAbonado = async (req, res) => {
  try {
    if (!(await usuarioTienePermiso(req, 'abonados.reactivar'))) return res.status(403).json({ error: 'No tienes permiso para reactivar abonados.' });
    const id = Number(req.params.id);
    const mes = Number(req.body.mes_inicio);
    const anio = Number(req.body.anio_inicio);
    const actual = new Date();
    if (!Number.isInteger(mes) || mes < 1 || mes > 12 || !Number.isInteger(anio) || anio < 2000 || anio > actual.getFullYear() || (anio === actual.getFullYear() && mes > actual.getMonth() + 1)) {
      return res.status(400).json({ error: 'Selecciona un mes y año de inicio válidos.' });
    }
    const reactivado = await reactivarAbonado(id, mes, anio);
    if (!reactivado) return res.status(404).json({ error: 'No se encontró un abonado inactivo con ese identificador.' });
    res.json({ mensaje: 'Abonado reactivado correctamente.', fecha_inicio: anio + '-' + String(mes).padStart(2, '0') + '-01' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'No se pudo reactivar el abonado.' });
  }
};
