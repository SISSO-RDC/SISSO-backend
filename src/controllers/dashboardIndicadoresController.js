// Indicadores del dashboard. El numero y el detalle salen del MISMO FROM/WHERE.
const { query } = require('../db/pool');
const { registrarAuditoria } = require('../utils/auditoria');

const TODOS = ['admin', 'medico', 'sso', 'th'];
const W = 'JOIN trabajadores t ON t.id = x.trabajador_id';
const enPeriodo = (col) => `${col} BETWEEN CURRENT_DATE - $2::int AND CURRENT_DATE`;
const aptitud = (v) => ({ ver: TODOS, detalle: ['medico'], sensible: true,
  desde: `trabajadores t WHERE t.organizacion_id = $1 AND t.activo AND t.aptitud = '${v}'`,
  cols: 't.nombre_completo AS titulo, t.area AS nota, t.fecha_emo AS fecha' });

// ver: quien ve el numero. detalle: quien ve nombres. periodo: depende de ?dias.
const INDICADORES = {
  trabajadores: { ver: TODOS, detalle: TODOS, desde: 'trabajadores t WHERE t.organizacion_id = $1 AND t.activo',
    cols: 't.nombre_completo AS titulo, t.area AS nota, NULL AS fecha' },
  aptos: aptitud('apto'), con_restricciones: aptitud('con_restricciones'),
  no_aptos: aptitud('no_apto'), pendientes: aptitud('pendiente'),
  emos_por_vencer: { ver: TODOS, detalle: TODOS,
    desde: 'trabajadores t WHERE t.organizacion_id = $1 AND t.activo AND t.fecha_vencimiento <= CURRENT_DATE + 30',
    cols: 't.nombre_completo AS titulo, t.area AS nota, t.fecha_vencimiento AS fecha' },
  restricciones_activas: { ver: TODOS, detalle: ['medico', 'sso', 'th'], sensible: true,
    desde: `restricciones_medicas x ${W} WHERE x.organizacion_id = $1 AND x.estado IN ('activa','prorrogada')`,
    cols: 't.nombre_completo AS titulo, x.medida_laboral AS nota, x.fecha_vigencia_hasta AS fecha' },
  enfermedad_profesional: { ver: ['medico', 'sso'], detalle: ['medico'], sensible: true,
    desde: `enfermedad_profesional x ${W} WHERE x.organizacion_id = $1 AND x.estado = 'confirmada'`,
    cols: 't.nombre_completo AS titulo, x.diagnostico_presuntivo AS nota, x.fecha_confirmacion AS fecha' },
  accidentes: { ver: TODOS, detalle: ['medico', 'sso'], periodo: true,
    desde: `accidentes_incidentes x WHERE x.organizacion_id = $1 AND ${enPeriodo('x.fecha_ocurrencia')}`,
    cols: 'x.descripcion AS titulo, x.lugar AS nota, x.fecha_ocurrencia AS fecha' },
  capacitaciones: { ver: TODOS, detalle: TODOS, periodo: true,
    desde: `capacitaciones x WHERE x.organizacion_id = $1 AND ${enPeriodo('x.fecha')}`,
    cols: 'x.nombre AS titulo, x.instructor AS nota, x.fecha' },
  ausencias: { ver: TODOS, detalle: ['medico', 'th'], periodo: true, sensible: true,
    desde: `ausencias x ${W} WHERE x.organizacion_id = $1 AND ${enPeriodo('x.fecha_inicio')}`,
    cols: 't.nombre_completo AS titulo, x.tipo AS nota, x.fecha_inicio AS fecha' },
  capa_abiertas: { ver: TODOS, detalle: ['admin', 'sso', 'medico'],
    desde: `capa_acciones x WHERE x.organizacion_id = $1 AND x.estado IN ('pendiente','en_progreso')`,
    cols: 'x.descripcion_accion AS titulo, x.estado AS nota, x.fecha_limite AS fecha' },
  inspecciones: { ver: TODOS, detalle: TODOS, periodo: true,
    desde: `inspecciones x WHERE x.organizacion_id = $1 AND ${enPeriodo('x.fecha_ejecucion')}`,
    cols: 'x.area AS titulo, x.tipo AS nota, x.fecha_ejecucion AS fecha' },
};

const dias = (req) => (req.query.dias === '30' ? 30 : 365);
const params = (ind, req) => (ind.periodo ? [req.usuario.organizacionId, dias(req)] : [req.usuario.organizacionId]);

async function indicadores(req, res) {
  try {
    const visibles = Object.entries(INDICADORES).filter(([, i]) => i.ver.includes(req.usuario.rol));
    const lista = await Promise.all(visibles.map(async ([clave, i]) => {
      const r = await query(`SELECT COUNT(*)::int AS n FROM ${i.desde}`, params(i, req));
      return { clave, valor: r.rows[0].n, abrible: i.detalle.includes(req.usuario.rol) };
    }));
    return res.json({ dias: dias(req), indicadores: lista });
  } catch (err) {
    console.error('Error en indicadores (dashboard):', err);
    return res.status(500).json({ error: 'Error interno al obtener los indicadores.' });
  }
}

async function detalle(req, res) {
  const i = Object.hasOwn(INDICADORES, req.params.clave) ? INDICADORES[req.params.clave] : null;
  if (!i) return res.status(404).json({ error: 'Indicador no encontrado.' });
  if (!i.detalle.includes(req.usuario.rol)) return res.status(403).json({ error: 'No tiene permisos para ver este detalle.' });
  try {
    const r = await query(`SELECT ${i.cols} FROM ${i.desde} ORDER BY fecha DESC NULLS LAST, titulo LIMIT 500`, params(i, req));
    if (i.sensible) {
      await registrarAuditoria({ organizacionId: req.usuario.organizacionId, usuarioId: req.usuario.id,
        accion: 'consultar_detalle_dashboard', entidad: 'dashboard', detalle: { indicador: req.params.clave }, req });
    }
    return res.json({ filas: r.rows });
  } catch (err) {
    console.error('Error en detalle (dashboard):', err);
    return res.status(500).json({ error: 'Error interno al obtener el detalle.' });
  }
}

module.exports = { indicadores, detalle };
