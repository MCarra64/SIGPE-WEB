const formatoLempiras = valor => `L ${Number(valor || 0).toLocaleString('es-HN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const escaparReporte = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fechaReporte = valor => valor ? new Date(`${String(valor).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';
let reporteData = null;
let graficoFlujo = null;
let graficoCategorias = null;
let graficoPresupuesto = null;

document.addEventListener('DOMContentLoaded', async () => {
  const estado = document.getElementById('reporte-estado');
  const token = localStorage.getItem('token');
  if (!token) { estado.textContent = 'Tu sesión no está activa. Inicia sesión para consultar el reporte.'; return; }
  try {
    const response = await fetch('http://localhost:4000/api/reportes/completo', { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo cargar el reporte');
    reporteData = data;
    cargarOpciones();
    const anioPreseleccionado = new URLSearchParams(window.location.search).get('anio');
    if (anioPreseleccionado && /^\\d{4}$/.test(anioPreseleccionado)) {
      document.getElementById('filtro-desde').value = `${anioPreseleccionado}-01-01`;
      document.getElementById('filtro-hasta').value = `${anioPreseleccionado}-12-31`;
    }
    renderizarReporte();
    estado.textContent = 'Información cargada. Ajusta los filtros para personalizar el informe.';
  } catch (error) {
    console.error('Error en reporte general:', error);
    estado.textContent = error.message || 'Ocurrió un error al cargar el reporte.';
    estado.classList.add('text-red-600');
  }

  ['filtro-tipo','filtro-desde','filtro-hasta','filtro-categoria','filtro-usuario','filtro-residentes'].forEach(id => {
    document.getElementById(id).addEventListener('change', renderizarReporte);
  });
  document.querySelectorAll('.seccion-check').forEach(check => check.addEventListener('change', () => {
    const section = document.getElementById(check.dataset.section);
    section.classList.toggle('hidden-print', !check.checked);
  }));
  document.getElementById('btn-limpiar-filtros').addEventListener('click', () => {
    ['filtro-desde','filtro-hasta','filtro-categoria','filtro-usuario'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('filtro-tipo').value = 'todos';
    Array.from(document.getElementById('filtro-residentes').options).forEach(o => o.selected = false);
    document.querySelectorAll('.seccion-check').forEach(c => { c.checked = true; document.getElementById(c.dataset.section).classList.remove('hidden-print'); });
    renderizarReporte();
  });
  document.getElementById('btn-generar-pdf').addEventListener('click', () => window.print());
  document.getElementById('reporte-fecha').textContent = `Generado: ${new Date().toLocaleString('es-HN')}`;
});

function cargarOpciones() {
  const categorias = [...new Map((reporteData.gastos_recientes || []).map(g => [g.id_categoria_gasto, {id:g.id_categoria_gasto,nombre:g.categoria}])).values()];
  document.getElementById('filtro-categoria').innerHTML = '<option value="">Todas las categorías</option>' + categorias.map(c => `<option value="${c.id}">${escaparReporte(c.nombre)}</option>`).join('');
  document.getElementById('filtro-usuario').innerHTML = '<option value="">Todos los usuarios</option>' + (reporteData.usuarios || []).map(u => `<option value="${u.id_usuario}">${escaparReporte(u.nombre)} ${escaparReporte(u.apellido)}</option>`).join('');
  document.getElementById('filtro-residentes').innerHTML = (reporteData.abonados || []).filter(a => a.id_cuenta).map(a => `<option value="${a.id_cuenta}">${escaparReporte(a.apellidos)} ${escaparReporte(a.nombres)} · ${escaparReporte(a.numero_cuenta)}</option>`).join('');
}

function renderizarReporte() {
  if (!reporteData) return;
  const tipo = document.getElementById('filtro-tipo').value;
  const desde = document.getElementById('filtro-desde').value;
  const hasta = document.getElementById('filtro-hasta').value;
  const categoria = document.getElementById('filtro-categoria').value;
  const usuario = document.getElementById('filtro-usuario').value;
  const cuentas = Array.from(document.getElementById('filtro-residentes').selectedOptions).map(o => Number(o.value));
  const fechaValida = f => (!desde || String(f || '').slice(0,10) >= desde) && (!hasta || String(f || '').slice(0,10) <= hasta);
  let pagos = (reporteData.pagos_recientes || []).filter(p => fechaValida(p.fecha_pago));
  let gastos = (reporteData.gastos_recientes || []).filter(g => fechaValida(g.fecha));
  let residentes = (reporteData.abonados || []).filter(a => cuentas.length
    ? cuentas.includes(Number(a.id_cuenta))
    : fechaValida(a.fecha_registro));
  if (tipo === 'pagos') { gastos = []; if (!cuentas.length) residentes = []; }
  if (tipo === 'gastos') { pagos = []; if (!cuentas.length) residentes = []; }
  if (tipo === 'residentes') gastos = [];
  if (cuentas.length) {
    pagos = pagos.filter(p => cuentas.includes(Number(p.id_cuenta)));
    residentes = residentes.filter(a => cuentas.includes(Number(a.id_cuenta)));
    gastos = [];
  }
  if (usuario) {
    pagos = pagos.filter(p => Number(p.id_usuario) === Number(usuario));
    gastos = gastos.filter(g => Number(g.id_usuario) === Number(usuario));
  }
  if (categoria) gastos = gastos.filter(g => Number(g.id_categoria_gasto) === Number(categoria));
  const totalPagos = pagos.reduce((s,p)=>s+Number(p.monto_pagado||0),0);
  const totalGastos = gastos.reduce((s,g)=>s+Number(g.monto||0),0);
  const totalMovimientos = pagos.length + gastos.length + residentes.length;
  document.getElementById('rep-recaudado').textContent = formatoLempiras(totalPagos);
  document.getElementById('rep-gastado').textContent = formatoLempiras(totalGastos);
  document.getElementById('rep-saldo').textContent = formatoLempiras(totalPagos-totalGastos);
  document.getElementById('rep-movimientos').textContent = totalMovimientos.toLocaleString('es-HN');
  document.getElementById('reporte-periodo').textContent = desde || hasta ? `Período: ${desde || 'inicio'} al ${hasta || 'actualidad'}` : 'Todos los registros disponibles';

  document.getElementById('rep-pagos-total').textContent = `${pagos.length} pagos · ${formatoLempiras(totalPagos)}`;
  document.getElementById('rep-pagos').innerHTML = pagos.length ? pagos.map(p=>`<tr><td class="p-3 whitespace-nowrap">${fechaReporte(p.fecha_pago)}</td><td class="p-3">${escaparReporte(p.nombre_abonado)}</td><td class="p-3">${p.mes}/${p.anio}</td><td class="p-3">${escaparReporte(p.numero_recibo||'—')}</td><td class="p-3">${escaparReporte(p.nombre_cajero)}</td><td class="p-3 text-right font-semibold text-emerald-700">${formatoLempiras(p.monto_pagado)}</td></tr>`).join('') : '<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay pagos para los filtros seleccionados.</td></tr>';
  document.getElementById('rep-gastos-total').textContent = `${gastos.length} gastos · ${formatoLempiras(totalGastos)}`;
  document.getElementById('rep-gastos').innerHTML = gastos.length ? gastos.map(g=>`<tr><td class="p-3 whitespace-nowrap">${fechaReporte(g.fecha)}</td><td class="p-3">${escaparReporte(g.titular||'—')}</td><td class="p-3">${escaparReporte(g.descripcion||'—')}</td><td class="p-3">${escaparReporte(g.categoria)}</td><td class="p-3">${escaparReporte(g.registrado_por)}</td><td class="p-3 text-right font-semibold text-red-700">${formatoLempiras(g.monto)}</td></tr>`).join('') : '<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay gastos para los filtros seleccionados.</td></tr>';

  const deudaPorCuenta = new Map((reporteData.morosos||[]).map(m=>[Number(m.id_cuenta),Number(m.deuda_total||0)]));
  const pagosPorCuenta = new Map();
  pagos.forEach(p=>pagosPorCuenta.set(Number(p.id_cuenta),(pagosPorCuenta.get(Number(p.id_cuenta))||0)+Number(p.monto_pagado||0)));
  const filasResidentes = residentes.filter(a=>!cuentas.length || cuentas.includes(Number(a.id_cuenta)));
  document.getElementById('rep-residentes').innerHTML = filasResidentes.length ? filasResidentes.map(a=>`<tr><td class="p-3 font-medium">${escaparReporte(a.nombres)} ${escaparReporte(a.apellidos)}</td><td class="p-3">${escaparReporte(a.numero_cuenta||'—')}</td><td class="p-3">${escaparReporte(a.direccion||'—')}</td><td class="p-3">${escaparReporte(a.telefono||'—')}</td><td class="p-3 text-right">${formatoLempiras(pagosPorCuenta.get(Number(a.id_cuenta))||0)}</td><td class="p-3 text-right font-semibold text-red-700">${formatoLempiras(deudaPorCuenta.get(Number(a.id_cuenta))||0)}</td></tr>`).join('') : '<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay residentes para los filtros seleccionados.</td></tr>';

  const mensual = new Map();
  pagos.forEach(p=>{const k=String(p.fecha_pago).slice(0,7);const v=mensual.get(k)||{ingresos:0,egresos:0};v.ingresos+=Number(p.monto_pagado||0);mensual.set(k,v);});
  gastos.forEach(g=>{const k=String(g.fecha).slice(0,7);const v=mensual.get(k)||{ingresos:0,egresos:0};v.egresos+=Number(g.monto||0);mensual.set(k,v);});
  const meses=[...mensual.keys()].sort();
  if(graficoFlujo) graficoFlujo.destroy();
  graficoFlujo=new Chart(document.getElementById('rep-flujo'),{type:'bar',data:{labels:meses,datasets:[{label:'Ingresos',data:meses.map(k=>mensual.get(k).ingresos),backgroundColor:'#005e9a',borderRadius:5},{label:'Egresos',data:meses.map(k=>mensual.get(k).egresos),backgroundColor:'#0f9b8e',borderRadius:5}]},options:{responsive:true,maintainAspectRatio:false,scales:{y:{beginAtZero:true}}}});
  const porCategoria=new Map();
  gastos.forEach(g=>porCategoria.set(g.categoria,(porCategoria.get(g.categoria)||0)+Number(g.monto||0)));
  if(graficoCategorias) graficoCategorias.destroy();
  graficoCategorias=new Chart(document.getElementById('rep-categorias'),{type:'doughnut',data:{labels:[...porCategoria.keys()],datasets:[{data:[...porCategoria.values()],backgroundColor:['#005e9a','#0f9b8e','#e39b37','#7b61a8','#d45d79','#6b879b']}]},options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{position:'bottom'}}}});

  const anioPresupuesto = Number((desde || hasta || new Date().toISOString().slice(0,10)).slice(0,4));
  const datosPresupuesto = (reporteData.presupuesto_categorias || []).filter(x => Number(x.anio) === anioPresupuesto);
  document.getElementById('rep-presupuesto-anio').textContent = `Año fiscal ${anioPresupuesto}`;
  document.getElementById('rep-presupuesto-nota').textContent = datosPresupuesto.length
    ? 'Los montos ejecutados corresponden a los gastos registrados en cada categoría durante el año fiscal.'
    : 'No existe una planificación presupuestaria con categorías asignadas para este año fiscal.';
  if(graficoPresupuesto) graficoPresupuesto.destroy();
  graficoPresupuesto = new Chart(document.getElementById('rep-presupuesto'), {
    type: 'bar',
    data: {
      labels: datosPresupuesto.map(x => x.categoria),
      datasets: [
        { label: 'Planificado', data: datosPresupuesto.map(x => Number(x.planificado || 0)), backgroundColor: '#005e9a', borderRadius: 5 },
        { label: 'Ejecutado', data: datosPresupuesto.map(x => Number(x.gasto_real || 0)), backgroundColor: '#d97757', borderRadius: 5 }
      ]
    },
    options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true } }, plugins: { legend: { position: 'bottom' } } }
  });
}
const formatoLempurasSeguro = valor => formatoLempiras(valor);
