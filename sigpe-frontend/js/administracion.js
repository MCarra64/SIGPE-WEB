const API_ADMIN='http://localhost:4000/api';
const tokenAdmin=localStorage.getItem('token');
const usuarioAdmin=JSON.parse(localStorage.getItem('usuario')||'null');
let usuariosAdmin=[];
const rolesAdmin={1:'Administrador',2:'Tesorero',3:'Secretario',4:'Auditor'};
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
  <td class="p-3 font-semibold">${escAdmin(u.nombre)} ${escAdmin(u.apellido)}</td><td class="p-3 text-slate-600">@${escAdmin(u.username)}</td>
  <td class="p-3">${escAdmin(u.nombre_rol||rolesAdmin[u.id_rol])}</td>
  <td class="p-3"><span class="rounded-full px-2.5 py-1 text-xs font-semibold ${u.estado==='Activo'?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}">${escAdmin(u.estado)}</span></td>
  <td class="p-3"><div class="flex justify-end gap-2 flex-wrap">
   <button data-action="edit" data-id="${u.id_usuario}" class="text-blue-700 hover:underline text-xs font-semibold">Editar</button>
   <button data-action="password" data-id="${u.id_usuario}" class="text-slate-700 hover:underline text-xs font-semibold">Contraseña</button>
   <button data-action="state" data-id="${u.id_usuario}" class="text-xs font-semibold ${u.estado==='Activo'?'text-red-700':'text-emerald-700'}" ${Number(u.id_usuario)===Number(usuarioAdmin.id_usuario)?'disabled title="No puedes desactivar tu propia cuenta"':''}>${u.estado==='Activo'?'Desactivar':'Reactivar'}</button>
  </div></td></tr>`).join(''):'<tr><td colspan="5" class="p-5 text-center text-slate-500">No hay usuarios registrados.</td></tr>';
}
async function cargarConfiguracionAdmin(){
 const config=await apiAdmin('/configuracion');
 el('cuota-mensual').value=Number(config.cuota_mensual||500).toFixed(2);
 el('cuota-actual').textContent='L '+Number(config.cuota_mensual||500).toLocaleString('es-HN',{minimumFractionDigits:2,maximumFractionDigits:2});
}
function abrirNuevoUsuario(){
 el('form-usuario').reset();el('usuario-id').value='';el('usuario-modal-title').textContent='Nuevo usuario';el('usuario-password-wrap').classList.remove('hidden');el('usuario-password').required=true;modalAdmin('usuario-modal',true);
}
function abrirEditarUsuario(id){
 const u=usuariosAdmin.find(x=>Number(x.id_usuario)===Number(id));if(!u)return;
 el('usuario-id').value=u.id_usuario;el('usuario-nombre').value=u.nombre;el('usuario-apellido').value=u.apellido;el('usuario-username').value=u.username;el('usuario-rol').value=String(u.id_rol);
 el('usuario-modal-title').textContent='Editar usuario';el('usuario-password-wrap').classList.add('hidden');el('usuario-password').required=false;el('usuario-password').value='';modalAdmin('usuario-modal',true);
}
document.addEventListener('DOMContentLoaded',async()=>{
 if(!tokenAdmin){location.href='login.html';return;}
 if(Number(usuarioAdmin?.id_rol)!==1){location.href='dashboard.html';return;}
 try{await Promise.all([cargarUsuariosAdmin(),cargarConfiguracionAdmin()]);}
 catch(error){avisoAdmin(error.message,'error');}
 el('btn-nuevo-usuario').addEventListener('click',abrirNuevoUsuario);
 document.querySelectorAll('[data-close]').forEach(btn=>btn.addEventListener('click',()=>modalAdmin(btn.dataset.close,false)));
 el('tabla-usuarios').addEventListener('click',async e=>{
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
  const body={nombre:el('usuario-nombre').value.trim(),apellido:el('usuario-apellido').value.trim(),username:el('usuario-username').value.trim(),id_rol:Number(el('usuario-rol').value)};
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
