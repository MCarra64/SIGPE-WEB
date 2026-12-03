const API_ADMIN='http://localhost:4000/api';
const tokenAdmin=localStorage.getItem('token');
const usuarioAdmin=JSON.parse(localStorage.getItem('usuario')||'null');
let usuariosAdmin=[];
let categoriasAdmin=[];
const iconosCategoriasAdmin=['water_drop','plumbing','construction','build','electrical_services','lightbulb','cleaning_services','security','health_and_safety','local_shipping','engineering','handyman','grass','park','payments','receipt_long','account_balance','inventory_2','home_repair_service','router','wifi','bolt','admin_panel_settings','delete','recycling','local_fire_department','format_paint','hardware','shopping_cart','category','more_horiz'];
const rolesAdmin={1:'Administrador',2:'Tesorero',3:'Secretario',4:'Auditor'};
const gruposPermisosAdmin=[
 {titulo:'Abonados y cuentas',items:[['abonados.consultar','Consultar abonados'],['abonados.crear','Registrar abonados'],['abonados.editar','Editar abonados'],['abonados.eliminar','Desactivar abonados'],['abonados.reactivar','Reactivar abonados'],['cuentas.consultar','Consultar cuentas'],['cuentas.crear','Crear cuentas de servicio'],['cuentas.editar','Editar cuentas de servicio'],['cuentas.desactivar','Desactivar cuentas de servicio']]},
 {titulo:'Pagos',items:[['pagos.consultar','Consultar pagos'],['pagos.registrar','Registrar pagos'],['pagos.editar_propios','Editar sus propios pagos'],['pagos.eliminar_propios','Eliminar sus propios pagos'],['pagos.editar_todos','Editar pagos de cualquier usuario'],['pagos.eliminar_todos','Eliminar pagos de cualquier usuario']]},
 {titulo:'Gastos',items:[['gastos.consultar','Consultar gastos'],['gastos.registrar','Registrar gastos'],['gastos.editar_propios','Editar sus propios gastos'],['gastos.eliminar_propios','Eliminar sus propios gastos'],['gastos.editar_todos','Editar gastos de cualquier usuario'],['gastos.eliminar_todos','Eliminar gastos de cualquier usuario']]},
 {titulo:'Presupuesto y reportes',items:[['presupuesto.consultar','Consultar presupuesto'],['presupuesto.modificar','Modificar presupuesto'],['presupuesto.eliminar','Eliminar planificación anual'],['reportes.consultar','Consultar reportes'],['reportes.exportar','Exportar reportes']]}
];
const permisosBaseAdmin={1:["abonados.consultar","abonados.crear","abonados.editar","abonados.eliminar","abonados.reactivar","cuentas.consultar","cuentas.crear","cuentas.editar","cuentas.desactivar","pagos.consultar","pagos.registrar","pagos.editar_propios","pagos.eliminar_propios","pagos.editar_todos","pagos.eliminar_todos","gastos.consultar","gastos.registrar","gastos.editar_propios","gastos.eliminar_propios","gastos.editar_todos","gastos.eliminar_todos","presupuesto.consultar","presupuesto.modificar","presupuesto.eliminar","reportes.consultar","reportes.exportar"],2:["abonados.consultar","cuentas.consultar","pagos.consultar","pagos.registrar","pagos.editar_propios","pagos.eliminar_propios","gastos.consultar","gastos.registrar","gastos.editar_propios","gastos.eliminar_propios","presupuesto.consultar","reportes.consultar","reportes.exportar"],3:["abonados.consultar","abonados.crear","abonados.editar","abonados.eliminar","cuentas.consultar","cuentas.crear","cuentas.editar","pagos.consultar","gastos.consultar","reportes.consultar","reportes.exportar","presupuesto.consultar"],4:["abonados.consultar","cuentas.consultar","pagos.consultar","gastos.consultar","presupuesto.consultar","reportes.consultar","reportes.exportar"]};
const extrasUsuarioAdmin=u=>{try{const v=Array.isArray(u)?u:JSON.parse(u||'[]');return Array.isArray(v)?v:[];}catch{return[];}};
function renderPermisosExtraAdmin(){const host=el('permisos-extra-container');if(!host)return;host.innerHTML=gruposPermisosAdmin.map(g=>'<div class="sm:col-span-2"><h4 class="text-xs font-bold uppercase tracking-wide text-slate-500 mb-2">'+g.titulo+'</h4><div class="grid grid-cols-1 sm:grid-cols-2 gap-2">'+g.items.map(item=>'<label class="flex items-start gap-2 text-sm text-slate-700"><input type="checkbox" class="permiso-extra-check mt-0.5 rounded border-slate-300" value="'+item[0]+'"><span>'+item[1]+'</span></label>').join('')+'</div></div>').join('');actualizarPermisosBaseAdmin();}
function actualizarPermisosBaseAdmin(){const base=new Set(permisosBaseAdmin[Number(el('usuario-rol')?.value)]||[]);document.querySelectorAll('.permiso-extra-check').forEach(chk=>{const label=chk.closest('label');const propio=base.has(chk.value);if(!propio&&chk.disabled)chk.checked=false;chk.checked=propio||chk.checked;chk.disabled=propio;chk.title=propio?'Incluido en el rol base':'';label.classList.toggle('opacity-60',propio);let nota=label.querySelector('.permiso-base-nota');if(propio&&!nota){nota=document.createElement('small');nota.className='permiso-base-nota block text-[10px] text-slate-500';nota.textContent='Incluido en el rol';label.querySelector('span').appendChild(nota);}else if(!propio&&nota)nota.remove();});}
function seleccionarPermisosExtraAdmin(permisos=[]){const set=new Set(permisos);document.querySelectorAll('.permiso-extra-check').forEach(chk=>chk.checked=set.has(chk.value));actualizarPermisosBaseAdmin();}
function obtenerPermisosExtraAdmin(){const base=new Set(permisosBaseAdmin[Number(el('usuario-rol')?.value)]||[]);return [...document.querySelectorAll('.permiso-extra-check:checked')].map(chk=>chk.value).filter(p=>!base.has(p));}
const el=id=>document.getElementById(id);
const escAdmin=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function avisoAdmin(message,type='success'){
 const box=el('admin-alert');box.textContent=message;box.className='rounded-lg border px-4 py-3 text-sm '+(type==='error'?'border-red-200 bg-red-50 text-red-800':'border-emerald-200 bg-emerald-50 text-emerald-800');box.classList.remove('hidden');
 window.scrollTo({top:0,behavior:'smooth'});
}
async function apiAdmin(path,options={}){
 const response=await fetch(API_ADMIN+path,{...options,headers:{Authorization:`Bearer ${tokenAdmin}`,'Content-Type':'application/json',...(options.headers||{})}});
 const data=await response.json().catch(()=>({}));
 if(!response.ok)throw new Error(data.error||'No se pudo completar la operación.');
 return data;
}
function modalAdmin(id,open){el(id).classList.toggle('hidden',!open);el(id).classList.toggle('flex',open);}
async function cargarUsuariosAdmin(){
 usuariosAdmin=await apiAdmin('/usuarios');
 el('total-usuarios').textContent=usuariosAdmin.length;
 el('usuarios-activos').textContent=usuariosAdmin.filter(u=>u.estado==='Activo').length;
 el('tabla-usuarios').innerHTML=usuariosAdmin.length?usuariosAdmin.map(u=>`<tr>
  <td class="p-3 font-semibold"><button type="button" data-user-profile="${u.id_usuario}" class="text-left text-blue-700 hover:underline" title="Ver perfil de usuario">${escAdmin(u.nombre)} ${escAdmin(u.apellido)}</button></td><td class="p-3 text-slate-600">@${escAdmin(u.username)}</td>
  <td class="p-3">${escAdmin(u.nombre_rol||rolesAdmin[u.id_rol])}${extrasUsuarioAdmin(u.permisos_extra).length?` <span class="ml-1 text-xs text-blue-700">+${extrasUsuarioAdmin(u.permisos_extra).length} extra</span>`:''}</td>
  <td class="p-3"><span class="rounded-full px-2.5 py-1 text-xs font-semibold ${u.estado==='Activo'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}">${escAdmin(u.estado)}</span></td>
  <td class="p-3"><div class="flex justify-end gap-2 flex-wrap">
   <button data-action="edit" data-id="${u.id_usuario}" class="text-blue-700 hover:underline text-xs font-semibold">Editar</button>
   <button data-action="password" data-id="${u.id_usuario}" class="text-slate-700 hover:underline text-xs font-semibold">Contraseña</button>
   <button data-action="state" data-id="${u.id_usuario}" class="text-xs font-semibold ${u.estado==='Activo'?'text-red-700':'text-emerald-700'}" ${Number(u.id_usuario)===Number(usuarioAdmin.id_usuario)?'disabled title="No puedes desactivar tu propia cuenta"':''}>${u.estado==='Activo'?'Desactivar':'Reactivar'}</button>
  </div></td></tr>`).join(''):'<tr><td colspan="5" class="p-5 text-center text-slate-500">No hay usuarios registrados.</td></tr>';
}

const etiquetasPerfilAdmin={'abonados.consultar':'Consultar abonados','abonados.crear':'Registrar abonados','abonados.editar':'Editar abonados','abonados.eliminar':'Desactivar abonados','abonados.reactivar':'Reactivar abonados','cuentas.consultar':'Consultar cuentas','cuentas.crear':'Crear cuentas','cuentas.editar':'Editar cuentas','cuentas.desactivar':'Desactivar cuentas','pagos.consultar':'Consultar pagos','pagos.registrar':'Registrar pagos','pagos.editar_propios':'Editar pagos propios','pagos.eliminar_propios':'Eliminar pagos propios','pagos.editar_todos':'Editar todos los pagos','pagos.eliminar_todos':'Eliminar todos los pagos','gastos.consultar':'Consultar gastos','gastos.registrar':'Registrar gastos','gastos.editar_propios':'Editar gastos propios','gastos.eliminar_propios':'Eliminar gastos propios','gastos.editar_todos':'Editar todos los gastos','gastos.eliminar_todos':'Eliminar todos los gastos','presupuesto.consultar':'Consultar presupuesto','presupuesto.modificar':'Modificar presupuesto','presupuesto.eliminar':'Eliminar presupuesto','reportes.consultar':'Consultar reportes','reportes.exportar':'Exportar reportes'};
function fechaPerfilAdmin(v){const t=String(v??'');const m=t.match(/^(\d{4}-\d{2}-\d{2})/);if(m)return m[1];const d=new Date(v);return Number.isNaN(d.getTime())?'':d.toISOString().slice(0,10);}

function tabPerfilAdmin(t){const g=t==='gastos';el('perfil-admin-lista-gastos').classList.toggle('hidden',!g);el('perfil-admin-lista-pagos').classList.toggle('hidden',g);el('perfil-admin-tab-gastos').className='px-4 py-2 text-sm '+(g?'text-blue-700 border-b-2 border-blue-700':'text-slate-500');el('perfil-admin-tab-pagos').className='px-4 py-2 text-sm '+(!g?'text-blue-700 border-b-2 border-blue-700':'text-slate-500');}
async function abrirPerfilAdmin(id){
 const u=usuariosAdmin.find(x=>Number(x.id_usuario)===Number(id));if(!u)return;
 el('perfil-admin-nombre').textContent=u.nombre+' '+u.apellido;el('perfil-admin-iniciales').textContent=(u.nombre?.[0]||'')+(u.apellido?.[0]||'');el('perfil-admin-username').textContent='@'+u.username;el('perfil-admin-rol').textContent=u.nombre_rol||rolesAdmin[u.id_rol]||'Rol no definido';el('perfil-admin-estado').textContent=u.estado||'';el('perfil-admin-estado').className='rounded-full px-3 py-1 text-xs '+(u.estado==='Activo'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-600');
 const ex=extrasUsuarioAdmin(u.permisos_extra);el('perfil-admin-permisos-section').classList.toggle('hidden',!ex.length);el('perfil-admin-permisos').innerHTML=ex.map(p=>'<span class="rounded-full bg-blue-50 text-blue-700 px-3 py-1 text-xs">'+escAdmin(etiquetasPerfilAdmin[p]||p)+'</span>').join('');el('perfil-admin-permisos-base').textContent='Permisos base: '+(permisosBaseAdmin[Number(u.id_rol)]||[]).length;
 el('perfil-admin-tbody-gastos').innerHTML='<tr><td colspan="3" class="p-3">Cargando...</td></tr>';el('perfil-admin-tbody-pagos').innerHTML='<tr><td colspan="3" class="p-3">Cargando...</td></tr>';tabPerfilAdmin('gastos');modalAdmin('perfil-admin-modal',true);
 try{
  const d=await apiAdmin('/usuarios/'+id+'/historial');if(!d.usuario)throw Error('No se pudo cargar el perfil.');
  const gs=Array.isArray(d.gastos)?d.gastos:[],ps=Array.isArray(d.pagos)?d.pagos:[],yr=new Date().getFullYear();
  const years=[...new Set([...gs.map(x=>Number(fechaPerfilAdmin(x.fecha).slice(0,4))),...ps.map(x=>Number(fechaPerfilAdmin(x.fecha_pago).slice(0,4)))].filter(Number.isInteger))].sort((a,b)=>b-a);
  el('perfil-admin-anio').innerHTML=[yr,...years.filter(x=>x!==yr)].map(x=>'<option value="'+x+'">'+x+'</option>').join('')+'<option value="personalizado">Personalizado</option>';
  const rango=y=>{el('perfil-admin-desde').value=y+'-01-01';el('perfil-admin-hasta').value=y+'-12-31';};rango(yr);
  const render=()=>{const desde=el('perfil-admin-desde').value,hasta=el('perfil-admin-hasta').value,dentro=v=>{const f=fechaPerfilAdmin(v);return !!f&&(!desde||f>=desde)&&(!hasta||f<=hasta);},g=gs.filter(x=>dentro(x.fecha)),p=ps.filter(x=>dentro(x.fecha_pago));
   el('perfil-admin-total-gastos').textContent='L '+g.reduce((s,x)=>s+Number(x.monto||0),0).toFixed(2);el('perfil-admin-total-pagos').textContent='L '+p.reduce((s,x)=>s+Number(x.monto_pagado||0),0).toFixed(2);
   el('perfil-admin-tbody-gastos').innerHTML=g.length?g.map(x=>'<tr><td class="p-2">'+escAdmin(fechaPerfilAdmin(x.fecha))+'</td><td class="p-2">'+escAdmin(x.titular||x.descripcion||'—')+'</td><td class="p-2 text-right">L '+Number(x.monto||0).toFixed(2)+'</td></tr>').join(''):'<tr><td colspan="3" class="p-3 text-center">No hay gastos en este período.</td></tr>';
   el('perfil-admin-tbody-pagos').innerHTML=p.length?p.map(x=>'<tr><td class="p-2">'+escAdmin(fechaPerfilAdmin(x.fecha_pago))+'</td><td class="p-2">'+escAdmin(x.numero_recibo||'—')+'</td><td class="p-2 text-right">L '+Number(x.monto_pagado||0).toFixed(2)+'</td></tr>').join(''):'<tr><td colspan="3" class="p-3 text-center">No hay pagos en este período.</td></tr>';};
  el('perfil-admin-anio').onchange=()=>{if(el('perfil-admin-anio').value!=='personalizado')rango(el('perfil-admin-anio').value);render();};
  el('perfil-admin-desde').onchange=()=>{el('perfil-admin-anio').value='personalizado';render();};el('perfil-admin-hasta').onchange=()=>{el('perfil-admin-anio').value='personalizado';render();};render();
 }catch(e){const m=escAdmin(e.message);el('perfil-admin-tbody-gastos').innerHTML='<tr><td colspan="3" class="p-3 text-red-600">'+m+'</td></tr>';el('perfil-admin-tbody-pagos').innerHTML='<tr><td colspan="3" class="p-3 text-red-600">'+m+'</td></tr>';}
}


function alertaCategoriaAdmin(msg,error=false){const box=el('categorias-alerta');box.textContent=msg;box.className='mb-3 rounded-lg border px-3 py-2 text-sm '+(error?'border-red-200 bg-red-50 text-red-800':'border-emerald-200 bg-emerald-50 text-emerald-800');box.classList.remove('hidden');}
function renderSelectorIconosCategoria(icono='category'){el('categoria-icono').value=icono;el('selector-iconos-categoria').innerHTML=iconosCategoriasAdmin.map(nombre=>'<button type="button" data-icono="'+nombre+'" title="'+nombre+'" class="h-10 rounded-lg border flex items-center justify-center '+(nombre===icono?'border-blue-600 bg-blue-50 text-blue-700':'border-slate-200 text-slate-600 hover:bg-slate-50')+'"><span class="material-symbols-outlined">'+nombre+'</span></button>').join('');}
async function cargarCategoriasAdmin(){categoriasAdmin=await apiAdmin('/gastos/categorias');el('lista-categorias-admin').innerHTML=categoriasAdmin.length?categoriasAdmin.map(cat=>'<article class="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3"><div class="flex items-center gap-3 min-w-0"><span class="material-symbols-outlined text-2xl text-blue-700">'+escAdmin(cat.icono||'category')+'</span><span class="font-medium text-sm truncate">'+escAdmin(cat.nombre)+'</span></div><div class="flex gap-3 shrink-0"><button data-categoria-accion="editar" data-id="'+cat.id_categoria_gasto+'" class="text-xs font-semibold text-blue-700">Editar</button><button data-categoria-accion="eliminar" data-id="'+cat.id_categoria_gasto+'" class="text-xs font-semibold text-red-700">Eliminar</button></div></article>').join(''):'<p class="text-sm text-slate-500">No hay categorías registradas.</p>';}
function abrirCategoriaAdmin(cat=null){el('form-categoria').reset();el('categoria-id').value=cat?.id_categoria_gasto||'';el('categoria-nombre').value=cat?.nombre||'';el('categoria-modal-titulo').textContent=cat?'Editar categoría':'Nueva categoría';renderSelectorIconosCategoria(cat?.icono||'category');modalAdmin('categoria-modal',true);}
async function cargarConfiguracionAdmin(){
 const config=await apiAdmin('/configuracion');
 el('cuota-mensual').value=Number(config.cuota_mensual||500).toFixed(2);
 el('cuota-actual').textContent='L '+Number(config.cuota_mensual||500).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function abrirNuevoUsuario(){
 el('form-usuario').reset();el('usuario-id').value='';el('usuario-modal-title').textContent='Nuevo usuario';el('usuario-password-wrap').classList.remove('hidden');el('usuario-password').required=true;seleccionarPermisosExtraAdmin([]);modalAdmin('usuario-modal',true);
}
function abrirEditarUsuario(id){
 const u=usuariosAdmin.find(x=>Number(x.id_usuario)===Number(id));if(!u)return;
 el('usuario-id').value=u.id_usuario;el('usuario-nombre').value=u.nombre;el('usuario-apellido').value=u.apellido;el('usuario-username').value=u.username;el('usuario-rol').value=String(u.id_rol);seleccionarPermisosExtraAdmin(extrasUsuarioAdmin(u.permisos_extra));
 el('usuario-modal-title').textContent='Editar usuario';el('usuario-password-wrap').classList.add('hidden');el('usuario-password').required=false;el('usuario-password').value='';modalAdmin('usuario-modal',true);
}
document.addEventListener('DOMContentLoaded',async()=>{
 if(!tokenAdmin){location.href='login.html';return;}
 if(Number(usuarioAdmin?.id_rol)!==1){location.href='dashboard.html';return;}
 renderPermisosExtraAdmin();
 el('usuario-rol').addEventListener('change',actualizarPermisosBaseAdmin);
 try{await Promise.all([cargarUsuariosAdmin(),cargarConfiguracionAdmin(),cargarCategoriasAdmin()]);}
 catch(error){avisoAdmin(error.message,'error');}
 el('btn-nuevo-usuario').addEventListener('click',abrirNuevoUsuario);
 el('btn-nueva-categoria').addEventListener('click',()=>abrirCategoriaAdmin());
 el('selector-iconos-categoria').addEventListener('click',e=>{const btn=e.target.closest('[data-icono]');if(btn)renderSelectorIconosCategoria(btn.dataset.icono);});
 el('lista-categorias-admin').addEventListener('click',async e=>{const btn=e.target.closest('[data-categoria-accion]');if(!btn)return;const cat=categoriasAdmin.find(x=>Number(x.id_categoria_gasto)===Number(btn.dataset.id));if(!cat)return;if(btn.dataset.categoriaAccion==='editar'){abrirCategoriaAdmin(cat);return;}if(!confirm('¿Eliminar la categoría «'+cat.nombre+'»?'))return;try{await apiAdmin('/gastos/categorias/'+cat.id_categoria_gasto,{method:'DELETE'});await cargarCategoriasAdmin();alertaCategoriaAdmin('Categoría eliminada.');}catch(error){alertaCategoriaAdmin(error.message,true);}});
 el('form-categoria').addEventListener('submit',async e=>{e.preventDefault();const id=el('categoria-id').value;const body={nombre:el('categoria-nombre').value.trim(),icono:el('categoria-icono').value};try{await apiAdmin(id?'/gastos/categorias/'+id:'/gastos/categorias',{method:id?'PUT':'POST',body:JSON.stringify(body)});modalAdmin('categoria-modal',false);await cargarCategoriasAdmin();alertaCategoriaAdmin(id?'Categoría actualizada.':'Categoría creada.');}catch(error){alertaCategoriaAdmin(error.message,true);}});
 document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>modalAdmin(btn.dataset.close,false)));
 el('perfil-admin-tab-gastos').addEventListener('click',()=>tabPerfilAdmin('gastos'));
  el('perfil-admin-tab-pagos').addEventListener('click',()=>tabPerfilAdmin('pagos'));
  el('tabla-usuarios').addEventListener('click',async e=>{
   const perfil=e.target.closest('[data-user-profile]');if(perfil){abrirPerfilAdmin(perfil.dataset.userProfile);return;}
  const btn=e.target.closest('[data-action]');if(!btn)return;
  const id=Number(btn.dataset.id),u=usuariosAdmin.find(x=>Number(x.id_usuario)===id);if(!u)return;
  if(btn.dataset.action==='edit'){abrirEditarUsuario(id);return;}
  if(btn.dataset.action==='password'){el('password-usuario-id').value=id;el('password-usuario-nombre').textContent=`Cuenta: ${u.nombre} ${u.apellido} (@${u.username})`;el('form-password').reset();el('password-usuario-id').value=id;modalAdmin('password-modal',true);return;}
  if(btn.dataset.action==='state'){
   const estadoNuevo=u.estado==='Activo'?'Inactivo':'Activo';
   try{await apiAdmin(`/usuarios/${id}/estado`,{method:'PUT',body:JSON.stringify({estado:estadoNuevo})});avisoAdmin(estadoNuevo==='Activo'?'Usuario reactivado.':'Usuario desactivado.');await cargarUsuariosAdmin();}
   catch(error){avisoAdmin(error.message,'error');}
  }
 });
 el('form-usuario').addEventListener('submit',async e=>{
  e.preventDefault();const id=el('usuario-id').value;
  const body={nombre:el('usuario-nombre').value.trim(),apellido:el('usuario-apellido').value.trim(),username:el('usuario-username').value.trim(),id_rol:Number(el('usuario-rol').value),permisos_extra:obtenerPermisosExtraAdmin()};
  if(!id)body.password=el('usuario-password').value;
  try{await apiAdmin(id?`/usuarios/${id}`:'/usuarios',{method:id?'PUT':'POST',body:JSON.stringify(body)});modalAdmin('usuario-modal',false);avisoAdmin(id?'Datos del usuario actualizados.':'Usuario creado correctamente.');await cargarUsuariosAdmin();}
  catch(error){avisoAdmin(error.message,'error');}
 });
 el('form-password').addEventListener('submit',async e=>{
  e.preventDefault();const id=el('password-usuario-id').value,newPassword=el('password-nueva').value;
  try{await apiAdmin(`/usuarios/${id}/password`,{method:'PUT',body:JSON.stringify({newPassword})});modalAdmin('password-modal',false);avisoAdmin('Contraseña restablecida correctamente.');}
  catch(error){avisoAdmin(error.message,'error');}
 });
 el('form-cuota').addEventListener('submit',async e=>{
  e.preventDefault();const monto=Number(el('cuota-mensual').value);
  try{const result=await apiAdmin('/configuracion/cuota-mensual',{method:'PUT',body:JSON.stringify({monto,aplicar_futuros:el('aplicar-cuota-futuros').checked})});el('aplicar-cuota-futuros').checked=false;await cargarConfiguracionAdmin();avisoAdmin(`Cuota mensual actualizada. Períodos futuros ajustados: ${result.periodos_actualizados||0}.`);}
  catch(error){avisoAdmin(error.message,'error');}
 });
});
