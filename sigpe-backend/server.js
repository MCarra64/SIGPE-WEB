import cron from 'node-cron';
import { pool } from './src/config/db.js';
import dotenv from 'dotenv';
import app from './src/app.js';
import { testConnection } from './src/config/db.js';

dotenv.config();

const PORT = process.env.PORT || 4000;

cron.schedule('0 0 1 * *', async () => {
  console.log('⏰ Ejecutando tarea automática: Generando cuotas del nuevo mes...');
  try {
    const hoy = new Date();
    const mesActual = hoy.getMonth() + 1; // getMonth() va de 0 a 11
    const anioActual = hoy.getFullYear();

    // 1. Verificar si ya existe el periodo
    const [periodos] = await pool.execute(
      'SELECT id_periodo FROM periodos WHERE mes = ? AND anio = ?',
      [mesActual, anioActual]
    );

    let idPeriodo;
    
    if (periodos.length === 0) {
      // 2. Crear el periodo si no existe
      const primerDia = `${anioActual}-${String(mesActual).padStart(2, '0')}-01`;
      // Calculamos el último día del mes
      const ultimoDia = new Date(anioActual, mesActual, 0).toISOString().split('T')[0];

      const [resultPeriodo] = await pool.execute(
        'INSERT INTO periodos (mes, anio, fecha_inicio, fecha_fin) VALUES (?, ?, ?, ?)',
        [mesActual, anioActual, primerDia, ultimoDia]
      );
      idPeriodo = resultPeriodo.insertId;
      console.log(`✅ Periodo ${mesActual}/${anioActual} creado.`);
    } else {
      idPeriodo = periodos[0].id_periodo;
    }

    // 3. Crear la cuota estándar para ese periodo (si no existe)
    const [cuotas] = await pool.execute(
      'SELECT id_cuota FROM cuotas WHERE id_periodo = ?',
      [idPeriodo]
    );

    if (cuotas.length === 0) {
      await pool.execute(
        'INSERT INTO cuotas (id_periodo, monto, descripcion, estado) VALUES (?, ?, ?, ?)',
        [idPeriodo, 150.00, `Cuota Mantenimiento ${mesActual}/${anioActual}`, 'Pendiente']
      );
      console.log(`✅ Cuota generada para el periodo ${mesActual}/${anioActual}.`);
    }

  } catch (error) {
    console.error('❌ Error en la tarea automática:', error);
  }
});

const startServer = async () => {
  await testConnection();

  app.listen(PORT, () => {
    console.log(`🚀 Servidor backend corriendo en http://localhost:${PORT}`);
  });
};

startServer();