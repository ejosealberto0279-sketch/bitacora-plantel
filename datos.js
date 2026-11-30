/* Bitácora del plantel – datos locales, comunicación con el servidor y sincronización.
 * Todo se guarda primero en el equipo (cifrado) y se envía al servidor cuando hay internet. */
'use strict';

const ENTIDADES = ['Usuarios', 'Registros', 'Versiones', 'Adjuntos', 'Pendientes', 'Directorio', 'Agenda', 'Indicaciones', 'Acuses', 'Planeaciones', 'Revisiones'];
const CAMPOS_EDITABLES = ['tipo', 'direccion', 'fechaEvento', 'tema', 'interlocutorId', 'interlocutorTexto', 'asunto', 'resumen', 'indicaciones'];

/* Aplica una operación sobre un juego de tablas. Lo usan la app (al instante, sin red)
 * y el servidor de demostración. El servidor real repite estas reglas con más validaciones. */
function aplicarOp(T, op, yo, esServidor) {
  const d = Object.assign({}, op.datos);
  delete d.base64;
  const ahora = new Date().toISOString();
  const marca = esServidor ? { actualizado: ahora } : { actualizado: ahora, _local: true };
  const tab = n => (T[n] = T[n] || {});
  const tocadas = new Set([op.entidad]);
  const conf = v => (yo.rol === 'directora' && v === 'SI') ? 'SI' : 'NO';

  switch (op.entidad + ':' + op.tipo) {
    case 'Registros:crear':
      if (tab('Registros')[d.id]) break;
      T.Registros[d.id] = Object.assign({ confirmacionId: '', estado: 'vigente', motivoAnulacion: '', capturadoPor: yo.id, origen: 'app', gmailId: '', fechaCaptura: ahora, recibido: ahora, version: 1 }, d, { confidencial: conf(d.confidencial) }, marca);
      break;
    case 'Registros:actualizar': {
      const r = tab('Registros')[d.id];
      if (!r) throw new Error('Registro no encontrado.');
      if (d.campos) {
        const v = Number(r.version || 1);
        const copia = Object.assign({}, r, { id: r.id + '@v' + v, registroId: r.id, reemplazadaEn: ahora });
        delete copia._local;
        tab('Versiones')[copia.id] = copia;
        tocadas.add('Versiones');
        CAMPOS_EDITABLES.forEach(c => { if (d.campos[c] !== undefined) r[c] = d.campos[c]; });
        Object.assign(r, { version: v + 1, editadoPor: yo.id, editadoEn: ahora });
      }
      if (d.estado === 'papelera') { r.estado = 'papelera'; r.motivoAnulacion = d.motivoAnulacion || ''; }
      if (d.estado === 'vigente') { r.estado = 'vigente'; }
      if (d.confirmacionId && !r.confirmacionId) r.confirmacionId = d.confirmacionId;
      Object.assign(r, marca);
      break;
    }
    case 'Adjuntos:crear':
      if (tab('Adjuntos')[d.id]) break;
      T.Adjuntos[d.id] = Object.assign({ cargadoPor: yo.id, fechaCarga: ahora }, d, marca);
      break;
    case 'Pendientes:crear':
      if (tab('Pendientes')[d.id]) break;
      T.Pendientes[d.id] = Object.assign({ estado: 'Abierto', fechaCierre: '', creadoPor: yo.id, creado: ahora }, d, { confidencial: conf(d.confidencial) }, marca);
      break;
    case 'Pendientes:actualizar': {
      const p = tab('Pendientes')[d.id];
      if (!p) throw new Error('Pendiente no encontrado.');
      Object.assign(p, d, marca);
      if (d.estado) p.fechaCierre = d.estado === 'Cerrado' ? ahora : '';
      break;
    }
    case 'Directorio:crear':
    case 'Directorio:actualizar':
      tab('Directorio')[d.id] = Object.assign({ activo: 'SI' }, T.Directorio[d.id] || {}, d, marca);
      break;
    case 'Indicaciones:crear':
      if (tab('Indicaciones')[d.id]) break;
      T.Indicaciones[d.id] = Object.assign({ emitidaPor: yo.id, fecha: ahora, estado: 'vigente' }, d, marca);
      break;
    case 'Indicaciones:actualizar':
      if (!tab('Indicaciones')[d.id]) throw new Error('Indicación no encontrada.');
      Object.assign(T.Indicaciones[d.id], { estado: d.estado }, marca);
      break;
    case 'Acuses:crear':
      if (tab('Acuses')[d.id]) break;
      T.Acuses[d.id] = Object.assign({ usuarioId: yo.id, fecha: ahora }, d, marca);
      break;
    case 'Planeaciones:crear':
      if (tab('Planeaciones')[d.id]) break;
      T.Planeaciones[d.id] = Object.assign({ docenteId: yo.id, version: 1, estado: 'Entregada', fechaEntrega: ahora, creado: ahora }, d, marca);
      break;
    case 'Planeaciones:actualizar': {
      const p = tab('Planeaciones')[d.id];
      if (!p) throw new Error('Planeación no encontrada.');
      Object.assign(p, { version: Number(p.version || 1) + 1, archivoId: d.archivoId || '', estado: 'Entregada', fechaEntrega: ahora }, marca);
      break;
    }
    case 'Revisiones:crear': {
      const p = tab('Planeaciones')[d.planeacionId];
      if (!p) throw new Error('Planeación no encontrada.');
      if (tab('Revisiones')[d.id]) break;
      T.Revisiones[d.id] = Object.assign({ revisoId: yo.id, version: p.version, fecha: ahora }, d, marca);
      Object.assign(p, { estado: d.estado }, marca);
      tocadas.add('Planeaciones');
      break;
    }
    case 'Correos:enviar': {
      tab('Registros')[d.id] = Object.assign({
        id: d.id, tipo: 'correo', direccion: 'enviado', fechaEvento: ahora, fechaCaptura: ahora, tema: d.tema || '',
        interlocutorId: d.interlocutorId || '', interlocutorTexto: 'Para: ' + d.para + (d.cc ? ' · CC: ' + d.cc : ''),
        asunto: d.asunto, resumen: d.cuerpo, indicaciones: '', confirmacionId: '', confidencial: d.confidencial === 'SI' ? 'SI' : 'NO',
        estado: 'borrador', motivoAnulacion: '', capturadoPor: yo.id, origen: 'app-borrador', gmailId: '', relacionadoId: d.relacionadoId || '', recibido: ahora, version: 1
      }, marca);
      tocadas.delete('Correos');
      tocadas.add('Registros');
      break;
    }
    case 'Agenda:guardar':
      tab('Agenda')[d.id] = Object.assign({ creadoPor: yo.id }, T.Agenda[d.id] || {}, d, marca);
      break;
    default:
      throw new Error('Operación no permitida.');
  }
  return tocadas;
}

function esMovil() { return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Mac/.test(navigator.platform)); }
function nombreEquipo() {
  const ua = navigator.userAgent;
  const so = /Android/i.test(ua) ? 'Android' : /iPhone|iPad|iPod/i.test(ua) ? 'iPhone/iPad' : /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'Mac' : /Linux/i.test(ua) ? 'Linux' : 'equipo';
  return (esMovil() ? 'Celular ' : 'PC ') + so;
}

const Datos = (() => {
  const S = {
    apiUrl: '', token: null, pin: null, perfil: null, plantel: null,
    t: {}, cola: [], errores: [], desde: '', ultimaSync: '', estado: 'ok', ultimoError: '', sincronizando: false
  };
  const oyentes = new Set();
  const avisar = () => oyentes.forEach(f => { try { f(); } catch (e) { console.error(e); } });
  const esDemo = () => S.apiUrl === 'demo';
  let temporizador = null;

  async function llamar(accion, cuerpo) {
    const req = Object.assign({ accion, token: S.token }, cuerpo || {});
    if (esDemo()) return Demo.atender(accion, JSON.parse(JSON.stringify(req)));
    const r = await fetch(S.apiUrl, {
      method: 'POST', redirect: 'follow', cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(req)
    });
    if (!r.ok) throw new Error('El servidor respondió ' + r.status);
    return r.json();
  }

  async function llamarConSesion(accion, cuerpo) {
    if (!esDemo() && !navigator.onLine) throw new Error('Necesitas internet para esta acción.');
    if (!S.token) await relogin();
    let r = await llamar(accion, cuerpo);
    if (!r.ok && r.error === 'SESION') { await relogin(); r = await llamar(accion, cuerpo); }
    if (!r.ok) throw new Error(r.error || r.mensaje || 'Error del servidor');
    return r;
  }

  async function relogin() {
    const ll = (await Boveda.llaveroLeer()) || {};
    const r = await llamar('login', { usuario: S.perfil.usuario, pin: S.pin, dispositivo: ll.dispositivo || '' });
    if (!r.ok && r.requiereCodigo) throw new Error('Tu sesión venció. Bloquea y vuelve a entrar.');
    if (!r.ok) throw new Error(r.error || 'No se pudo renovar la sesión.');
    S.token = r.token;
    S.perfil = r.usuario;
  }

  async function infoServidor(url) {
    if (url === 'demo') return { ok: true, plantel: Demo.plantel, logo: Demo.logo() };
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) {
      throw new Error('La dirección debe ser la de la aplicación web de Apps Script (termina en /exec).');
    }
    const r = await fetch(url, { cache: 'no-store', redirect: 'follow' });
    const j = await r.json();
    if (j.app !== 'bitacora-plantel') throw new Error('Esa dirección no es de una Bitácora del plantel.');
    if (j.logo) guardarLogo(j.logo);
    return j;
  }

  /* Entrar: abre la bóveda local y, si hay red, valida con el servidor.
   * Si el equipo no es de confianza, el servidor manda un código al correo y se devuelve { requiereCodigo }. */
  let pendiente = null;

  async function entrar(apiUrl, usuario, clave) {
    usuario = String(usuario || '').trim().toLowerCase();
    S.apiUrl = apiUrl;
    S.token = null;
    const local = await Boveda.desbloquear(apiUrl, usuario, clave);
    const ll = (await Boveda.llaveroLeer()) || {};
    pendiente = { apiUrl, usuario, clave, local };
    let res = null;
    try { res = await llamar('login', { usuario, pin: clave, dispositivo: ll.dispositivo || '' }); } catch (e) { res = null; }

    if (!res) { // sin conexión
      if (!local) throw new Error(await Boveda.existe(apiUrl, usuario) ? 'Contraseña incorrecta.' : 'Sin conexión. La primera vez en este equipo necesitas internet.');
      S.pin = clave;
      await cargar();
      S.estado = 'sinred';
      pendiente = null;
      avisar();
      return { sinRed: true };
    }
    if (!res.ok && res.requiereCodigo) return { requiereCodigo: true, destino: res.destino, demoCodigo: res.demoCodigo };
    if (!res.ok) { Boveda.bloquear(); pendiente = null; throw new Error(res.error || 'No se pudo entrar.'); }
    return completar(res);
  }

  async function verificarCodigo(codigo, confiar) {
    if (!pendiente) throw new Error('Vuelve a escribir tu contraseña.');
    const res = await llamar('verificarCodigo', { usuario: pendiente.usuario, codigo, confiar: !!confiar, nombreEquipo: nombreEquipo(), tipoEquipo: esMovil() ? 'movil' : 'pc' });
    if (!res.ok) throw new Error(res.error || 'Código incorrecto.');
    return completar(res);
  }

  async function completar(res) {
    const p = pendiente;
    let reiniciada = false;
    if (!p.local) {
      if (await Boveda.existe(p.apiUrl, p.usuario)) { await Boveda.eliminar(); reiniciada = true; }
      await Boveda.crear(p.apiUrl, p.usuario, p.clave);
    }
    const ll = (await Boveda.llaveroLeer()) || {};
    if (res.dispositivo) { ll.dispositivo = res.dispositivo; }
    if (ll.huella && ll.clave !== p.clave) ll.clave = p.clave;
    if (res.dispositivo || ll.huella) await Boveda.llaveroGuardar(ll);
    S.token = res.token; S.pin = p.clave; S.perfil = res.usuario; S.plantel = res.plantel;
    await cargar();
    await Boveda.guardar('perfil', { perfil: S.perfil, plantel: S.plantel });
    Boveda.recordarCuenta({ apiUrl: p.apiUrl, usuario: p.usuario, nombre: S.perfil.nombre, plantel: S.plantel.nombre });
    pendiente = null;
    sincronizar();
    return { debeCambiarPin: !!res.debeCambiarPin, reiniciada, equipoConfianza: !!ll.dispositivo, huella: !!ll.huella };
  }

  /* Huella: solo en un equipo de confianza (el celular de la directora) */
  async function cuentaConHuella(apiUrl, usuario) {
    if (!(await Boveda.existe(apiUrl, usuario))) return false;
    const ll = await Boveda.llaveroLeer();
    return !!(ll && ll.huella && ll.clave);
  }
  async function entrarConHuella(apiUrl, usuario) {
    await Boveda.existe(apiUrl, usuario);
    const ll = await Boveda.llaveroLeer();
    if (!ll || !ll.huella) throw new Error('La huella no está activada en este equipo.');
    await Huella.verificar(ll.huella);
    return entrar(apiUrl, usuario, ll.clave);
  }
  async function activarHuella() {
    const ll = (await Boveda.llaveroLeer()) || {};
    if (!ll.dispositivo) throw new Error('Primero marca este celular como equipo de confianza.');
    ll.huella = await Huella.registrar(S.perfil.usuario, S.perfil.nombre);
    ll.clave = S.pin;
    await Boveda.llaveroGuardar(ll);
  }
  async function desactivarHuella() {
    const ll = (await Boveda.llaveroLeer()) || {};
    delete ll.huella; delete ll.clave;
    await Boveda.llaveroGuardar(ll);
  }
  async function estadoEquipo() {
    const ll = (await Boveda.llaveroLeer()) || {};
    return { confianza: !!ll.dispositivo, huella: !!ll.huella };
  }
  async function revocarEquipos() {
    await llamarConSesion('revocarEquipos', {});
    await Boveda.llaveroGuardar({});
  }

  async function cargar() {
    for (const e of ENTIDADES) S.t[e] = (await Boveda.leer('t:' + e)) || {};
    S.cola = (await Boveda.leer('cola')) || [];
    S.errores = (await Boveda.leer('errores')) || [];
    const m = (await Boveda.leer('sync')) || {};
    S.desde = m.desde || '';
    S.ultimaSync = m.ultima || '';
    const p = await Boveda.leer('perfil');
    if (p) { S.perfil = S.perfil || p.perfil; S.plantel = S.plantel || p.plantel; }
  }

  async function persistir(entidades) {
    for (const e of entidades) if (ENTIDADES.includes(e)) await Boveda.guardar('t:' + e, S.t[e]);
  }

  /* Registrar una acción: se aplica al instante en el equipo y se encola para el servidor. */
  async function accion(entidad, tipo, datos) {
    const op = { opId: Seg.uuid(), entidad, tipo, datos, fecha: new Date().toISOString() };
    const tocadas = aplicarOp(S.t, op, S.perfil, false);
    if (entidad === 'Adjuntos' && datos.base64) await Boveda.guardar('f:' + datos.id, { nombre: datos.nombre, mime: datos.mime, base64: datos.base64 });
    S.cola.push(op);
    await Boveda.guardar('cola', S.cola);
    await persistir(tocadas);
    S.estado = 'pendiente';
    avisar();
    sincronizarPronto();
    return op;
  }

  function sincronizarPronto() {
    clearTimeout(temporizador);
    temporizador = setTimeout(sincronizar, 1500);
  }

  async function sincronizar() {
    if (S.sincronizando || !Boveda.abierta() || !S.perfil) return;
    if (!esDemo() && !navigator.onLine) { S.estado = 'sinred'; avisar(); return; }
    S.sincronizando = true;
    avisar();
    try {
      // 1. Enviar lo pendiente, por lotes (un archivo grande viaja solo)
      while (S.cola.length) {
        const lote = [];
        let tam = 0;
        for (const op of S.cola) {
          const t = op.datos && op.datos.base64 ? op.datos.base64.length : 2000;
          if (lote.length && (tam + t > 12e6 || lote.length >= 25)) break;
          lote.push(op);
          tam += t;
        }
        const r = await llamarConSesion('sincronizar', { ops: lote, desde: '9999', logoVersion: localStorage.getItem('bp_logo_v') || '' });
        const res = {};
        (r.resultados || []).forEach(x => { res[x.opId] = x; });
        for (const op of lote) {
          const x = res[op.opId];
          if (x && !x.ok) {
            S.errores.push({ fecha: new Date().toISOString(), entidad: op.entidad, tipo: op.tipo, error: x.error, resumen: resumenOp(op) });
            revertir(op);
          }
          if (op.entidad === 'Adjuntos') await Boveda.borrar('f:' + op.datos.id);
        }
        const ids = new Set(lote.map(o => o.opId));
        S.cola = S.cola.filter(o => !ids.has(o.opId));
        await Boveda.guardar('cola', S.cola);
        await Boveda.guardar('errores', S.errores.slice(-50));
      }
      // 2. Descargar lo nuevo
      const r = await llamarConSesion('sincronizar', { ops: [], desde: S.desde, logoVersion: localStorage.getItem('bp_logo_v') || '' });
      if (r.logo) guardarLogo(r.logo);
      fusionar(r.datos || {});
      await persistir(ENTIDADES);
      S.desde = new Date(new Date(r.hasta).getTime() - 120000).toISOString(); // 2 min de traslape
      S.ultimaSync = new Date().toISOString();
      if (r.plantel) S.plantel = r.plantel;
      const yo = S.t.Usuarios[S.perfil.id];
      if (yo) S.perfil = Object.assign({}, S.perfil, { nombre: yo.nombre, rol: yo.rol });
      await Boveda.guardar('sync', { desde: S.desde, ultima: S.ultimaSync });
      await Boveda.guardar('perfil', { perfil: S.perfil, plantel: S.plantel });
      S.estado = S.cola.length ? 'pendiente' : 'ok';
      S.ultimoError = '';
    } catch (e) {
      S.estado = (!esDemo() && !navigator.onLine) ? 'sinred' : 'error';
      S.ultimoError = e.message;
    } finally {
      S.sincronizando = false;
      avisar();
    }
  }

  function fusionar(datos) {
    for (const e of Object.keys(datos)) {
      if (!ENTIDADES.includes(e)) continue;
      if (e === 'Usuarios') {
        S.t.Usuarios = {};
        datos.Usuarios.forEach(u => { S.t.Usuarios[u.id] = u; });
        continue;
      }
      S.t[e] = S.t[e] || {};
      datos[e].forEach(fila => { S.t[e][fila.id] = fila; });
    }
  }

  function revertir(op) {
    const id = op.datos && op.datos.id;
    const ent = op.entidad === 'Correos' ? 'Registros' : op.entidad;
    if ((op.tipo === 'crear' || op.tipo === 'enviar') && S.t[ent] && S.t[ent][id] && S.t[ent][id]._local) delete S.t[ent][id];
  }

  function resumenOp(op) {
    const d = op.datos || {};
    return d.asunto || d.titulo || d.compromiso || d.nombre || d.id || '';
  }

  const lista = e => Object.values(S.t[e] || {});
  const obtener = (e, id) => (S.t[e] || {})[id];

  async function cambiarPin(actual, nuevo) {
    await llamarConSesion('cambiarPin', { pinActual: actual, pinNuevo: nuevo });
    await Boveda.cambiarPin(nuevo);
    S.pin = nuevo;
    const ll = await Boveda.llaveroLeer();
    if (ll && ll.huella) { ll.clave = nuevo; await Boveda.llaveroGuardar(ll); }
  }

  async function archivo(adjuntoId) {
    const local = await Boveda.leer('f:' + adjuntoId);
    if (local) return local;
    const r = await llamarConSesion('descargarArchivo', { id: adjuntoId });
    return { nombre: r.nombre, mime: r.mime, base64: r.base64 };
  }

  async function salir() {
    try { if (S.token && (esDemo() || navigator.onLine)) await llamar('salir', {}); } catch (e) { /* sin red */ }
    bloquear();
  }

  function bloquear() {
    Boveda.bloquear();
    clearTimeout(temporizador);
    Object.assign(S, { token: null, pin: null, t: {}, cola: [], errores: [], estado: 'ok', ultimoError: '' });
    avisar();
  }

  async function olvidarEquipo() {
    const p = S.perfil;
    await Boveda.eliminar();
    if (p) Boveda.olvidarCuenta(S.apiUrl, p.usuario);
    bloquear();
    S.perfil = null;
  }

  async function limpiarErrores() { S.errores = []; await Boveda.guardar('errores', []); avisar(); }

  return {
    S, esDemo, infoServidor, entrar, verificarCodigo, cuentaConHuella, entrarConHuella, activarHuella, desactivarHuella, estadoEquipo, revocarEquipos, accion, sincronizar, lista, obtener, cambiarPin, archivo, salir, bloquear, olvidarEquipo,
    limpiarErrores, llamarConSesion, escuchar: f => oyentes.add(f)
  };
})();

/* ─────────── Servidor de demostración (vive en este navegador) ───────────
 * Permite probar la app completa sin instalar nada. Los datos son ficticios y no se envía ningún correo. */
const Demo = (() => {
  const CLAVE_DEMO = 'Cai18demo';
  const LLAVE = 'bp_demo_servidor_v2';
  const plantel = { nombre: 'CAI 18 "Margarita Maza de Juárez"', tipo: 'CAI', cct: '' };
  const sesiones = {};
  const codigos = {};
  const espera = ms => new Promise(r => setTimeout(r, ms));
  const ahoraIso = () => new Date().toISOString();

  function dia(n, h, m) { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(h || 9, m || 0, 0, 0); return d.toISOString(); }
  const fechaCorta = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

  function semilla() {
    const T = { Usuarios: {}, Registros: {}, Versiones: {}, Adjuntos: {}, Pendientes: {}, Directorio: {}, Agenda: {}, Indicaciones: {}, Acuses: {}, Planeaciones: {}, Revisiones: {}, _claves: {}, _equipos: {} };
    const ahora = ahoraIso();
    const u = (id, usuario, nombre, rol) => { T.Usuarios[id] = { id, usuario, nombre, rol, correo: usuario + '@example.com', activo: 'SI', actualizado: ahora }; };
    u('u-directora', 'directora', 'Mtra. Laura Méndez', 'directora');
    u('u-captura', 'apoyo', 'Ana Ruiz (apoyo administrativo)', 'capturista');

    const c = (id, nombre, grupo, cargo, area, correo) => { T.Directorio[id] = { id, nombre, grupo, cargo, area, telefono: '55 0000 0000', correo, activo: 'SI', actualizado: ahora }; };
    c('d-sub', 'Mtra. Verónica Ríos', 'Autoridades', 'Subdirectora', 'Coordinación', 'subdireccion@example.com');
    c('d-sup', 'Mtra. Elena Castro', 'Autoridades', 'Supervisora', 'Supervisión', 'supervision@example.com');
    c('d-dir', 'Mtro. Jorge Luna', 'Autoridades', 'Director operativo', 'Dirección operativa', 'direccion@example.com');
    c('d-pc', 'Lic. Raúl Medina', 'Otros', 'Enlace de Protección Civil', 'Protección civil', 'pc@example.com');
    c('d-doc1', 'Educ. Sofía Torres', 'Personal del CAI', 'Docente', 'Lactantes B', 'sofia@example.com');
    c('d-doc2', 'Educ. Carmen Díaz', 'Personal del CAI', 'Docente', 'Maternal 1', 'carmen@example.com');
    c('d-aso', 'Sra. Lucía Hernández', 'Asociación de padres', 'Presidenta', 'Asociación de padres de familia', '');
    c('d-pf', 'Familia Gómez Pérez', 'Padres de familia', 'Padres', 'Maternal 1', '');

    let sec = 0;
    const r = (id, o) => { T.Registros[id] = Object.assign({ id, direccion: 'recibido', confirmacionId: '', confidencial: 'NO', estado: 'vigente', motivoAnulacion: '', capturadoPor: 'u-directora', origen: 'app', gmailId: '', indicaciones: '', resumen: '', interlocutorTexto: '', version: 1, secuencia: ++sec, recibido: o.fechaEvento, fechaCaptura: o.fechaEvento, actualizado: ahora }, o); };
    r('r-1', { tipo: 'llamada', fechaEvento: dia(-6, 10, 15), tema: 'Coordinación', interlocutorId: 'd-sub', asunto: 'Reporte de matrícula actualizado', indicaciones: 'Enviar el reporte de matrícula a más tardar el viernes.', confirmacionId: 'r-2' });
    r('r-2', { tipo: 'correo', direccion: 'enviado', fechaEvento: dia(-6, 10, 40), tema: 'Coordinación', interlocutorId: 'd-sub', interlocutorTexto: 'Para: subdireccion@example.com', asunto: 'Confirmación de indicaciones – llamada', resumen: 'Conforme a nuestra llamada, confirmo la indicación: enviar el reporte de matrícula a más tardar el viernes. Si algo no corresponde a lo acordado, le agradeceré me lo indique.', origen: 'app-correo' });
    r('r-3', { tipo: 'visita', fechaEvento: dia(-4, 9, 0), tema: 'Supervisión', interlocutorId: 'd-sup', asunto: 'Visita de acompañamiento', resumen: 'Revisó expedientes de inscripción y la bitácora de higiene.', indicaciones: 'Actualizar el croquis de rutas de evacuación.' });
    r('r-4', { tipo: 'minuta', direccion: 'enviado', fechaEvento: dia(-3, 16, 30), tema: 'Asociación de padres', interlocutorId: 'd-aso', asunto: 'Reunión con la Asociación de padres', resumen: 'Se acordó organizar la posada y revisar la cuota voluntaria.', indicaciones: 'La Asociación presentará el presupuesto el próximo lunes.' });
    r('r-5', { tipo: 'llamada', fechaEvento: dia(-2, 13, 5), tema: 'Coordinación', interlocutorId: 'd-sub', asunto: 'Cambio de fecha de la junta de Consejo Técnico', indicaciones: 'Reprogramar la junta para el jueves y avisar a las familias por escrito.', confidencial: 'SI' });
    r('r-6', { tipo: 'oficio', fechaEvento: dia(-1, 11, 20), tema: 'Protección civil', interlocutorId: 'd-pc', asunto: 'Calendario de simulacros del ciclo escolar', resumen: 'Oficio con las fechas de simulacro y el formato de evidencias.' });
    r('r-7', { tipo: 'instruccion', direccion: 'enviado', fechaEvento: dia(-1, 8, 0), tema: 'Personal', interlocutorId: 'd-doc1', interlocutorTexto: 'Docentes de Lactantes y Maternales', asunto: 'Entregar planeación semanal', indicaciones: 'Entregar la planeación de la próxima semana el viernes antes de las 14:00 h.' });
    r('r-8', { tipo: 'reunion', fechaEvento: dia(0, 8, 30), tema: 'Padres de familia', interlocutorId: 'd-pf', asunto: 'Entrevista con la familia Gómez Pérez', resumen: 'Acordamos el horario de entrega y la lista de contactos de emergencia.' });

    const p = (id, o) => { T.Pendientes[id] = Object.assign({ id, registroId: '', estado: 'Abierto', fechaCierre: '', nota: '', hora: '', avisoMin: 0, confidencial: 'NO', responsableId: 'u-directora', creadoPor: 'u-directora', creado: ahora, actualizado: ahora }, o); };
    p('p-1', { registroId: 'r-6', compromiso: 'Programar el simulacro y enviar evidencias', fechaLimite: fechaCorta(3) });
    p('p-2', { registroId: 'r-1', compromiso: 'Enviar reporte de matrícula', fechaLimite: fechaCorta(-2), estado: 'Cerrado', fechaCierre: dia(-3) });
    p('p-3', { compromiso: 'Revisar el botiquín de primeros auxilios', fechaLimite: fechaCorta(0), hora: '12:00', avisoMin: 30 });
    p('p-4', { registroId: 'r-5', compromiso: 'Avisar a las familias del cambio de junta', fechaLimite: fechaCorta(-1) });
    p('p-5', { registroId: 'r-4', compromiso: 'Recibir el presupuesto de la Asociación', fechaLimite: fechaCorta(4), hora: '09:00', avisoMin: 60 });
    return T;
  }

  function cargar() {
    try { const s = JSON.parse(localStorage.getItem(LLAVE) || 'null'); if (s) return s; } catch (e) { /* reinicia */ }
    const s = semilla();
    guardar(s);
    return s;
  }
  function guardar(T) { try { localStorage.setItem(LLAVE, JSON.stringify(T)); } catch (e) { /* sin espacio */ } }
  function reiniciar() { localStorage.removeItem(LLAVE); Object.keys(localStorage).filter(k => k.startsWith('bp_demo_f_')).forEach(k => localStorage.removeItem(k)); }

  const pub = (u, completo) => completo ? Object.assign({}, u) : { id: u.id, nombre: u.nombre, rol: u.rol, activo: u.activo };
  const claveValida = c => typeof c === 'string' && c.length >= 8 && /[A-Za-z]/.test(c) && /\d/.test(c);

  function filtrar(T, yo, desde) {
    const nuevo = x => !desde || String(x.reemplazadaEn || x.actualizado) > desde;
    const v = n => Object.values(T[n] || {});
    const dir = yo.rol === 'directora';
    const regs = v('Registros').filter(r => dir || r.confidencial !== 'SI');
    const idsR = new Set(regs.map(r => r.id));
    return {
      Usuarios: v('Usuarios').map(u => pub(u, dir || u.id === yo.id)),
      Registros: regs.filter(nuevo),
      Versiones: dir ? v('Versiones').filter(nuevo) : [],
      Adjuntos: v('Adjuntos').filter(a => nuevo(a) && idsR.has(a.padreId)),
      Pendientes: v('Pendientes').filter(p => nuevo(p) && (dir || p.confidencial !== 'SI')),
      Directorio: v('Directorio').filter(nuevo),
      Agenda: dir ? v('Agenda').filter(nuevo) : [],
      Indicaciones: [], Acuses: [], Planeaciones: [], Revisiones: []
    };
  }

  async function atender(accion, req) {
    await espera(200);
    const T = cargar();
    if (accion === 'login') {
      const u = Object.values(T.Usuarios).find(x => x.usuario === req.usuario && x.activo === 'SI');
      if (!u || req.pin !== (T._claves[u.id] || CLAVE_DEMO)) return { ok: false, error: 'Usuario o contraseña incorrectos. (Demo: ' + CLAVE_DEMO + ')' };
      if (!(req.dispositivo && T._equipos[req.dispositivo] === u.id)) {
        const codigo = String(Math.floor(100000 + Math.random() * 900000));
        codigos[u.usuario] = { codigo, uid: u.id };
        return { ok: false, requiereCodigo: true, destino: u.usuario.slice(0, 2) + '•••@example.com', demoCodigo: codigo };
      }
      return sesion(u);
    }
    if (accion === 'verificarCodigo') {
      const c = codigos[req.usuario];
      if (!c || c.codigo !== String(req.codigo).trim()) return { ok: false, error: 'Código incorrecto.' };
      delete codigos[req.usuario];
      const r = sesion(T.Usuarios[c.uid]);
      if (req.confiar) { r.dispositivo = Seg.uuid() + Seg.uuid(); T._equipos[r.dispositivo] = c.uid; guardar(T); }
      return r;
    }
    const yo = T.Usuarios[sesiones[req.token]];
    if (!yo) return { ok: false, error: 'SESION' };
    switch (accion) {
      case 'sincronizar': {
        const resultados = (req.ops || []).map(op => {
          try {
            if (op.entidad === 'Adjuntos' && op.datos.base64) {
              try { localStorage.setItem('bp_demo_f_' + op.datos.id, JSON.stringify({ nombre: op.datos.nombre, mime: op.datos.mime, base64: op.datos.base64 })); }
              catch (e) { throw new Error('En la demostración los archivos deben pesar menos de 2 MB.'); }
            }
            aplicarOp(T, op, yo, true);
            return { opId: op.opId, ok: true };
          } catch (e) { return { opId: op.opId, ok: false, error: e.message }; }
        });
        guardar(T);
        const r = { ok: true, resultados, datos: filtrar(T, yo, req.desde), hasta: ahoraIso(), plantel };
        if (T._logo && req.logoVersion !== T._logo.version) r.logo = T._logo;
        return r;
      }
      case 'salir': delete sesiones[req.token]; return { ok: true };
      case 'cambiarPin':
        if (req.pinActual !== (T._claves[yo.id] || CLAVE_DEMO)) return { ok: false, error: 'La contraseña actual no es correcta.' };
        if (!claveValida(req.pinNuevo)) return { ok: false, error: 'La contraseña nueva debe tener 8 caracteres o más, con letras y números.' };
        T._claves[yo.id] = req.pinNuevo; guardar(T); return { ok: true };
      case 'descargarArchivo': {
        const f = localStorage.getItem('bp_demo_f_' + req.id);
        return f ? Object.assign({ ok: true }, JSON.parse(f)) : { ok: false, error: 'Archivo no disponible en la demostración.' };
      }
      case 'crearUsuario': {
        if (yo.rol !== 'directora') return { ok: false, error: 'Tu rol no permite esta acción.' };
        const d = req.datos;
        if (Object.values(T.Usuarios).some(x => x.usuario === d.usuario)) return { ok: false, error: 'Ese usuario ya existe.' };
        if (!claveValida(d.pin)) return { ok: false, error: 'La contraseña debe tener 8 caracteres o más, con letras y números.' };
        const id = 'u-' + Seg.uuid().slice(0, 8);
        T.Usuarios[id] = { id, usuario: d.usuario, nombre: d.nombre, rol: d.rol, correo: d.correo || '', activo: 'SI', actualizado: ahoraIso() };
        T._claves[id] = d.pin; guardar(T); return { ok: true, usuario: T.Usuarios[id] };
      }
      case 'actualizarUsuario': {
        if (yo.rol !== 'directora') return { ok: false, error: 'Tu rol no permite esta acción.' };
        const u = T.Usuarios[req.datos.id];
        if (!u) return { ok: false, error: 'Usuario no encontrado.' };
        if (u.id === yo.id && req.datos.activo === 'NO') return { ok: false, error: 'No puedes desactivarte.' };
        Object.assign(u, req.datos, { actualizado: ahoraIso() }); guardar(T); return { ok: true };
      }
      case 'restablecerPin':
        if (!claveValida(req.datos.pin)) return { ok: false, error: 'La contraseña debe tener 8 caracteres o más, con letras y números.' };
        T._claves[req.datos.id] = req.datos.pin; guardar(T); return { ok: true };
      case 'revocarEquipos':
        Object.keys(T._equipos).forEach(k => { if (T._equipos[k] === yo.id) delete T._equipos[k]; });
        guardar(T); return { ok: true };
      case 'leerConfiguracion':
        return Object.assign({ ok: true }, T._config || { calendarioPersonal: 'laura.mendez@example.com', correosCodigo: '' });
      case 'configurar':
        T._config = Object.assign(T._config || { calendarioPersonal: '', correosCodigo: '' }, req.datos); guardar(T);
        return Object.assign({ ok: true }, T._config);
      case 'generarExpediente':
        return { ok: false, error: 'En la demostración el expediente se genera como vista previa para imprimir.' };
      case 'subirLogo': {
        if (!/^data:image\/(png|jpeg|webp);base64,/.test(req.dataUrl || '')) return { ok: false, error: 'El logo debe ser una imagen PNG, JPG o WEBP.' };
        const l = { id: 'l-' + Seg.uuid().slice(0, 8), nombre: req.nombre || 'logo', dataUrl: req.dataUrl };
        T._logos = (T._logos || []).concat([l]).slice(-6);
        T._logo = { version: String(Date.now()), dataUrl: l.dataUrl, id: l.id };
        guardar(T); return { ok: true, logo: T._logo };
      }
      case 'subirImagenAgenda': {
        const id = 'img-' + (req.mes === '*' ? 'todos' : req.mes);
        T._imgs = T._imgs || {};
        if (req.quitar) delete T._imgs[id]; else T._imgs[id] = req.dataUrl;
        T.Agenda[id] = { id, mes: req.mes === '*' ? '0000-00' : req.mes, area: 'imagen', texto: req.quitar ? '' : 'demo', fecha: '', hecho: 'NO', origen: 'propia', oculto: req.quitar ? 'SI' : 'NO', creadoPor: yo.id, actualizado: ahoraIso() };
        guardar(T);
        return { ok: true, id };
      }
      case 'imagenAgenda':
        return (T._imgs || {})[req.id] ? { ok: true, dataUrl: T._imgs[req.id] } : { ok: false, error: 'Imagen no disponible.' };
      case 'listarLogos': return { ok: true, logos: T._logos || [], activo: T._logo ? T._logo.id : '' };
      case 'usarLogo': {
        const l = (T._logos || []).find(x => x.id === req.id);
        if (!l) return { ok: false, error: 'Logo no encontrado.' };
        T._logo = { version: String(Date.now()), dataUrl: l.dataUrl, id: l.id }; guardar(T); return { ok: true, logo: T._logo };
      }
      default:
        return { ok: false, error: 'Acción no disponible en la demostración.' };
    }
  }

  function sesion(u) {
    const token = Seg.uuid() + Seg.uuid();
    sesiones[token] = u.id;
    return { ok: true, token, usuario: pub(u, true), plantel, debeCambiarPin: false };
  }

  function logo() { try { const T = JSON.parse(localStorage.getItem(LLAVE) || 'null'); return T && T._logo ? T._logo : null; } catch (e) { return null; } }

  return { plantel, atender, reiniciar, logo, CLAVE: CLAVE_DEMO };
})();
