const formatoLempiras = valor => `L ${Number(valor || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const escaparReporte = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fechaReporte = valor => valor ? new Date(`${String(valor).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';

document.addEventListener('DOMContentLoaded', async () => {
  const estado = document.getElementById('reporte-estado');
  const token = localStorage.getItem('token');
  if (!token) {
    estado.textContent = 'Tu sesión no está activa. Inicia sesión para consultar el reporte.';
    return;
  }

  try {
    const response = await fetch('http://localhost:4000/api/reportes/completo', {
      headers: { Authorization: `Bearer ${token}` }
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo cargar el reporte');

    const resumen = data.resumen || {};
    const recaudado = Number(resumen.total_recaudado || 0);
    const gastado = Number(resumen.total_gastado || 0);
    document.getElementById('rep-recaudado').textContent = formatoLempiras(recaudado);
    document.getElementById('rep-gastado').textContent = formatoLempiras(gastado);
    document.getElementById('rep-saldo').textContent = formatoLempiras(recaudado - gastado);
    document.getElementById('rep-abonados').textContent = Number(resumen.abonados_activos || 0).toLocaleString('es-HN');

    const flujo = data.flujo_mensual || [];
    const nombresMes = ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'];
    const labels = flujo.map(item => {
      const [anio, mes] = item.mes_anio.split('-');
      return `${nombresMes[Number(mes) - 1]} ${anio.slice(2)}`;
    });
    new Chart(document.getElementById('rep-flujo'), {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Ingresos', data: flujo.map(x => Number(x.ingresos)), backgroundColor: '#005e9a', borderRadius: 5 },
          { label: 'Egresos', data: flujo.map(x => Number(x.egresos)), backgroundColor: '#0f9b8e', borderRadius: 5 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } } }
    });

    const categorias = (data.gastos_por_categoria || []).filter(x => Number(x.total) > 0);
    new Chart(document.getElementById('rep-categorias'), {
      type: 'doughnut',
      data: {
        labels: categorias.map(x => x.categoria),
        datasets: [{ data: categorias.map(x => Number(x.total)), backgroundColor: ['#005e9a','#0f9b8e','#e39b37','#7b61a8','#d45d79','#6b879b'] }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
    });

    const morosos = data.morosos || [];
    const deudaPendiente = morosos.reduce((total, cuenta) => total + Number(cuenta.deuda_total || 0), 0);
    document.getElementById('rep-deuda').textContent = formatoLempiras(deudaPendiente);
    document.getElementById('rep-cuentas-deuda').textContent = `${morosos.length} cuentas con saldo pendiente`;
    document.getElementById('rep-morosos-total').textContent = `${morosos.length} cuentas`;
    document.getElementById('rep-morosos').innerHTML = morosos.length ? morosos.map(x => `
      <tr>
        <td class="p-3 font-medium">${escaparReporte(x.nombre_abonado)}</td>
        <td class="p-3">${escaparReporte(x.numero_cuenta)}</td>
        <td class="p-3">${escaparReporte(x.telefono || '—')}</td>
        <td class="p-3 text-right">${Number(x.periodos_pendientes || 0)}</td>
        <td class="p-3 text-right font-semibold text-red-700">${formatoLempiras(x.deuda_total)}</td>
      </tr>`).join('') : '<tr><td colspan="5" class="p-4 text-center text-slate-500">No hay cuentas con saldo pendiente.</td></tr>';

    const pagos = data.pagos_recientes || [];
    document.getElementById('rep-pagos').innerHTML = pagos.length ? pagos.map(x => `
      <tr>
        <td class="p-3 whitespace-nowrap">${fechaReporte(x.fecha_pago)}</td>
        <td class="p-3">${escaparReporte(x.nombre_abonado)}</td>
        <td class="p-3">${escaparReporte(x.numero_recibo || '—')}</td>
        <td class="p-3 text-right font-semibold text-emerald-700">${formatoLempiras(x.monto_pagado)}</td>
      </tr>`).join('') : '<tr><td colspan="4" class="p-4 text-center text-slate-500">No hay pagos registrados.</td></tr>';

    const gastos = data.gastos_recientes || [];
    document.getElementById('rep-gastos').innerHTML = gastos.length ? gastos.map(x => `
      <tr>
        <td class="p-3 whitespace-nowrap">${fechaReporte(x.fecha)}</td>
        <td class="p-3">${escaparReporte(x.titular || x.descripcion)}</td>
        <td class="p-3">${escaparReporte(x.categoria)}</td>
        <td class="p-3 text-right font-semibold text-red-700">${formatoLempiras(x.monto)}</td>
      </tr>`).join('') : '<tr><td colspan="4" class="p-4 text-center text-slate-500">No hay gastos registrados.</td></tr>';

    estado.textContent = `Reporte actualizado · ${new Date().toLocaleString('es-HN')}`;
  } catch (error) {
    console.error('Error en reporte general:', error);
    estado.textContent = error.message || 'Ocurrió un error al cargar el reporte.';
    estado.classList.add('text-red-600');
  }
});