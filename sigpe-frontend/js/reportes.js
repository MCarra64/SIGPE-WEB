const formatoLempiras = valor => `L ${Number(valor || 0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const escaparReporte = valor => String(valor ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fechaReporte = valor => valor ? new Date(`${String(valor).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';
const seccionesPorTipo = {
 todos:[['seccion-resumen','Indicadores generales'],['seccion-graficos','Gráficos generales'],['seccion-presupuesto','Ejecución presupuestaria'],['seccion-pagos','Detalle de ingresos'],['seccion-gastos','Detalle de egresos'],['seccion-residentes','Directorio y morosidad']],
 ingresos_egresos:[['seccion-resumen','Resumen de ingresos y egresos'],['seccion-graficos','Análisis de movimientos'],['seccion-pagos','Detalle de ingresos'],['seccion-gastos','Detalle de egresos']],
 presupuesto_caja:[['seccion-resumen','Resumen de presupuesto y caja'],['seccion-graficos','Flujo de caja y ejecución'],['seccion-presupuesto','Ejecución presupuestaria'],['seccion-pagos','Ingresos de caja'],['seccion-gastos','Egresos de caja']],
 residentes:[['seccion-resumen','Indicadores de residentes y morosidad'],['seccion-graficos','Análisis de morosidad'],['seccion-residentes','Directorio y estado de cuenta']]
};
let reporteData=null, charts={uno:null,dos:null,presupuesto:null}, datosActuales={}, categoriasSeleccionadasReporte=[];
const money=value=>Number(value||0);
const fechaEnRango=(value,desde,hasta)=>{const f=String(value||'').slice(0,10);return (!desde||f>=desde)&&(!hasta||f<=hasta)};
const crearGrafico=(key,canvas,type,labels,datasets,extra={})=>{
 if(charts[key]) charts[key].destroy();
 charts[key]=new Chart(document.getElementById(canvas),{type,data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{position:'bottom'}},scales:type==='doughnut'?{}:{y:{beginAtZero:true},x:{ticks:{autoSkip:true,maxRotation:0}}},...extra}});
};
document.addEventListener('DOMContentLoaded',async()=>{
 const estado=document.getElementById('reporte-estado'),token=localStorage.getItem('token');
 if(!token){estado.textContent='Tu sesión no está activa. Inicia sesión para consultar el reporte.';return;}
 const usuarioReporte=JSON.parse(localStorage.getItem('usuario')||'{}');
 const puedeExportarReporte=Number(usuarioReporte.id_rol)===1||(usuarioReporte.permisos||[]).includes('reportes.exportar');
 ['btn-generar-excel','btn-generar-pdf'].forEach(id=>document.getElementById(id)?.classList.toggle('hidden',!puedeExportarReporte));
 try{
  const response=await fetch('http://localhost:4000/api/reportes/completo',{headers:{Authorization:`Bearer ${token}`}});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'No se pudo cargar el reporte');
  reporteData=data;await cargarOpciones(token);
   const anioURL=new URLSearchParams(location.search).get('anio');
   const anioActual=new Date().getFullYear();
   const aniosDisponibles=(reporteData.anios_disponibles||[]).map(Number).filter(Number.isFinite).sort((a,b)=>b-a);
   const selectorAnio=document.getElementById('filtro-anio');
   selectorAnio.innerHTML=aniosDisponibles.map(a=>`<option value="${a}">${a}</option>`).join('')+'<option value="todos">Todos los registros disponibles</option><option value="personalizado">Período personalizado</option>';
   const anioURLValido=anioURL&&/^\d{4}$/.test(anioURL)&&aniosDisponibles.includes(Number(anioURL));
   const anioInicial=anioURLValido?Number(anioURL):(aniosDisponibles.includes(anioActual)?anioActual:(aniosDisponibles[0]||'todos'));
   selectorAnio.value=String(anioInicial);
   document.getElementById('filtro-desde').value=anioInicial==='todos'?'':`${anioInicial}-01-01`;
   document.getElementById('filtro-hasta').value=anioInicial==='todos'?'':`${anioInicial}-12-31`;
  document.getElementById('filtro-tipo').addEventListener('change',()=>{renderizarOpcionesSecciones();renderizarReporte();});
   ['filtro-desde','filtro-hasta','filtro-usuario'].forEach(id=>document.getElementById(id).addEventListener('change',()=>{document.getElementById('filtro-anio').value='personalizado';renderizarReporte();}));
   document.getElementById('filtro-anio').addEventListener('change',e=>{const a=e.target.value;document.getElementById('filtro-desde').value=a==='todos'?'':a==='personalizado'?document.getElementById('filtro-desde').value:`${a}-01-01`;document.getElementById('filtro-hasta').value=a==='todos'?'':a==='personalizado'?document.getElementById('filtro-hasta').value:`${a}-12-31`;renderizarReporte();});
   document.getElementById('filtro-categoria-btn').addEventListener('click',e=>{e.stopPropagation();document.getElementById('filtro-categoria-menu').classList.toggle('hidden');});
   document.getElementById('filtro-categoria-limpiar').addEventListener('click',()=>{categoriasSeleccionadasReporte=[];document.querySelectorAll('.rep-chk-categoria').forEach(ch=>ch.checked=false);actualizarTextoCategoriasReporte();renderizarReporte();});
   document.addEventListener('click',e=>{if(!document.getElementById('filtro-categoria-wrap').contains(e.target))document.getElementById('filtro-categoria-menu').classList.add('hidden');});
   document.getElementById('btn-limpiar-filtros').addEventListener('click',()=>{['filtro-desde','filtro-hasta','filtro-usuario'].forEach(id=>document.getElementById(id).value='');const anioActual=new Date().getFullYear();const disponibles=(reporteData.anios_disponibles||[]).map(Number).sort((a,b)=>b-a);const inicial=disponibles.includes(anioActual)?anioActual:(disponibles[0]||'todos');document.getElementById('filtro-anio').value=String(inicial);document.getElementById('filtro-desde').value=inicial==='todos'?'':`${inicial}-01-01`;document.getElementById('filtro-hasta').value=inicial==='todos'?'':`${inicial}-12-31`;document.getElementById('filtro-tipo').value='todos';categoriasSeleccionadasReporte=[];document.querySelectorAll('.rep-chk-categoria').forEach(ch=>ch.checked=false);actualizarTextoCategoriasReporte();renderizarOpcionesSecciones();renderizarReporte();});
  document.getElementById('btn-generar-pdf').addEventListener('click',exportarPDF);
  document.getElementById('btn-generar-excel').addEventListener('click',exportarExcel);
  window.addEventListener('beforeprint',()=>Object.values(charts).forEach(c=>c?.resize()));
  document.getElementById('reporte-fecha').textContent=`Generado: ${new Date().toLocaleString('es-HN')}`;
  renderizarOpcionesSecciones();renderizarReporte();estado.textContent='Información cargada. Ajusta los filtros y selecciona las secciones que deseas conservar.';
 }catch(error){console.error(error);estado.textContent=error.message||'Ocurrió un error al cargar el reporte.';estado.classList.add('text-red-600');}
});
async function cargarOpciones(token){
 const response=await fetch('http://localhost:4000/api/gastos/categorias',{headers:{Authorization:`Bearer ${token}`}});
 if(!response.ok) throw new Error('No se pudieron cargar las categorías de gasto.');
 const categorias=await response.json();
 const cont=document.getElementById('filtro-categoria-checks');
 cont.innerHTML=categorias.map(cat=>`<label class="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded cursor-pointer"><input type="checkbox" value="${cat.id_categoria_gasto}" class="rep-chk-categoria rounded"><span>${escaparReporte(cat.nombre)}</span></label>`).join('');
 cont.querySelectorAll('.rep-chk-categoria').forEach(ch=>ch.addEventListener('change',()=>{categoriasSeleccionadasReporte=Array.from(cont.querySelectorAll('.rep-chk-categoria:checked')).map(x=>Number(x.value));actualizarTextoCategoriasReporte();renderizarReporte();}));
 document.getElementById('filtro-usuario').innerHTML='<option value="">Todos los usuarios</option>'+(reporteData.usuarios||[]).map(u=>`<option value="${u.id_usuario}">${escaparReporte(u.nombre)} ${escaparReporte(u.apellido)}</option>`).join('');
 actualizarTextoCategoriasReporte();
}
function actualizarTextoCategoriasReporte(){const n=categoriasSeleccionadasReporte.length,elegido=document.querySelector('.rep-chk-categoria:checked');document.getElementById('filtro-categoria-text').textContent=n===0?'Todas las categorías':n===1?elegido?.parentElement.textContent.trim():`${n} categorías seleccionadas`;}
function renderizarOpcionesSecciones(){
 const tipo=document.getElementById('filtro-tipo').value;
 document.getElementById('opciones-secciones').innerHTML=seccionesPorTipo[tipo].map(([id,label],i)=>`<label class="inline-flex items-center gap-2"><input type="checkbox" class="seccion-check rounded" data-section="${id}" checked> ${label}</label>`).join('');
 document.querySelectorAll('.seccion-check').forEach(chk=>chk.addEventListener('change',()=>document.getElementById(chk.dataset.section).classList.toggle('hidden-print',!chk.checked)));
}
function setKpis(items){
 items.forEach((item,i)=>{document.getElementById(`label-kpi-${i+1}`).textContent=item[0];document.getElementById(`rep-kpi-${i+1}`).textContent=item[1];});
}
function renderizarReporte(){
 if(!reporteData)return;
 const tipo=document.getElementById('filtro-tipo').value,desde=document.getElementById('filtro-desde').value,hasta=document.getElementById('filtro-hasta').value;
 const titulosReporte={todos:'Reporte general de gestión',ingresos_egresos:'Reporte de ingresos y egresos',presupuesto_caja:'Reporte de presupuesto',residentes:'Reporte de residentes y morosidad'};
 document.getElementById('reporte-titulo').textContent=titulosReporte[tipo]||'Reporte de gestión';
 const categorias=categoriasSeleccionadasReporte,usuario=document.getElementById('filtro-usuario').value;
 const pagos=(reporteData.pagos_recientes||[]).filter(p=>fechaEnRango(p.fecha_pago,desde,hasta)&&(!usuario||Number(p.id_usuario)===Number(usuario)));
 const gastos=(reporteData.gastos_recientes||[]).filter(g=>fechaEnRango(g.fecha,desde,hasta)&&(!usuario||Number(g.id_usuario)===Number(usuario))&&(!categorias.length||categorias.includes(Number(g.id_categoria_gasto))));
 const morosos=(reporteData.morosos||[]).filter(m=>money(m.deuda_total)>0);
 const residentes=(reporteData.abonados||[]).filter(a=>a.estado==='Activo');
 const ingresos=pagos.reduce((s,p)=>s+money(p.monto_pagado),0),egresos=gastos.reduce((s,g)=>s+money(g.monto),0);
 const deudaTotal=morosos.reduce((s,m)=>s+money(m.deuda_total),0);
 const anioSeleccionado=document.getElementById('filtro-anio').value;
 const aniosPresupuesto=(reporteData.presupuesto_categorias||[]).map(x=>Number(x.anio)).filter(Number.isFinite).sort((a,b)=>b-a);
 const anioReporte=anioSeleccionado!=='todos'&&anioSeleccionado!=='personalizado'?Number(anioSeleccionado):(desde||hasta?Number((desde||hasta).slice(0,4)):(aniosPresupuesto[0]||new Date().getFullYear()));
 const presupuesto=(reporteData.presupuesto_categorias||[]).filter(x=>Number(x.anio)===anioReporte&&(!categorias.length||categorias.includes(Number(x.id_categoria_gasto))));
 const totalPlanificado=presupuesto.reduce((s,x)=>s+money(x.planificado),0);
 const totalEjecutado=presupuesto.reduce((s,x)=>s+money(x.gasto_real),0);
 const saldoPresupuestario=totalPlanificado-totalEjecutado;
 const porcentajeEjecucion=totalPlanificado>0?(totalEjecutado/totalPlanificado)*100:0;
 const totalActivos=tipo==='residentes'?residentes.length:(reporteData.resumen?.abonados_activos||0);
 let pagosVista=tipo==='residentes'?[]:pagos;
 let gastosVista=tipo==='residentes'?[]:gastos;
 let morososVista=['residentes','todos'].includes(tipo)?morosos:[];
 const secciones=seccionesPorTipo[tipo].map(x=>x[0]);
 ['seccion-resumen','seccion-graficos','seccion-presupuesto','seccion-pagos','seccion-gastos','seccion-residentes'].forEach(id=>document.getElementById(id).classList.toggle('hidden-print',!secciones.includes(id)));
 document.getElementById('filtro-categoria-wrap').classList.toggle('hidden',!['todos','ingresos_egresos','presupuesto_caja'].includes(tipo));
 document.getElementById('filtro-usuario-wrap').classList.toggle('hidden',!['todos','ingresos_egresos','presupuesto_caja'].includes(tipo));
 document.getElementById('seccion-presupuesto').classList.toggle('hidden-print',!['todos','presupuesto_caja'].includes(tipo));
 document.getElementById('reporte-periodo').textContent=desde||hasta?`Período de movimientos: ${desde||'inicio'} al ${hasta||'actualidad'}`:'Todos los registros disponibles';
 if(tipo==='pagos')setKpis([['Total recaudado',formatoLempiras(ingresos)],['Cantidad de pagos',pagos.length.toLocaleString('es-HN')],['Promedio por pago',formatoLempiras(pagos.length?ingresos/pagos.length:0)],['Cajeros con actividad',new Set(pagos.map(p=>p.id_usuario)).size]]);
 else if(tipo==='ingresos_egresos')setKpis([['Ingresos recibidos',formatoLempiras(ingresos)],['Egresos registrados',formatoLempiras(egresos)],['Balance del período',formatoLempiras(ingresos-egresos)],['Movimientos incluidos',(pagos.length+gastos.length).toLocaleString('es-HN')]]);
 else if(tipo==='presupuesto_caja'){setKpis([['Presupuesto anual',formatoLempiras(totalPlanificado)],['Gasto ejecutado',formatoLempiras(totalEjecutado)],['Ejecución presupuestaria',`${porcentajeEjecucion.toFixed(1)}%`],['Saldo presupuestario',formatoLempiras(saldoPresupuestario)]]);}
 else if(tipo==='residentes')setKpis([['Residentes activos',totalActivos.toLocaleString('es-HN')],['Residentes con deuda',morosos.length.toLocaleString('es-HN')],['Deuda pendiente total',formatoLempiras(deudaTotal)],['Porcentaje con deuda',`${totalActivos?((morosos.length/totalActivos)*100).toFixed(1):'0.0'}%`]]);
 else if(tipo==='todos')setKpis([['Ingresos del período',formatoLempiras(ingresos)],['Gastos del período',formatoLempiras(egresos)],['Balance operativo',formatoLempiras(ingresos-egresos)],['Residentes activos',Number(reporteData.resumen?.abonados_activos||0).toLocaleString('es-HN')]]);
 datosActuales={tipo,desde,hasta,anioReporte,pagos:pagosVista,pagosFiltrados:pagos,gastos:gastosVista,morosos:morososVista,residentes,ingresos,egresos,deudaTotal};
 document.getElementById('rep-pagos-total').textContent=`${pagosVista.length} pagos · ${formatoLempiras(pagosVista.reduce((s,p)=>s+money(p.monto_pagado),0))}`;
 document.getElementById('rep-pagos').innerHTML=pagosVista.length?pagosVista.map(p=>`<tr><td class="p-3 whitespace-nowrap">${fechaReporte(p.fecha_pago)}</td><td class="p-3">${escaparReporte(p.nombre_abonado)}</td><td class="p-3">${p.mes}/${p.anio}</td><td class="p-3">${escaparReporte(p.numero_recibo||'—')}</td><td class="p-3">${escaparReporte(p.nombre_cajero)}</td><td class="p-3 text-right font-semibold text-emerald-700">${formatoLempiras(p.monto_pagado)}</td></tr>`).join(''):'<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay pagos para los filtros seleccionados.</td></tr>';
 document.getElementById('rep-gastos-total').textContent=`${gastosVista.length} gastos · ${formatoLempiras(gastosVista.reduce((s,g)=>s+money(g.monto),0))}`;
 document.getElementById('rep-gastos').innerHTML=gastosVista.length?gastosVista.map(g=>`<tr><td class="p-3 whitespace-nowrap">${fechaReporte(g.fecha)}</td><td class="p-3">${escaparReporte(g.titular||'—')}</td><td class="p-3">${escaparReporte(g.descripcion||'—')}</td><td class="p-3">${escaparReporte(g.categoria)}</td><td class="p-3">${escaparReporte(g.registrado_por)}</td><td class="p-3 text-right font-semibold text-red-700">${formatoLempiras(g.monto)}</td></tr>`).join(''):'<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay gastos para los filtros seleccionados.</td></tr>';
 const deudaCuenta=new Map((reporteData.morosos||[]).map(m=>[Number(m.id_cuenta),m]));
 const pagosCuenta=new Map();pagos.forEach(p=>pagosCuenta.set(Number(p.id_cuenta),(pagosCuenta.get(Number(p.id_cuenta))||0)+money(p.monto_pagado)));
 document.getElementById('rep-directorio').innerHTML=residentes.length?residentes.map(a=>{const mora=deudaCuenta.get(Number(a.id_cuenta))||{};return `<tr><td class="p-3 font-medium">${escaparReporte(a.nombres)} ${escaparReporte(a.apellidos)}</td><td class="p-3">${escaparReporte(a.numero_cuenta||'—')}</td><td class="p-3">${escaparReporte(a.direccion||'—')}</td><td class="p-3">${escaparReporte(a.telefono||'—')}</td><td class="p-3 text-right">${formatoLempiras(pagosCuenta.get(Number(a.id_cuenta))||0)}</td><td class="p-3 text-right">${Number(mora.periodos_pendientes||0)}</td><td class="p-3 text-right font-semibold ${money(mora.deuda_total)>0?'text-red-700':'text-emerald-700'}">${formatoLempiras(mora.deuda_total||0)}</td></tr>`;}).join(''):'<tr><td colspan="7" class="p-4 text-center text-slate-500">No hay residentes activos registrados.</td></tr>';
 const mesesMap=new Map();pagosVista.forEach(p=>{const k=String(p.fecha_pago).slice(0,7);mesesMap.set(k,(mesesMap.get(k)||0)+money(p.monto_pagado));});
 const gastosMesMap=new Map();gastosVista.forEach(g=>{const k=String(g.fecha).slice(0,7);gastosMesMap.set(k,(gastosMesMap.get(k)||0)+money(g.monto));});
 const meses=[...new Set([...mesesMap.keys(),...gastosMesMap.keys()])].sort();
 let titulo1,titulo2,labels1=[],sets1=[],labels2=[],sets2=[],type1='bar',type2='doughnut';
 const nombreMes=k=>{const [y,m]=k.split('-');return new Date(Number(y),Number(m)-1,1).toLocaleDateString('es-HN',{month:'short',year:'2-digit'});};
 const categoriasGasto=new Map();gastosVista.forEach(g=>categoriasGasto.set(g.categoria,(categoriasGasto.get(g.categoria)||0)+money(g.monto)));
 if(tipo==='residentes'){
  titulo1='Cuentas con mayor saldo pendiente';titulo2='Antigüedad del saldo pendiente más antiguo';
  const top=[...morososVista].sort((a,b)=>money(b.deuda_total)-money(a.deuda_total)).slice(0,12);
  labels1=top.map(m=>m.nombre_abonado||m.numero_cuenta||'Sin nombre');
  sets1=[{label:'Saldo pendiente (L)',data:top.map(m=>money(m.deuda_total)),backgroundColor:'#c65b4b',borderRadius:5}];
  const grupos=new Map([['Mes actual',0],['1 a 2 meses',0],['3 a 5 meses',0],['6 meses o más',0]]);
  const hoy=new Date(),mesActual=hoy.getFullYear()*12+hoy.getMonth()+1;
  morososVista.forEach(m=>{const clave=Number(m.periodo_mas_antiguo||0),anio=Math.floor(clave/100),mes=clave%100,antiguedad=clave?(mesActual-(anio*12+mes)):0;const rango=antiguedad<=0?'Mes actual':antiguedad<=2?'1 a 2 meses':antiguedad<=5?'3 a 5 meses':'6 meses o más';grupos.set(rango,(grupos.get(rango)||0)+1);});
  labels2=[...grupos.keys()];sets2=[{label:'Cuentas según deuda más antigua',data:[...grupos.values()],backgroundColor:['#4b91b8','#5a9f86','#e3a64a','#c65b4b']}];type1='bar';type2='bar';
 }else if(tipo==='ingresos_egresos'){
  titulo1='Comparativo mensual de ingresos y egresos';titulo2='Composición de egresos por categoría';
  labels1=meses.map(nombreMes);
  sets1=[{label:'Ingresos recibidos',data:meses.map(m=>mesesMap.get(m)||0),backgroundColor:'#16856b',borderRadius:5},{label:'Gastos registrados',data:meses.map(m=>gastosMesMap.get(m)||0),backgroundColor:'#c65b4b',borderRadius:5}];
  labels2=[...categoriasGasto.keys()];sets2=[{label:'Gasto (L)',data:[...categoriasGasto.values()],backgroundColor:['#286b9b','#16856b','#e3a64a','#8064a2','#c65b4b','#6b879b']}];type1='bar';type2='doughnut';
 }else if(tipo==='presupuesto_caja'){
  titulo1='Evolución del flujo neto de caja';titulo2='Presupuesto: ejecutado frente a disponible';
  labels1=meses.map(nombreMes);let acumulado=0;
  const netos=meses.map(m=>(mesesMap.get(m)||0)-(gastosMesMap.get(m)||0));
  const acumulados=netos.map(v=>{acumulado+=v;return acumulado;});
  sets1=[{label:'Flujo neto mensual (L)',data:netos,borderColor:'#16856b',backgroundColor:'rgba(22,133,107,.12)',tension:.3,fill:true},{label:'Flujo neto acumulado (L)',data:acumulados,borderColor:'#286b9b',backgroundColor:'transparent',tension:.3}];
  labels2=['Ejecutado','Disponible'];sets2=[{label:'Presupuesto anual (L)',data:[Math.max(0,totalEjecutado),Math.max(0,saldoPresupuestario)],backgroundColor:['#c65b4b','#16856b']}];type1='line';type2='doughnut';
 }else{
  titulo1='Tendencia mensual del balance operativo';titulo2='Gastos por categoría';
  labels1=meses.map(nombreMes);
  sets1=[{label:'Balance mensual (L)',data:meses.map(m=>(mesesMap.get(m)||0)-(gastosMesMap.get(m)||0)),borderColor:'#286b9b',backgroundColor:'rgba(40,107,155,.12)',tension:.3,fill:true}];
  const categorias=[...categoriasGasto.entries()].map(([categoria,total])=>({categoria,total})).filter(x=>money(x.total)>0).sort((a,b)=>money(b.total)-money(a.total)).slice(0,8);
  labels2=categorias.length?categorias.map(x=>x.categoria):['Sin gastos registrados'];
  sets2=[{label:'Gasto acumulado (L)',data:categorias.length?categorias.map(x=>money(x.total)):[0],backgroundColor:'#16856b',borderRadius:5}];
  type1='line';type2='bar';
 }
 document.getElementById('titulo-grafico-1').textContent=titulo1;document.getElementById('titulo-grafico-2').textContent=titulo2;
 const graficoUno=document.getElementById('rep-grafico-1').parentElement;
 graficoUno.style.height=tipo==='residentes'?`${Math.max(340,labels1.length*42)}px`:'260px';
 document.getElementById('rep-grafico-2').parentElement.style.height=type2==='bar'?`${Math.max(260,labels2.length*42)}px`:'260px';
 crearGrafico('uno','rep-grafico-1',type1,labels1,sets1,tipo==='residentes'?{indexAxis:'y',scales:{x:{beginAtZero:true},y:{ticks:{autoSkip:false,font:{size:10}}}}}:{});
 crearGrafico('dos','rep-grafico-2',type2,labels2,sets2,type2==='bar'?{indexAxis:'y',scales:{x:{beginAtZero:true},y:{ticks:{autoSkip:false}}}}:{});
 const anio=anioReporte;
 document.getElementById('rep-presupuesto-anio').textContent=`Año fiscal ${anio}`;
 document.getElementById('rep-presupuesto-tabla').innerHTML=presupuesto.length?presupuesto.map(x=>{
  const plan=money(x.planificado),real=money(x.gasto_real),disponible=plan-real,porcentaje=plan>0?(real/plan)*100:0,excedido=real>plan;
  return `<tr><td class="p-3 font-medium">${escaparReporte(x.categoria)}</td><td class="p-3 text-right">${formatoLempiras(plan)}</td><td class="p-3 text-right">${formatoLempiras(real)}</td><td class="p-3 text-right ${excedido?'text-red-700':'text-emerald-700'}">${formatoLempiras(disponible)}</td><td class="p-3 text-right">${porcentaje.toFixed(1)}%</td><td class="p-3"><span class="text-xs font-semibold ${excedido?'text-red-700':'text-emerald-700'}">${excedido?'Excedido':'Dentro del presupuesto'}</span></td></tr>`;
 }).join('')+`<tr class="bg-slate-50 font-bold"><td class="p-3">Total</td><td class="p-3 text-right">${formatoLempiras(totalPlanificado)}</td><td class="p-3 text-right">${formatoLempiras(totalEjecutado)}</td><td class="p-3 text-right">${formatoLempiras(saldoPresupuestario)}</td><td class="p-3 text-right">${porcentajeEjecucion.toFixed(1)}%</td><td class="p-3">${saldoPresupuestario<0?'Presupuesto excedido':'Resumen anual'}</td></tr>`:'<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay asignaciones presupuestarias para el año y filtros seleccionados.</td></tr>';
 document.getElementById('rep-presupuesto-nota').textContent=presupuesto.length?'La ejecución compara los gastos reales del año contra los montos asignados por categoría.':'No existe una planificación presupuestaria con categorías asignadas para este año fiscal.';
 if(['todos','presupuesto_caja'].includes(tipo)) crearGrafico('presupuesto','rep-presupuesto','bar',presupuesto.map(x=>x.categoria),[{label:'Planificado',data:presupuesto.map(x=>money(x.planificado)),backgroundColor:'#005e9a',borderRadius:5},{label:'Ejecutado',data:presupuesto.map(x=>money(x.gasto_real)),backgroundColor:'#d97757',borderRadius:5}]);
 else if(charts.presupuesto){charts.presupuesto.destroy();charts.presupuesto=null;}
}
function exportarPDF(){
 window.print();
}

function exportarExcel(){
 if(!window.XLSX){alert('No se pudo cargar el módulo de Excel. Recarga la página e inténtalo nuevamente.');return;}
 const d=datosActuales,wb=XLSX.utils.book_new();
 const incluir=id=>!!document.querySelector(`.seccion-check[data-section="${id}"]`)?.checked;
 const titulos={todos:'Reporte general de gestión',ingresos_egresos:'Reporte de ingresos y egresos',presupuesto_caja:'Reporte de presupuesto',residentes:'Reporte de residentes y morosidad'};
 const resumen=[['Sistema Integral de Gestión Puerto Escondido'],[titulos[d.tipo]||'Reporte de gestión'],['Desde',d.desde||'Inicio'],['Hasta',d.hasta||'Actualidad'],[],['Indicador','Valor']];
 if(d.tipo==='pagos')resumen.push(['Total recaudado',Number(d.ingresos||0)],['Cantidad de pagos',d.pagos.length],['Promedio por pago',d.pagos.length?d.ingresos/d.pagos.length:0]);
 else if(d.tipo==='gastos')resumen.push(['Total gastado',Number(d.egresos||0)],['Cantidad de gastos',d.gastos.length],['Promedio por gasto',d.gastos.length?d.egresos/d.gastos.length:0]);
 else if(d.tipo==='residentes')resumen.push(['Residentes con deuda',d.morosos.length],['Deuda pendiente total',Number(d.deudaTotal||0)]);
 else resumen.push(['Ingresos',Number(d.ingresos||0)],['Gastos',Number(d.egresos||0)],['Balance',Number(d.ingresos||0)-Number(d.egresos||0)],['Pagos',d.pagos.length],['Gastos registrados',d.gastos.length],['Residentes con deuda',d.morosos.length],['Deuda pendiente',Number(d.deudaTotal||0)]);
 if(incluir('seccion-resumen'))XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(resumen),'Resumen');
 if(incluir('seccion-pagos')&&d.pagos.length)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(d.pagos.map(p=>({'Fecha':fechaReporte(p.fecha_pago),'Residente':p.nombre_abonado,'Cuenta':p.numero_cuenta,'Período':`${p.mes}/${p.anio}`,'Recibo':p.numero_recibo||'','Registró':p.nombre_cajero,'Monto (L)':Number(p.monto_pagado||0)}))),'Pagos');
 if(incluir('seccion-gastos')&&d.gastos.length)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(d.gastos.map(g=>({'Fecha':fechaReporte(g.fecha),'Concepto':g.titular||'','Descripción':g.descripcion||'','Categoría':g.categoria,'Registró':g.registrado_por,'Monto (L)':Number(g.monto||0)}))),'Gastos');
 if(incluir('seccion-residentes')&&d.residentes.length){
  const deudaCuenta=new Map((reporteData.morosos||[]).map(m=>[Number(m.id_cuenta),m])), pagosCuenta=new Map();
  d.pagosFiltrados.forEach(p=>pagosCuenta.set(Number(p.id_cuenta),(pagosCuenta.get(Number(p.id_cuenta))||0)+Number(p.monto_pagado||0)));
  XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(d.residentes.map(a=>{const mora=deudaCuenta.get(Number(a.id_cuenta))||{};return {'Residente':`${a.nombres} ${a.apellidos}`,'Cuenta':a.numero_cuenta||'','Dirección':a.direccion||'','Teléfono':a.telefono||'','Pagado en período (L)':pagosCuenta.get(Number(a.id_cuenta))||0,'Períodos pendientes':Number(mora.periodos_pendientes||0),'Saldo pendiente (L)':Number(mora.deuda_total||0)};})),'Directorio y morosidad');
 }
 if(incluir('seccion-presupuesto')){
  const anio=Number(d.anioReporte||((d.desde||d.hasta||new Date().toISOString().slice(0,10)).slice(0,4)));
  const presupuesto=(reporteData.presupuesto_categorias||[]).filter(x=>Number(x.anio)===anio&&(!categoriasSeleccionadasReporte.length||categoriasSeleccionadasReporte.includes(Number(x.id_categoria_gasto))));
  if(presupuesto.length)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(presupuesto.map(x=>({'Año':anio,'Categoría':x.categoria,'Planificado (L)':Number(x.planificado||0),'Ejecutado (L)':Number(x.gasto_real||0),'Diferencia (L)':Number(x.planificado||0)-Number(x.gasto_real||0)}))),'Presupuesto');
 }
 if(incluir('seccion-graficos')){
  const mensual=new Map();
  d.pagos.forEach(p=>{const k=String(p.fecha_pago).slice(0,7);const v=mensual.get(k)||{ingresos:0,egresos:0};v.ingresos+=Number(p.monto_pagado||0);mensual.set(k,v);});
  d.gastos.forEach(g=>{const k=String(g.fecha).slice(0,7);const v=mensual.get(k)||{ingresos:0,egresos:0};v.egresos+=Number(g.monto||0);mensual.set(k,v);});
  if(mensual.size)XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet([...mensual.entries()].sort((a,b)=>a[0].localeCompare(b[0])).map(([mes,v])=>({'Mes':mes,'Ingresos (L)':v.ingresos,'Egresos (L)':v.egresos,'Balance (L)':v.ingresos-v.egresos}))),'Datos de gráficos');
 }
 if(!wb.SheetNames.length){alert('Selecciona al menos una sección para exportar.');return;}
 XLSX.writeFile(wb,`SIGPE_Reporte_${d.tipo}_${new Date().toISOString().slice(0,10)}.xlsx`);
}
