const escapeActividad = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const formatoActividad = value => `L ${Number(value || 0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const fechaActividad = value => value ? new Date(`${String(value).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN',{day:'2-digit',month:'long',year:'numeric'}) : 'Fecha no disponible';

document.addEventListener('DOMContentLoaded', async () => {
  const token = localStorage.getItem('token');
  const lista = document.getElementById('lista-actividad');
  const resumen = document.getElementById('actividad-resumen');
  const filtroAnio = document.getElementById('filtro-anio-actividad');
  if (!token) return;
  let actividades = [];
  try {
    const response = await fetch('http://localhost:4000/api/reportes/actividad', {headers:{Authorization:`Bearer ${token}`}});
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'No se pudo cargar la actividad');
    actividades = Array.isArray(data.actividades) ? data.actividades : [];
    const anios=[...new Set(actividades.map(item=>{const s=String(item.fecha||'');const m=s.match(/^(\\d{4})/);if(m)return Number(m[1]);const d=new Date(item.fecha);return Number.isNaN(d.getTime())?null:d.getFullYear();}).filter(Number.isInteger))].sort((a,b)=>b-a);
    const actual=new Date().getFullYear();
    filtroAnio.innerHTML=[actual,...anios.filter(a=>a!==actual)].map(a=>`<option value="${a}">${a}</option>`).join('')+'<option value="personalizado">Período personalizado</option>';
    filtroAnio.value=String(actual); document.getElementById('filtro-desde').value=`${actual}-01-01`; document.getElementById('filtro-hasta').value=`${actual}-12-31`;
    render();
  } catch (error) {
    lista.innerHTML = `<p class="py-6 text-center text-red-600">${escapeActividad(error.message)}</p>`;
    resumen.textContent = 'No fue posible cargar el historial.';
  }

  function render() {
    const tipo = document.getElementById('filtro-tipo').value;
    const desde = document.getElementById('filtro-desde').value;
    const hasta = document.getElementById('filtro-hasta').value;
    const anio = filtroAnio.value;
    const filtradas = actividades.filter(item => {
      const fecha = String(item.fecha || '').slice(0,10);
      return (tipo === 'todos' || item.tipo === tipo) && (!desde || fecha >= desde) && (!hasta || fecha <= hasta) && (anio === 'personalizado' || fecha.slice(0,4) === anio);
    });
    resumen.textContent = `${filtradas.length} de ${actividades.length} movimientos mostrados`;
    if (!filtradas.length) {
      lista.innerHTML = '<p class="py-8 text-center text-slate-500">No hay movimientos que coincidan con los filtros.</p>';
      return;
    }
    lista.innerHTML = filtradas.map(item => {
      const pago = item.tipo === 'pago';
      const gasto = item.tipo === 'gasto';
      const href = pago || item.tipo === 'abonado'
        ? (item.id_cuenta ? `residentes.html?perfil=${encodeURIComponent(item.id_cuenta)}` : 'residentes.html')
        : (item.id_gasto ? `gastos.html?gasto=${encodeURIComponent(item.id_gasto)}` : 'gastos.html');
      const etiqueta = pago ? 'Pago' : gasto ? 'Gasto' : 'Abonado';
      const color = pago ? 'bg-emerald-50 text-emerald-700' : gasto ? 'bg-red-50 text-red-700' : 'bg-blue-50 text-blue-700';
      const monto = item.tipo === 'abonado' ? '' : `<span class="font-semibold whitespace-nowrap ${pago?'text-emerald-700':'text-red-700'}">${pago?'+':'−'}${formatoActividad(item.monto)}</span>`;
      return `<a href="${href}" class="flex flex-wrap sm:flex-nowrap items-center gap-3 py-4 hover:bg-slate-50 px-2 rounded-lg transition-colors">
        <span class="rounded-full px-3 py-1 text-xs font-semibold ${color}">${etiqueta}</span>
        <span class="min-w-0 flex-1"><span class="block font-semibold text-slate-800">${escapeActividad(item.titulo)}</span><span class="block text-sm text-slate-500 truncate">${escapeActividad(item.detalle)}</span><span class="block text-xs text-slate-400 mt-1">${fechaActividad(item.fecha)}</span></span>
        ${monto}
      </a>`;
    }).join('');
  }
  document.getElementById('filtro-tipo').addEventListener('change',render);
  ['filtro-desde','filtro-hasta'].forEach(id=>document.getElementById(id).addEventListener('change',()=>{filtroAnio.value='personalizado';render();}));
  filtroAnio.addEventListener('change',()=>{if(filtroAnio.value!=='personalizado'){const a=filtroAnio.value;document.getElementById('filtro-desde').value=`${a}-01-01`;document.getElementById('filtro-hasta').value=`${a}-12-31`;}render();});
  document.getElementById('limpiar-filtros').addEventListener('click', () => {
    document.getElementById('filtro-tipo').value = 'todos';
    const actual=new Date().getFullYear(); filtroAnio.value=String(actual);
    document.getElementById('filtro-desde').value = `${actual}-01-01`;
    document.getElementById('filtro-hasta').value = `${actual}-12-31`;
    render();
  });
});