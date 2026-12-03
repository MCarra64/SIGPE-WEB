const formatoLempiras = valor => `L ${Number(valor || 0).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2})}`;
const escaparReporte = valor => String(valor ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fechaReporte = valor => valor ? new Date(`${String(valor).slice(0,10)}T12:00:00`).toLocaleDateString('es-HN') : '—';
const seccionesPorTipo = {
 todos:[['seccion-resumen','Indicadores generales'],['seccion-graficos','Gráficos generales'],['seccion-presupuesto','Ejecución presupuestaria'],['seccion-pagos','Detalle de ingresos'],['seccion-gastos','Detalle de egresos'],['seccion-residentes','Directorio y morosidad']],
 ingresos_egresos:[['seccion-resumen','Resumen de ingresos y egresos'],['seccion-graficos','Análisis de movimientos'],['seccion-pagos','Detalle de ingresos'],['seccion-gastos','Detalle de egresos']],
 presupuesto_caja:[['seccion-resumen','Resumen de presupuesto y caja'],['seccion-graficos','Flujo de caja y ejecución'],['seccion-presupuesto','Ejecución presupuestaria'],['seccion-pagos','Ingresos de caja'],['seccion-gastos','Egresos de caja']],
 residentes:[['seccion-resumen','Indicadores de residentes y morosidad'],['seccion-graficos','Análisis de morosidad'],['seccion-residentes','Directorio y estado de cuenta']]
};
let reporteData=null, charts={uno:null,dos:null,presupuesto:null}, datosActuales={};
const money=value=>Number(value||0);
const fechaEnRango=(value,desde,hasta)=>{const f=String(value||'').slice(0,10);return (!desde||f>=desde)&&(!hasta||f<=hasta)};
const crearGrafico=(key,canvas,type,labels,datasets,extra={})=>{
 if(charts[key]) charts[key].destroy();
 charts[key]=new Chart(document.getElementById(canvas),{type,data:{labels,datasets},options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{position:'bottom'}},scales:type==='doughnut'?{}:{y:{beginAtZero:true},x:{ticks:{autoSkip:true,maxRotation:0}}},...extra}});
};
document.addEventListener('DOMContentLoaded',async()=>{
 const estado=document.getElementById('reporte-estado'),token=localStorage.getItem('token');
 if(!token){estado.textContent='Tu sesión no está activa. Inicia sesión para consultar el reporte.';return;}
 try{
  const response=await fetch('http://localhost:4000/api/reportes/completo',{headers:{Authorization:`Bearer ${token}`}});
  const data=await response.json();if(!response.ok)throw new Error(data.error||'No se pudo cargar el reporte');
  reporteData=data;cargarOpciones();
  const anio=new URLSearchParams(location.search).get('anio');
  if(anio&&/^\d{4}$/.test(anio)){document.getElementById('filtro-desde').value=`${anio}-01-01`;document.getElementById('filtro-hasta').value=`${anio}-12-31`;}
  document.getElementById('filtro-tipo').addEventListener('change',()=>{renderizarOpcionesSecciones();renderizarReporte();});
  ['filtro-desde','filtro-hasta','filtro-categoria','filtro-usuario'].forEach(id=>document.getElementById(id).addEventListener('change',renderizarReporte));
  document.getElementById('btn-limpiar-filtros').addEventListener('click',()=>{['filtro-desde','filtro-hasta','filtro-categoria','filtro-usuario'].forEach(id=>document.getElementById(id).value='');document.getElementById('filtro-tipo').value='todos';renderizarOpcionesSecciones();renderizarReporte();});
  document.getElementById('btn-generar-pdf').addEventListener('click',exportarPDF);
  document.getElementById('btn-generar-excel').addEventListener('click',exportarExcel);
  window.addEventListener('beforeprint',()=>Object.values(charts).forEach(c=>c?.resize()));
  document.getElementById('reporte-fecha').textContent=`Generado: ${new Date().toLocaleString('es-HN')}`;
  renderizarOpcionesSecciones();renderizarReporte();estado.textContent='Información cargada. Ajusta los filtros y selecciona las secciones que deseas conservar.';
 }catch(error){console.error(error);estado.textContent=error.message||'Ocurrió un error al cargar el reporte.';estado.classList.add('text-red-600');}
});
function cargarOpciones(){
 const categorias=[...new Map((reporteData.gastos_recientes||[]).map(g=>[g.id_categoria_gasto,{id:g.id_categoria_gasto,nombre:g.categoria}])).values()];
 document.getElementById('filtro-categoria').innerHTML=categorias.map(c=>`<option value="${c.id}">${escaparReporte(c.nombre)}</option>`).join('');
 document.getElementById('filtro-usuario').innerHTML='<option value="">Todos los usuarios</option>'+(reporteData.usuarios||[]).map(u=>`<option value="${u.id_usuario}">${escaparReporte(u.nombre)} ${escaparReporte(u.apellido)}</option>`).join('');
}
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
 const categorias=Array.from(document.getElementById('filtro-categoria').selectedOptions).map(o=>Number(o.value)).filter(Boolean),usuario=document.getElementById('filtro-usuario').value;
 const pagos=(reporteData.pagos_recientes||[]).filter(p=>fechaEnRango(p.fecha_pago,desde,hasta)&&(!usuario||Number(p.id_usuario)===Number(usuario)));
 const gastos=(reporteData.gastos_recientes||[]).filter(g=>fechaEnRango(g.fecha,desde,hasta)&&(!usuario||Number(g.id_usuario)===Number(usuario))&&(!categorias.length||categorias.includes(Number(g.id_categoria_gasto))));
 const morosos=(reporteData.morosos||[]).filter(m=>money(m.deuda_total)>0);
 const residentes=(reporteData.abonados||[]).filter(a=>a.estado==='Activo'&&fechaEnRango(a.fecha_registro,desde,hasta));
 const ingresos=pagos.reduce((s,p)=>s+money(p.monto_pagado),0),egresos=gastos.reduce((s,g)=>s+money(g.monto),0);
 const deudaTotal=morosos.reduce((s,m)=>s+money(m.deuda_total),0);
 const totalActivos=tipo==='residentes'?residentes.length:(reporteData.resumen?.abonados_activos||0);
 let pagosVista=tipo==='residentes'?[]:pagos;
 let gastosVista=tipo==='residentes'?[]:gastos;
 let morososVista=tipo==='residentes'?morosos:[];
 const secciones=seccionesPorTipo[tipo].map(x=>x[0]);
 ['seccion-resumen','seccion-graficos','seccion-presupuesto','seccion-pagos','seccion-gastos','seccion-residentes'].forEach(id=>document.getElementById(id).classList.toggle('hidden-print',!secciones.includes(id)));
 document.getElementById('filtro-categoria-wrap').classList.toggle('hidden',!['todos','ingresos_egresos','presupuesto_caja'].includes(tipo));
 document.getElementById('filtro-usuario-wrap').classList.toggle('hidden',!['todos','ingresos_egresos','presupuesto_caja'].includes(tipo));
 document.getElementById('seccion-presupuesto').classList.toggle('hidden-print',!['todos','presupuesto_caja'].includes(tipo));
 document.getElementById('reporte-periodo').textContent=desde||hasta?`Período de movimientos: ${desde||'inicio'} al ${hasta||'actualidad'}`:'Todos los registros disponibles';
 if(tipo==='pagos')setKpis([['Total recaudado',formatoLempiras(ingresos)],['Cantidad de pagos',pagos.length.toLocaleString('es-HN')],['Promedio por pago',formatoLempiras(pagos.length?ingresos/pagos.length:0)],['Cajeros con actividad',new Set(pagos.map(p=>p.id_usuario)).size]]);
 else if(tipo==='ingresos_egresos')setKpis([['Ingresos recibidos',formatoLempiras(ingresos)],['Egresos registrados',formatoLempiras(egresos)],['Balance del período',formatoLempiras(ingresos-egresos)],['Movimientos incluidos',(pagos.length+gastos.length).toLocaleString('es-HN')]]);
 else if(tipo==='presupuesto_caja'){const saldo=ingresos-egresos;setKpis([['Ingresos de caja',formatoLempiras(ingresos)],['Egresos de caja',formatoLempiras(egresos)],['Flujo neto del período',formatoLempiras(saldo)],['Movimientos de caja',(pagos.length+gastos.length).toLocaleString('es-HN')]]);}
 else if(tipo==='residentes')setKpis([[desde||hasta?'Altas en el rango':'Abonados activos',totalActivos.toLocaleString('es-HN')],['Residentes con deuda',morosos.length.toLocaleString('es-HN')],['Deuda pendiente total',formatoLempiras(deudaTotal)],['Porcentaje con deuda',`${totalActivos?((morosos.length/totalActivos)*100).toFixed(1):'0.0'}%`]]);
 else if(tipo==='todos')setKpis([['Ingresos registrados',formatoLempiras(ingresos)],['Gastos registrados',formatoLempiras(egresos)],['Balance del período',formatoLempiras(ingresos-egresos)],['Movimientos incluidos',(pagos.length+gastos.length).toLocaleString('es-HN')]]);
 datosActuales={tipo,desde,hasta,pagos:pagosVista,pagosFiltrados:pagos,gastos:gastosVista,morosos:morososVista,residentes,ingresos,egresos,deudaTotal};
 document.getElementById('rep-pagos-total').textContent=`${pagosVista.length} pagos · ${formatoLempiras(pagosVista.reduce((s,p)=>s+money(p.monto_pagado),0))}`;
 document.getElementById('rep-pagos').innerHTML=pagosVista.length?pagosVista.map(p=>`<tr><td class="p-3 whitespace-nowrap">${fechaReporte(p.fecha_pago)}</td><td class="p-3">${escaparReporte(p.nombre_abonado)}</td><td class="p-3">${p.mes}/${p.anio}</td><td class="p-3">${escaparReporte(p.numero_recibo||'—')}</td><td class="p-3">${escaparReporte(p.nombre_cajero)}</td><td class="p-3 text-right font-semibold text-emerald-700">${formatoLempiras(p.monto_pagado)}</td></tr>`).join(''):'<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay pagos para los filtros seleccionados.</td></tr>';
 document.getElementById('rep-gastos-total').textContent=`${gastosVista.length} gastos · ${formatoLempiras(gastosVista.reduce((s,g)=>s+money(g.monto),0))}`;
 document.getElementById('rep-gastos').innerHTML=gastosVista.length?gastosVista.map(g=>`<tr><td class="p-3 whitespace-nowrap">${fechaReporte(g.fecha)}</td><td class="p-3">${escaparReporte(g.titular||'—')}</td><td class="p-3">${escaparReporte(g.descripcion||'—')}</td><td class="p-3">${escaparReporte(g.categoria)}</td><td class="p-3">${escaparReporte(g.registrado_por)}</td><td class="p-3 text-right font-semibold text-red-700">${formatoLempiras(g.monto)}</td></tr>`).join(''):'<tr><td colspan="6" class="p-4 text-center text-slate-500">No hay gastos para los filtros seleccionados.</td></tr>';
 const deudaCuenta=new Map((reporteData.morosos||[]).map(m=>[Number(m.id_cuenta),m]));
 const pagosCuenta=new Map();pagos.forEach(p=>pagosCuenta.set(Number(p.id_cuenta),(pagosCuenta.get(Number(p.id_cuenta))||0)+money(p.monto_pagado)));
 document.getElementById('rep-directorio').innerHTML=residentes.length?residentes.map(a=>{const mora=deudaCuenta.get(Number(a.id_cuenta))||{};return `<tr><td class="p-3 font-medium">${escaparReporte(a.nombres)} ${escaparReporte(a.apellidos)}</td><td class="p-3">${escaparReporte(a.numero_cuenta||'—')}</td><td class="p-3">${escaparReporte(a.direccion||'—')}</td><td class="p-3">${escaparReporte(a.telefono||'—')}</td><td class="p-3 text-right">${formatoLempiras(pagosCuenta.get(Number(a.id_cuenta))||0)}</td><td class="p-3 text-right">${Number(mora.periodos_pendientes||0)}</td><td class="p-3 text-right font-semibold ${money(mora.deuda_total)>0?'text-red-700':'text-emerald-700'}">${formatoLempiras(mora.deuda_total||0)}</td></tr>`;}).join(''):'<tr><td colspan="7" class="p-4 text-center text-slate-500">No hay residentes activos para el rango seleccionado.</td></tr>';
 const mesesMap=new Map();pagosVista.forEach(p=>{const k=String(p.fecha_pago).slice(0,7);mesesMap.set(k,(mesesMap.get(k)||0)+money(p.monto_pagado));});
 const gastosMesMap=new Map();gastosVista.forEach(g=>{const k=String(g.fecha).slice(0,7);gastosMesMap.set(k,(gastosMesMap.get(k)||0)+money(g.monto));});
 const meses=[...new Set([...mesesMap.keys(),...gastosMesMap.keys()])].sort();
 let titulo1,titulo2,labels1,sets1,labels2,sets2,type2='doughnut';
 if(tipo==='residentes'){
  titulo1=tipo==='presupuesto_caja'?'Flujo neto de caja por mes':'Ingresos y egresos por mes';titulo2='Distribución de movimientos';labels1=meses;
  sets1=[{label:'Ingresos',data:meses.map(m=>mesesMap.get(m)||0),backgroundColor:'#0f9b8e',borderRadius:5},{label:'Egresos',data:meses.map(m=>gastosMesMap.get(m)||0),backgroundColor:'#d97757',borderRadius:5}];
  const distribucion=[['Ingresos',ingresos],['Egresos',egresos]];labels2=distribucion.map(x=>x[0]);sets2=[{label:'Monto (L)',data:distribucion.map(x=>x[1]),backgroundColor:['#0f9b8e','#d97757']}];type2='bar';
 }else if(tipo==='ingresos_egresos'||tipo==='presupuesto_caja'){
  titulo1='Gastos por mes';titulo2='Distribución de gastos por categoría';labels1=meses;
  sets1=[{label:'Gastos',data:meses.map(m=>gastosMesMap.get(m)||0),backgroundColor:'#d97757',borderRadius:5}];
  const cats=new Map();gastosVista.forEach(g=>cats.set(g.categoria,(cats.get(g.categoria)||0)+money(g.monto)));
  labels2=[...cats.keys()];sets2=[{label:'Monto gastado',data:[...cats.values()],backgroundColor:['#005e9a','#0f9b8e','#e39b37','#7b61a8','#d45d79','#6b879b']}];
 }else if(tipo==='residentes'){
  titulo1='Mayores saldos pendientes';titulo2='Residentes por períodos pendientes';
  const top=[...morososVista].sort((a,b)=>money(b.deuda_total)-money(a.deuda_total)).slice(0,10);labels1=top.map(m=>m.nombre_abonado);
  sets1=[{label:'Deuda pendiente',data:top.map(m=>money(m.deuda_total)),backgroundColor:'#d97757',borderRadius:5}];
  const grupos=new Map();morososVista.forEach(m=>{const n=Number(m.periodos_pendientes||0);const rango=n>=6?'6 o más':String(n);grupos.set(rango,(grupos.get(rango)||0)+1);});
  labels2=[...grupos.keys()];sets2=[{label:'Residentes',data:[...grupos.values()],backgroundColor:['#005e9a','#0f9b8e','#e39b37','#7b61a8','#d45d79']}];
 }else{
  titulo1='Ingresos y egresos por mes';titulo2='Gastos por categoría';labels1=meses;
  sets1=[{label:'Ingresos',data:meses.map(m=>mesesMap.get(m)||0),backgroundColor:'#005e9a',borderRadius:5},{label:'Egresos',data:meses.map(m=>gastosMesMap.get(m)||0),backgroundColor:'#d97757',borderRadius:5}];
  const cats=new Map();gastosVista.forEach(g=>cats.set(g.categoria,(cats.get(g.categoria)||0)+money(g.monto)));
  labels2=[...cats.keys()];sets2=[{label:'Monto gastado',data:[...cats.values()],backgroundColor:['#005e9a','#0f9b8e','#e39b37','#7b61a8','#d45d79']}];
 }
 document.getElementById('titulo-grafico-1').textContent=titulo1;document.getElementById('titulo-grafico-2').textContent=titulo2;
 const graficoUno=document.getElementById('rep-grafico-1').parentElement;
 graficoUno.style.height=tipo==='residentes'?`${Math.max(300,labels1.length*38)}px`:'260px';
 crearGrafico('uno','rep-grafico-1','bar',labels1,sets1,tipo==='residentes'?{indexAxis:'y',scales:{x:{beginAtZero:true},y:{ticks:{autoSkip:false,font:{size:10}}}}}:{});
 crearGrafico('dos','rep-grafico-2',type2,labels2,sets2,type2==='bar'&&tipo==='residentes'?{indexAxis:'y',scales:{x:{beginAtZero:true},y:{ticks:{autoSkip:false}}}}:{});
 const anio=Number((desde||hasta||new Date().toISOString().slice(0,10)).slice(0,4));
 const presupuesto=(reporteData.presupuesto_categorias||[]).filter(x=>Number(x.anio)===anio);
 document.getElementById('rep-presupuesto-anio').textContent=`Año fiscal ${anio}`;
 document.getElementById('rep-presupuesto-nota').textContent=presupuesto.length?'La ejecución compara los gastos reales del año contra los montos asignados por categoría.':'No existe una planificación presupuestaria con categorías asignadas para este año fiscal.';
 if(['todos','presupuesto_caja'].includes(tipo)) crearGrafico('presupuesto','rep-presupuesto','bar',presupuesto.map(x=>x.categoria),[{label:'Planificado',data:presupuesto.map(x=>money(x.planificado)),backgroundColor:'#005e9a',borderRadius:5},{label:'Ejecutado',data:presupuesto.map(x=>money(x.gasto_real)),backgroundColor:'#d97757',borderRadius:5}]);
 else if(charts.presupuesto){charts.presupuesto.destroy();charts.presupuesto=null;}
}
async function exportarPDF(){
 if(!window.jspdf?.jsPDF){alert('No se pudo cargar el generador de PDF. Recarga la página.');return;}
 const d=datosActuales,doc=new window.jspdf.jsPDF({orientation:'landscape',unit:'mm',format:'a4'});
 const incluir=id=>!!document.querySelector(`.seccion-check[data-section="${id}"]`)?.checked;
 const margin=12,pageW=doc.internal.pageSize.getWidth();
 const tituloTipo={todos:'Reporte general de gestión',ingresos_egresos:'Reporte de ingresos y egresos',presupuesto_caja:'Reporte de presupuesto y caja',residentes:'Reporte de residentes y morosidad'};
 doc.setFont('helvetica','bold');doc.setFontSize(18);doc.text('SIGPE',margin,16);
 doc.setFont('helvetica','normal');doc.setFontSize(11);doc.text('Sistema Integral de Gestión Puerto Escondido',margin,22);
 doc.setFont('helvetica','bold');doc.setFontSize(14);doc.text(tituloTipo[d.tipo]||'Reporte de gestión',margin,31);
 doc.setFont('helvetica','normal');doc.setFontSize(9);doc.text(`Período: ${d.desde||'Inicio'} al ${d.hasta||'Actualidad'} · Generado: ${new Date().toLocaleString('es-HN')}`,margin,37);
 let y=44;
 const addTitle=t=>{if(y>180){doc.addPage();y=16;}doc.setFont('helvetica','bold');doc.setFontSize(12);doc.text(t,margin,y);y+=5;};
 const addChart=(canvasId,title)=>{const canvas=document.getElementById(canvasId);if(!canvas||!canvas.width)return;const img=canvas.toDataURL('image/png',1);const maxW=(pageW-2*margin)/2-4;const h=maxW*(canvas.height/canvas.width);if(y+h+12>190){doc.addPage();y=16;}addTitle(title);doc.addImage(img,'PNG',margin,y,maxW,Math.min(h,100));y+=Math.min(h,100)+8;};
 if(incluir('seccion-resumen')){
  addTitle('Indicadores principales');
  const rows=[['Indicador','Valor']];
  if(d.tipo==='residentes')rows.push(['Residentes activos',String(d.residentes.length)],['Residentes con deuda',String(d.morosos.length)],['Deuda pendiente',formatoLempiras(d.deudaTotal)]);
  else rows.push(['Ingresos',formatoLempiras(d.ingresos)],['Egresos',formatoLempiras(d.egresos)],['Balance',formatoLempiras(d.ingresos-d.egresos)],['Movimientos',String(d.pagos.length+d.gastos.length)]);
  doc.autoTable({startY:y,head:[rows[0]],body:rows.slice(1),theme:'grid',styles:{fontSize:9,cellPadding:2},margin:{left:margin,right:margin}});y=doc.lastAutoTable.finalY+8;
 }
 if(incluir('seccion-graficos')){addChart('rep-grafico-1',document.getElementById('titulo-grafico-1').textContent);addChart('rep-grafico-2',document.getElementById('titulo-grafico-2').textContent);}
 if(incluir('seccion-presupuesto')){
  addTitle('Ejecución presupuestaria');
  const anio=Number((d.desde||d.hasta||new Date().toISOString().slice(0,10)).slice(0,4));
  const rows=(reporteData.presupuesto_categorias||[]).filter(x=>Number(x.anio)===anio).map(x=>[x.categoria,formatoLempiras(x.planificado),formatoLempiras(x.gasto_real),formatoLempiras(Number(x.planificado||0)-Number(x.gasto_real||0))]);
  doc.autoTable({startY:y,head:[['Categoría','Planificado','Ejecutado','Disponible']],body:rows.length?rows:[['Sin asignaciones','—','—','—']],theme:'striped',styles:{fontSize:8,cellPadding:2},margin:{left:margin,right:margin}});y=doc.lastAutoTable.finalY+8;
 }
 if(incluir('seccion-pagos')){
  addTitle('Detalle de ingresos');
  doc.autoTable({startY:y,head:[['Fecha','Residente','Período','Recibo','Registró','Monto (L)']],body:d.pagos.map(p=>[fechaReporte(p.fecha_pago),p.nombre_abonado||'',`${p.mes||''}/${p.anio||''}`,p.numero_recibo||'',p.nombre_cajero||'',money(p.monto_pagado).toFixed(2)]),theme:'striped',styles:{fontSize:7,cellPadding:1.8,overflow:'linebreak'},margin:{left:margin,right:margin},didDrawPage:()=>{}});y=doc.lastAutoTable.finalY+8;
 }
 if(incluir('seccion-gastos')){
  addTitle('Detalle de egresos');
  doc.autoTable({startY:y,head:[['Fecha','Concepto','Descripción','Categoría','Registró','Monto (L)']],body:d.gastos.map(g=>[fechaReporte(g.fecha),g.titular||'',g.descripcion||'',g.categoria||'',g.registrado_por||'',money(g.monto).toFixed(2)]),theme:'striped',styles:{fontSize:7,cellPadding:1.8,overflow:'linebreak'},margin:{left:margin,right:margin}});y=doc.lastAutoTable.finalY+8;
 }
 if(incluir('seccion-residentes')){
  addTitle('Directorio y estado de cuenta');
  const deudaCuenta=new Map((reporteData.morosos||[]).map(m=>[Number(m.id_cuenta),m])),pagosCuenta=new Map();
  d.pagosFiltrados.forEach(p=>pagosCuenta.set(Number(p.id_cuenta),(pagosCuenta.get(Number(p.id_cuenta))||0)+money(p.monto_pagado)));
  const body=d.residentes.map(a=>{const m=deudaCuenta.get(Number(a.id_cuenta))||{};return [`${a.nombres||''} ${a.apellidos||''}`,a.numero_cuenta||'',a.direccion||'',a.telefono||'',formatoLempiras(pagosCuenta.get(Number(a.id_cuenta))||0),String(m.periodos_pendientes||0),formatoLempiras(m.deuda_total||0)];});
  doc.autoTable({startY:y,head:[['Residente','Cuenta','Dirección','Teléfono','Pagado en período','Períodos pendientes','Saldo pendiente']],body,theme:'striped',styles:{fontSize:7,cellPadding:1.6,overflow:'linebreak'},margin:{left:margin,right:margin}});
 }
 const pages=doc.getNumberOfPages();for(let i=1;i<=pages;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(120);doc.text(`SIGPE · Página ${i} de ${pages}`,pageW-margin,doc.internal.pageSize.getHeight()-6,{align:'right'});}
 doc.save(`SIGPE_${d.tipo}_${new Date().toISOString().slice(0,10)}.pdf`);
}
function exportarExcel(){
 if(!window.XLSX){alert('No se pudo cargar el módulo de Excel. Recarga la página e inténtalo nuevamente.');return;}
 const d=datosActuales,wb=XLSX.utils.book_new();
 const incluir=id=>!!document.querySelector(`.seccion-check[data-section="${id}"]`)?.checked;
 const resumen=[['Sistema Integral de Gestión Puerto Escondido'],['Reporte de gestión',d.tipo],['Desde',d.desde||'Inicio'],['Hasta',d.hasta||'Actualidad'],[],['Indicador','Valor']];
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
  const anio=Number((d.desde||d.hasta||new Date().toISOString().slice(0,10)).slice(0,4));
  const presupuesto=(reporteData.presupuesto_categorias||[]).filter(x=>Number(x.anio)===anio);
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
