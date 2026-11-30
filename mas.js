/* Bitácora del plantel – página "Más".
 * No guarda ni descifra datos por su cuenta: todo lo pide a la página principal.
 * Si la página principal se cierra o se bloquea, esta queda inactiva. */
'use strict';

const canal = 'BroadcastChannel' in window ? new BroadcastChannel(CANAL) : null;
let estado = null;
let ultimoLatido = 0;
let seccion = 'directorio';
let config = null;
let logosGuardados = null;
const esperando = {};

function pedir(tipo, extra) {
  return new Promise((res, rej) => {
    if (!canal) return rej(new Error('Este navegador no permite abrir "Más" en otra ventana.'));
    const id = Seg.uuid();
    esperando[id] = { res, rej };
    canal.postMessage(Object.assign({ tipo, pide: id }, extra || {}));
    setTimeout(() => { if (esperando[id]) { delete esperando[id]; rej(new Error('La página principal no respondió.')); } }, 60000);
  });
}

if (canal) {
  canal.onmessage = ({ data }) => {
    if (data.re && esperando[data.re]) {
      const p = esperando[data.re];
      delete esperando[data.re];
      if (data.error === 'BLOQUEADA') { inactiva(); return p.rej(new Error('La bitácora está bloqueada.')); }
      if (data.error) return p.rej(new Error(data.error));
      if (data.estado) { estado = data.estado; ultimoLatido = Date.now(); }
      return p.res(data);
    }
    if (data.tipo === 'latido') ultimoLatido = Date.now();
    if (data.tipo === 'estado') { estado = data.estado; ultimoLatido = Date.now(); if (!editando()) pintar(); }
    if (data.tipo === 'cerrar') inactiva(true);
  };
}

function inactiva(cerrar) {
  estado = null;
  document.body.innerHTML = `<main class="acceso"><div class="acceso-caja">${logoHtml()}<h1>Ventana inactiva</h1>
    <p class="saludo">La página principal se cerró o se bloqueó. Por seguridad, esta ventana ya no muestra información.</p>
    <button class="btn primario grande" id="cerrar-ventana">Cerrar esta ventana</button></div></main>`;
  $('#cerrar-ventana').addEventListener('click', () => window.close());
  if (cerrar) setTimeout(() => window.close(), 300);
}

setInterval(() => { if (estado && Date.now() - ultimoLatido > 12000) inactiva(false); }, 3000);
['click', 'keydown', 'input'].forEach(ev => document.addEventListener(ev, () => { if (canal && estado) canal.postMessage({ tipo: 'actividad' }); }, { passive: true }));

function editando() {
  const a = document.activeElement;
  return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName);
}

const yo = () => (estado && estado.perfil) || {};
const dir = () => yo().rol === 'directora';
const lista = n => Object.values((estado && estado.t[n]) || {});

const SECCIONES = {
  directorio: 'Directorio',
  plantel: 'Logo',
  personal: 'Personal',
  seguridad: 'Seguridad',
  datos: 'Datos y respaldo',
  ayuda: 'Ayuda'
};

function pintar() {
  if (!estado) return;
  const pl = estado.plantel || {};
  const secs = Object.entries(SECCIONES).filter(([k]) => !['personal', 'plantel'].includes(k) || dir());
  document.body.innerHTML = `<div class="pagina-mas">
    <header class="mas-cab">${logoHtml()}<div><h1>Más</h1><p>${esc(pl.nombre || '')} · ${esc(yo().nombre)}</p></div></header>
    <nav class="pestanas" aria-label="Secciones">${secs.map(([k, t]) => `<button data-seccion="${k}" class="${k === seccion ? 'activa' : ''}">${t}</button>`).join('')}</nav>
    <main class="mas-cuerpo">${RENDER[seccion]()}</main>
  </div>`;
  if (seccion === 'seguridad' && dir() && !config) cargarConfig();
  if (seccion === 'plantel' && dir() && !logosGuardados) cargarLogos();
}

const RENDER = {};

RENDER.directorio = () => {
  const c = lista('Directorio').sort((a, b) => a.nombre.localeCompare(b.nombre));
  const form = (x) => `<form data-form="contacto" data-id="${esc(x.id || '')}" class="pila">
      <div class="fila"><label>Nombre<input name="nombre" required maxlength="150" value="${esc(x.nombre || '')}"></label>
      <label>Grupo<select name="grupo">${opciones(GRUPOS.map(g => [g, g]), x.grupo || 'Autoridades')}</select></label></div>
      <div class="fila"><label>Cargo<input name="cargo" maxlength="150" value="${esc(x.cargo || '')}"></label><label>Área o sala<input name="area" maxlength="150" value="${esc(x.area || '')}"></label></div>
      <div class="fila"><label>Teléfono<input name="telefono" type="tel" maxlength="40" value="${esc(x.telefono || '')}"></label><label>Correo<input name="correo" type="email" maxlength="120" value="${esc(x.correo || '')}"></label></div>
      ${x.id ? `<label class="casilla"><input type="checkbox" name="activo" value="SI"${x.activo !== 'NO' ? ' checked' : ''}> Activo</label>` : ''}
      <button class="btn primario">Guardar</button></form>`;
  return `<p class="nota">Las personas que agregues aquí aparecen como botones al registrar una llamada.</p>
    <details class="caja"><summary>+ Agregar persona</summary>${form({})}</details>
    ${GRUPOS.map(g => { const l = c.filter(x => (x.grupo || 'Otros') === g); return l.length ? `<section class="bloque"><h3>${esc(g)}</h3>${l.map(x => `
      <details class="caja contacto"><summary><b>${esc(x.nombre)}</b> <small>${esc([x.cargo, x.correo].filter(Boolean).join(' · '))}</small>${x.activo === 'NO' ? chip('Inactivo', 'gris') : ''}</summary>${form(x)}</details>`).join('')}</section>` : ''; }).join('')}`;
};

RENDER.plantel = () => `<section class="bloque"><h3>Logo actual</h3><div class="logo-actual">${logoHtml()}</div>
    <p class="nota">Aparece en la pantalla de entrada, en el inicio y en esta página, en todos los equipos del plantel.</p></section>
  <section class="bloque"><h3>Propuestas incluidas</h3><div class="galeria">${LOGOS_INCLUIDOS.map(([src, t]) => `<figure><img src="${src}" alt="${esc(t)}"><figcaption>${esc(t)}</figcaption>
    <button class="btn chico" data-accion="usar-incluido" data-src="${src}" data-nombre="${esc(t)}">Usar este</button></figure>`).join('')}</div></section>
  <section class="bloque"><h3>Subir otro logo</h3>
    <form data-form="logo" class="en-linea"><input type="file" name="archivo" accept="image/png,image/jpeg,image/webp" required><button class="btn primario">Subir y usar</button></form>
    <p class="nota">PNG o JPG. Se ajusta solo a un tamaño ligero.</p></section>
  ${logosGuardados && logosGuardados.logos.length ? `<section class="bloque"><h3>Logos guardados</h3><div class="galeria">${logosGuardados.logos.map(l => `<figure><img src="${esc(l.dataUrl)}" alt="${esc(l.nombre)}"><figcaption>${esc(l.nombre)}${l.id === logosGuardados.activo ? ' · en uso' : ''}</figcaption>
    ${l.id === logosGuardados.activo ? '' : `<button class="btn chico" data-accion="usar-guardado" data-id="${esc(l.id)}">Usar este</button>`}</figure>`).join('')}</div></section>` : ''}`;

async function cargarLogos() {
  try { logosGuardados = (await pedir('servidor', { accion: 'listarLogos' })).resultado; } catch (e) { logosGuardados = { logos: [], activo: '' }; }
  if (!editando()) pintar();
}
async function aplicarLogo(r) { guardarLogo(r.resultado.logo); logosGuardados = null; aviso('Logo actualizado.'); pintar(); }

RENDER.personal = () => {
  const u = lista('Usuarios').sort((a, b) => a.nombre.localeCompare(b.nombre));
  return `<p class="nota">Por ahora la bitácora la usan la directora y, si lo decide, una persona de apoyo. Cada quien entra con su usuario y contraseña.</p>
    <details class="caja"><summary>+ Nuevo usuario</summary>
      <form data-form="usuario" class="pila">
        <div class="fila"><label>Nombre<input name="nombre" required maxlength="120"></label><label>Usuario<input name="usuario" required pattern="[a-z0-9._\\-]{3,30}" autocapitalize="none" placeholder="minúsculas, sin espacios"></label></div>
        <div class="fila"><label>Rol<select name="rol">${opciones([['capturista', 'Apoyo administrativo'], ['directora', 'Directora']], 'capturista')}</select></label><label>Correo (recibe el código)<input name="correo" type="email" required></label></div>
        <label>Contraseña inicial<input name="pin" required minlength="8"></label>
        <button class="btn primario">Crear</button>
      </form></details>
    <ul class="lista-simple">${u.map(x => `<li><div><b>${esc(x.nombre)}</b><small>${esc(x.usuario || '')} · ${esc(ROL[x.rol] || x.rol)}${x.correo ? ' · ' + esc(x.correo) : ''}</small>
      ${x.activo === 'NO' ? chip('Inactivo', 'gris') : ''}</div>
      ${x.id !== yo().id ? `<div class="botones"><button class="btn chico" data-accion="usuario-activo" data-id="${esc(x.id)}" data-activo="${x.activo === 'NO' ? 'SI' : 'NO'}">${x.activo === 'NO' ? 'Activar' : 'Desactivar'}</button>
        <details><summary>Nueva contraseña</summary><form data-form="reset" data-id="${esc(x.id)}" class="en-linea"><input name="pin" minlength="8" required placeholder="Contraseña temporal"><button class="btn chico">Guardar</button></form></details></div>` : ''}</li>`).join('')}</ul>`;
};

RENDER.seguridad = () => {
  const e = estado.equipo || {};
  return `<section class="bloque"><h3>Mi contraseña</h3>
      <details class="caja"><summary>Cambiar contraseña</summary>
        <form data-form="clave" class="pila">
          <label>Contraseña actual<input name="actual" type="password" required autocomplete="current-password"></label>
          <label>Contraseña nueva<input name="nueva" type="password" minlength="8" required autocomplete="new-password"></label>
          <label>Repite la nueva<input name="repite" type="password" minlength="8" required autocomplete="new-password"></label>
          <button class="btn primario">Guardar</button>
        </form></details></section>
    <section class="bloque"><h3>Este equipo</h3>
      <ul class="lista-simple">
        <li><div><b>Equipo de confianza</b><small>${e.confianza ? 'Sí: no pide código al entrar.' : 'No: pide un código por correo en cada ingreso.'}</small></div></li>
        <li><div><b>Entrar con huella</b><small>${e.huella ? 'Activada en este equipo.' : estado.movil ? 'Se ofrece al entrar desde tu celular de confianza.' : 'Solo disponible en celular.'}</small></div>
          ${e.huella ? '<button class="btn chico" data-accion="quitar-huella">Desactivar</button>' : ''}</li>
      </ul>
      <button class="btn peligro" data-accion="revocar">Cerrar sesión en todos mis equipos de confianza</button>
      <p class="nota">Úsalo si pierdes tu celular o usaste una PC ajena: todos volverán a pedir código.</p></section>
    ${dir() ? `<section class="bloque"><h3>Calendario y código de acceso</h3>
      <form data-form="config" class="pila">
        <label>Mi correo de Google para el calendario<input name="calendarioPersonal" type="email" value="${esc(config ? config.calendarioPersonal : '')}" placeholder="tu.correo@gmail.com"></label>
        <p class="nota">Los recordatorios llegan a ese calendario como invitación. Si compartes tu calendario con la cuenta del CAI con permiso de "Hacer cambios en eventos", se escriben directo.</p>
        <label>Otro correo que también recibe el código (opcional)<input name="correosCodigo" value="${esc(config ? config.correosCodigo : '')}" placeholder="correo@dominio"></label>
        <p class="nota">Cuidado: quien reciba el código, junto con tu contraseña, podría entrar. Agrega solo un correo tuyo.</p>
        <button class="btn primario">Guardar</button>
      </form></section>` : ''}`;
};

RENDER.datos = () => {
  const est = { ok: 'Todo guardado en el servidor', pendiente: 'Hay cambios por enviar', sinred: 'Sin internet', error: 'Error al enviar' }[estado.estado] || estado.estado;
  return `<ul class="lista-simple">
      <li><div><b>Estado</b><small>${esc(est)}</small></div><button class="btn chico" data-accion="sincronizar">Enviar ahora</button></li>
      <li><div><b>Por enviar</b><small>${estado.cola}</small></div></li>
      <li><div><b>Última vez</b><small>${esc(estado.ultimaSync ? fmtFH(estado.ultimaSync) : 'nunca')}</small></div></li>
      ${estado.ultimoError ? `<li><div><b>Último error</b><small>${esc(estado.ultimoError)}</small></div></li>` : ''}
    </ul>
    ${estado.errores && estado.errores.length ? `<details class="caja"><summary>${estado.errores.length} cambio(s) rechazados</summary><ul>${estado.errores.map(e => `<li>${esc(fmtFH(e.fecha))} · ${esc(e.resumen)}: ${esc(e.error)}</li>`).join('')}</ul><button class="btn chico" data-accion="limpiar-errores">Descartar</button></details>` : ''}
    <section class="bloque"><h3>Respaldo de este equipo</h3>
      <p class="nota">Descarga una copia cifrada de lo guardado en este equipo. Solo se abre con tu contraseña.</p>
      <button class="btn" data-accion="exportar">Descargar respaldo cifrado</button></section>`;
};

RENDER.ayuda = () => `<section class="bloque ayuda">
    <h3>Registrar una llamada</h3><p>Toca <b>Registrar llamada</b>, elige quién llamó, dicta o escribe qué te pidió y para cuándo. Al guardar, la app te ofrece enviar la confirmación por correo.</p>
    <h3>Mis pendientes</h3><p>Marca el círculo cuando termines algo. Con <b>+ Nuevo recordatorio</b> eliges fecha, hora y aviso; aparece en tu calendario de Google.</p>
    <h3>Seguimiento</h3><p>Ahí está todo en orden por fecha: llamadas, correos, oficios, minutas e instrucciones. Puedes editar o borrar; la app guarda la versión anterior y lo borrado va a la papelera.</p>
    <h3>Expedientes</h3><p>En Seguimiento › <b>Crear expediente</b>, elige persona, tema o fechas y luego <b>Ver e imprimir</b>.</p>
    <h3>Sin internet</h3><p>Puedes registrar igual. Abajo verás "por enviar"; se envía solo cuando vuelve la conexión.</p>
    <p class="nota">Versión ${VERSION_APP}${estado.demo ? ' · demostración' : ''}</p></section>`;

/* ─────────── Formularios y botones ─────────── */
const FORMS = {
  async contacto(f, fd) {
    const id = f.dataset.id || Seg.uuid();
    await pedir('accion', { entidad: 'Directorio', op: f.dataset.id ? 'actualizar' : 'crear', datos: {
      id, nombre: String(fd.get('nombre')).trim(), grupo: fd.get('grupo'), cargo: String(fd.get('cargo')).trim(), area: String(fd.get('area')).trim(),
      telefono: String(fd.get('telefono')).trim(), correo: String(fd.get('correo')).trim(), activo: !f.dataset.id || fd.get('activo') === 'SI' ? 'SI' : 'NO'
    } });
    aviso('Guardado.');
  },
  async usuario(f, fd) {
    await pedir('servidor', { accion: 'crearUsuario', cuerpo: { datos: { nombre: String(fd.get('nombre')).trim(), usuario: String(fd.get('usuario')).trim().toLowerCase(), rol: fd.get('rol'), correo: String(fd.get('correo')).trim(), pin: fd.get('pin') } } });
    await pedir('sincronizar');
    aviso('Usuario creado. Entrégale su usuario y contraseña en persona.');
  },
  async reset(f, fd) {
    await pedir('servidor', { accion: 'restablecerPin', cuerpo: { datos: { id: f.dataset.id, pin: fd.get('pin') } } });
    aviso('Contraseña temporal guardada. Deberá cambiarla al entrar.');
  },
  async clave(f, fd) {
    if (fd.get('nueva') !== fd.get('repite')) throw new Error('Las contraseñas nuevas no coinciden.');
    await pedir('cambiarClave', { actual: fd.get('actual'), nueva: fd.get('nueva') });
    f.reset();
    aviso('Contraseña actualizada.');
  },
  async logo(f) {
    const file = f.querySelector('[name=archivo]').files[0];
    if (!file || !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Elige una imagen PNG, JPG o WEBP.');
    const url = URL.createObjectURL(file);
    try {
      const dataUrl = await reducirImagen(url, file.type);
      await aplicarLogo(await pedir('servidor', { accion: 'subirLogo', cuerpo: { dataUrl, nombre: file.name.replace(/\.[^.]+$/, '') } }));
    } finally { URL.revokeObjectURL(url); }
  },
  async config(f, fd) {
    const r = await pedir('servidor', { accion: 'configurar', cuerpo: { datos: { calendarioPersonal: String(fd.get('calendarioPersonal')).trim(), correosCodigo: String(fd.get('correosCodigo')).trim() } } });
    config = r.resultado;
    aviso('Configuración guardada.');
  }
};

async function cargarConfig() {
  try { config = (await pedir('servidor', { accion: 'leerConfiguracion' })).resultado; if (!editando()) pintar(); } catch (e) { config = { calendarioPersonal: '', correosCodigo: '' }; }
}

const ACCIONES = {
  async sincronizar() { await pedir('sincronizar'); aviso('Listo.'); },
  async 'usar-incluido'(el) {
    const dataUrl = await reducirImagen(el.dataset.src, 'image/jpeg');
    await aplicarLogo(await pedir('servidor', { accion: 'subirLogo', cuerpo: { dataUrl, nombre: el.dataset.nombre } }));
  },
  async 'usar-guardado'(el) { await aplicarLogo(await pedir('servidor', { accion: 'usarLogo', cuerpo: { id: el.dataset.id } })); },
  async 'limpiar-errores'() { await pedir('limpiarErrores'); },
  async 'usuario-activo'(el) {
    await pedir('servidor', { accion: 'actualizarUsuario', cuerpo: { datos: { id: el.dataset.id, activo: el.dataset.activo } } });
    await pedir('sincronizar');
  },
  async 'quitar-huella'() { await pedir('desactivarHuella'); aviso('Huella desactivada en este equipo.'); },
  async revocar(el) {
    if (el.dataset.confirmado !== '1') { el.dataset.confirmado = '1'; el.textContent = 'Toca otra vez para confirmar'; return; }
    await pedir('revocar');
    aviso('Listo: todos tus equipos pedirán código la próxima vez.');
  },
  async exportar() {
    const r = await pedir('exportar');
    const url = URL.createObjectURL(new Blob([JSON.stringify(r.respaldo)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `respaldo-bitacora-${yo().usuario}-${hoy()}.json`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
};

document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  const bs = $$('button', f);
  bs.forEach(b => { b.disabled = true; });
  try { await FORMS[f.dataset.form](f, new FormData(f)); document.activeElement && document.activeElement.blur(); pintar(); }
  catch (err) { aviso(err.message, 'error'); }
  finally { bs.forEach(b => { b.disabled = false; }); }
});

document.addEventListener('click', async e => {
  const s = e.target.closest('[data-seccion]');
  if (s) { seccion = s.dataset.seccion; pintar(); return; }
  const el = e.target.closest('[data-accion]');
  if (!el || !ACCIONES[el.dataset.accion]) return;
  e.preventDefault();
  try { await ACCIONES[el.dataset.accion](el); } catch (err) { aviso(err.message, 'error'); }
});

(async function iniciar() {
  document.body.innerHTML = `<main class="acceso"><div class="acceso-caja">${logoHtml()}<p class="saludo">Conectando con la página principal…</p></div></main>`;
  try { await pedir('hola'); pintar(); }
  catch (e) { inactiva(false); }
})();
