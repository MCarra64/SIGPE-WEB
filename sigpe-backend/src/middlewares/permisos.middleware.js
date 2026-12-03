import { pool } from '../config/db.js';

export const PERMISOS_DISPONIBLES = [
  'abonados.consultar','abonados.crear','abonados.editar','abonados.eliminar','abonados.reactivar',
  'cuentas.consultar','cuentas.crear','cuentas.editar','cuentas.desactivar',
  'pagos.consultar','pagos.registrar','pagos.editar_propios','pagos.eliminar_propios','pagos.editar_todos','pagos.eliminar_todos',
  'gastos.consultar','gastos.registrar','gastos.editar_propios','gastos.eliminar_propios','gastos.editar_todos','gastos.eliminar_todos',
  'presupuesto.consultar','presupuesto.modificar','presupuesto.eliminar','reportes.consultar','reportes.exportar'
];

const PERMISOS_BASE = {
  1: [...PERMISOS_DISPONIBLES],
  2: ['abonados.consultar','cuentas.consultar','pagos.consultar','pagos.registrar','pagos.editar_propios','pagos.eliminar_propios','gastos.consultar','gastos.registrar','gastos.editar_propios','gastos.eliminar_propios','presupuesto.consultar','reportes.consultar','reportes.exportar'],
  3: ['abonados.consultar','abonados.crear','abonados.editar','abonados.eliminar','cuentas.consultar','cuentas.crear','cuentas.editar','pagos.consultar','gastos.consultar','reportes.consultar','reportes.exportar','presupuesto.consultar'],
  4: ['abonados.consultar','cuentas.consultar','pagos.consultar','gastos.consultar','presupuesto.consultar','reportes.consultar','reportes.exportar']
};

const normalizarExtras = value => {
  try {
    const parsed = Array.isArray(value) ? value : JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.filter(p => PERMISOS_DISPONIBLES.includes(p)) : [];
  } catch { return []; }
};

export const obtenerPermisosUsuario = async idUsuario => {
  const [rows] = await pool.execute('SELECT id_rol, permisos_extra FROM usuarios WHERE id_usuario = ? AND estado = \'Activo\' LIMIT 1', [idUsuario]);
  if (!rows.length) return [];
  const rol = Number(rows[0].id_rol);
  if (rol === 1) return [...PERMISOS_DISPONIBLES];
  const permisos = new Set([...(PERMISOS_BASE[rol] || []), ...normalizarExtras(rows[0].permisos_extra)]);
  // Los permisos de operación incluyen las consultas auxiliares necesarias para completar el flujo.
  if (['abonados.crear','abonados.editar','abonados.eliminar','abonados.reactivar'].some(p => permisos.has(p))) permisos.add('abonados.consultar');
  if (['cuentas.crear','cuentas.editar','cuentas.desactivar'].some(p => permisos.has(p))) { permisos.add('cuentas.consultar'); permisos.add('abonados.consultar'); }
  if (['pagos.registrar','pagos.editar_propios','pagos.eliminar_propios','pagos.editar_todos','pagos.eliminar_todos'].some(p => permisos.has(p))) { permisos.add('pagos.consultar'); permisos.add('cuentas.consultar'); permisos.add('abonados.consultar'); }
  if (['gastos.registrar','gastos.editar_propios','gastos.eliminar_propios','gastos.editar_todos','gastos.eliminar_todos'].some(p => permisos.has(p))) permisos.add('gastos.consultar');
  if (['presupuesto.modificar','presupuesto.eliminar'].some(p => permisos.has(p))) { permisos.add('presupuesto.consultar'); permisos.add('gastos.consultar'); }
  if (permisos.has('reportes.exportar')) permisos.add('reportes.consultar');
  return [...permisos];
};

export const usuarioTienePermiso = async (req, permiso) => {
  if (Number(req.usuario?.id_rol) === 1) return true;
  const permisos = await obtenerPermisosUsuario(req.usuario?.id_usuario);
  req.permisosEfectivos = permisos;
  return permisos.includes(permiso);
};

export const requierePermiso = permiso => async (req, res, next) => {
  try {
    if (await usuarioTienePermiso(req, permiso)) return next();
    return res.status(403).json({ error: 'No tienes permiso para realizar esta operación.' });
  } catch (error) {
    console.error('Error al validar permisos:', error);
    return res.status(500).json({ error: 'No se pudieron validar los permisos.' });
  }
};
