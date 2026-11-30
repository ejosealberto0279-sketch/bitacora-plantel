/* Bitácora del plantel – página principal (CAI 18) */
'use strict';

const BLOQUEO_MIN = 15;
const MAX_MB = 8;
const ui = { ultimaActividad: Date.now(), equipo: { confianza: false, huella: false }, filtros: { ver: 'vigentes' }, exp: {} };

/* ─────────── Atajos de datos ─────────── */
const yo = () => Datos.S.perfil || {};
const es = (...r) => r.includes(yo().rol);
const nombreUsuario = id => { if (id === 'sistema') return 'Gmail (automático)'; const u = Datos.obtener('Usuarios', id); return u ? u.nombre : '—'; };
const contacto = id => Datos.obtener('Directorio', id);
const interlocutor = r => { const c = contacto(r.interlocutorId); return c ? c.nombre + (c.cargo ? ' · ' + c.cargo : '') : (r.interlocutorTexto || ''); };
const borradorDe = r => Datos.lista('Registros').find(x => x.relacionadoId === r.id && x.estado === 'borrador');
const sinConfirmar = r => ['llamada', 'visita', 'reunion', 'mensaje'].includes(r.tipo) && r.direccion !== 'enviado' && r.indicaciones && !r.confirmacionId && r.estado !== 'papelera';
const adjuntosDe = id => Datos.lista('Adjuntos').filter(a => a.padreId === id);
const temas = () => [...new Set(Datos.lista('Registros').map(r => r.tema).filter(Boolean))].sort();
const misPendientes = () => Datos.lista('Pendientes').filter(p => p.responsableId === yo().id || p.creadoPor === yo().id);
const contactos = () => Datos.lista('Directorio').filter(c => c.activo !== 'NO').sort((a, b) => a.nombre.localeCompare(b.nombre));

function frecuentes(n) {
  const uso = {};
  Datos.lista('Registros').forEach(r => { if (r.interlocutorId) uso[r.interlocutorId] = (uso[r.interlocutorId] || 0) + (r.tipo === 'llamada' ? 3 : 1); });
  return contactos().sort((a, b) => (uso[b.id] || 0) - (uso[a.id] || 0) || (a.grupo === 'Autoridades' ? -1 : 1)).slice(0, n);
}

function selectPersonas(nombre, valor, vacio) {
  const porGrupo = {};
  contactos().forEach(c => { (porGrupo[c.grupo || 'Otros'] = porGrupo[c.grupo || 'Otros'] || []).push(c); });
  return `<select name="${nombre}"><option value="">${esc(vacio || 'Elegir…')}</option>${GRUPOS.filter(g => porGrupo[g]).map(g =>
    `<optgroup label="${esc(g)}">${porGrupo[g].map(c => `<option value="${esc(c.id)}"${c.id === valor ? ' selected' : ''}>${esc(c.nombre + (c.cargo ? ' · ' + c.cargo : ''))}</option>`).join('')}</optgroup>`).join('')}</select>`;
}

/* ─────────── Pantallas de acceso ─────────── */
function pantalla(html) { Modal.pila = []; $('#raiz').innerHTML = html; }

function pantallaConectar() {
  pantalla(`<main class="acceso"><div class="acceso-caja">
    ${logoHtml()}<h1>Bitácora del plantel</h1>
    <form data-form="conectar" class="pila">
      <label>Dirección del servidor del plantel<input name="url" type="url" inputmode="url" placeholder="https://script.google.com/macros/s/…/exec" required autocomplete="off"></label>
      <button class="btn primario grande">Conectar</button>
    </form>
    <button class="btn ancho" data-accion="demo">Probar la demostración</button>
    <p class="nota">¿No tienes la dirección? Se obtiene al instalar el servidor del plantel (guía, sección A, paso 7). Mientras tanto, prueba la demostración: usa datos ficticios.</p>
  </div></main>`);
}

async function pantallaEntrar(usuarioPrevio) {
  const api = localStorage.getItem('bp_api');
  const plantel = localStorage.getItem('bp_plantel') || 'Bitácora del plantel';
  const cuenta = Boveda.cuentas().find(c => c.apiUrl === api && (!usuarioPrevio || c.usuario === usuarioPrevio));
  const usuario = usuarioPrevio || (cuenta && cuenta.usuario) || '';
  const huella = usuario && await Datos.cuentaConHuella(api, usuario) && await Huella.disponible();
  pantalla(`<main class="acceso"><div class="acceso-caja">
    ${logoHtml()}<h1>${esc(plantel)}</h1>
    ${cuenta ? `<p class="saludo">Hola, ${esc(cuenta.nombre)}</p>` : ''}
    ${huella ? `<button class="btn primario grande ancho con-icono" data-accion="entrar-huella" data-usuario="${esc(usuario)}">${ICONO.huella}Entrar con huella</button>
      <details class="otra-forma"><summary>Usar contraseña</summary>` : ''}
    <form data-form="entrar" class="pila">
      <label${cuenta ? ' hidden' : ''}>Usuario<input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required value="${esc(usuario)}"></label>
      <label>Contraseña<input name="clave" type="password" autocomplete="current-password" required minlength="8"></label>
      <button class="btn ${huella ? '' : 'primario'} grande">Entrar</button>
    </form>
    ${huella ? '</details>' : ''}
    ${cuenta ? `<button class="enlace" data-accion="otra-cuenta">¿No eres ${esc(cuenta.nombre.split(' ').slice(0, 2).join(' '))}?</button>` : ''}
    ${api === 'demo' ? `<p class="nota demo">Demostración · usuario <b>directora</b> · contraseña <b>${Demo.CLAVE}</b></p>` : ''}
    <button class="enlace tenue" data-accion="cambiar-plantel">Cambiar de plantel</button>
  </div></main>`);
  if (!huella) { const c = cuenta ? $('[name=clave]') : $('[name=usuario]'); if (c && !esMovil()) c.focus(); }
}

function pantallaCodigo(r) {
  const movil = esMovil();
  pantalla(`<main class="acceso"><div class="acceso-caja">
    ${logoHtml()}<h1>Revisa tu correo</h1>
    <p class="saludo">Te enviamos un código de 6 números a <b>${esc(r.destino)}</b>.</p>
    <form data-form="codigo" class="pila">
      <label>Código<input name="codigo" inputmode="numeric" autocomplete="one-time-code" pattern="\\d{6}" maxlength="6" required class="campo-codigo"></label>
      <label class="casilla"><input type="checkbox" name="confiar" value="1"${movil ? ' checked' : ''}> ${movil ? 'Recordar este celular (después podrás entrar con tu huella)' : 'Confiar en esta PC por 30 días (no lo marques en una PC compartida)'}</label>
      <button class="btn primario grande">Entrar</button>
    </form>
    ${r.demoCodigo ? `<p class="nota demo">Demostración: tu código es <b>${esc(r.demoCodigo)}</b></p>` : ''}
    <button class="enlace" data-accion="volver-entrar">Volver</button>
  </div></main>`);
  if (!movil) $('[name=codigo]').focus();
}

function pantallaClave(forzada) {
  const form = `<form data-form="clave" class="pila" data-forzada="${forzada ? 1 : 0}">
      <label>Contraseña actual<input name="actual" type="password" autocomplete="current-password" required></label>
      <label>Contraseña nueva<input name="nueva" type="password" autocomplete="new-password" minlength="8" required></label>
      <label>Repite la contraseña nueva<input name="repite" type="password" autocomplete="new-password" minlength="8" required></label>
      <p class="nota">Mínimo 8 caracteres, con letras y números. Evita tu nombre o fechas.</p>
      <button class="btn primario grande">Guardar</button>
    </form>`;
  if (!forzada) return form;
  pantalla(`<main class="acceso"><div class="acceso-caja">${logoHtml()}<h1>Crea tu contraseña</h1>
    <p class="saludo">Es tu primer ingreso. Cambia la contraseña que te dieron por una que solo tú conozcas.</p>${form}</div></main>`);
}

/* ─────────── Página de inicio ─────────── */
function abrirInicio() {
  const plantel = (Datos.S.plantel || {}).nombre || 'Bitácora del plantel';
  localStorage.setItem('bp_plantel', plantel);
  const m = plantel.match(/^(.*?)\s*(["“].*["”])$/);
  pantalla(`<div class="inicio">
    <nav class="botonera" aria-label="Acciones principales">
      <button class="boton-principal destacado" data-abrir="llamada">${ICONO.llamada}<span>Registrar llamada</span></button>
      <button class="boton-principal" data-abrir="pendientes">${ICONO.pendientes}<span>Mis pendientes</span><b class="globo" id="globo" hidden></b></button>
      <button class="boton-principal" data-abrir="seguimiento">${ICONO.seguimiento}<span>Seguimiento</span></button>
      <button class="boton-principal" data-accion="mas">${ICONO.mas}<span>Más</span></button>
    </nav>
    <main class="portada${logoPropio() ? ' logo-propio' : ''}">
      ${logoHtml()}
      <h1>${m ? `${esc(m[1])}<span>${esc(m[2])}</span>` : esc(plantel)}</h1>
      <p class="saludo" id="saludo"></p>
      <ul class="resumen" id="resumen"></ul>
      ${es('directora') && typeof VENTANAS.agenda === 'function' ? `<button class="boton-agenda" data-abrir="agenda">${ICONO.agenda}<span>Agenda del ciclo escolar</span></button>` : ''}
    </main>
    <footer class="pie">
      <button class="sync" id="sync" data-accion="sincronizar"></button>
      <button class="enlace tenue" data-accion="bloquear">Bloquear</button>
    </footer>
  </div>
  <div id="capa" class="capa" hidden></div>`);
  actualizarInicio();
  Datos.estadoEquipo().then(e => { ui.equipo = e; difundir(); });
}

function actualizarInicio() {
  if (!$('.inicio')) return;
  const h = hoy();
  const abiertos = misPendientes().filter(p => p.estado !== 'Cerrado');
  const vencidos = abiertos.filter(p => p.fechaLimite && p.fechaLimite < h).length;
  const deHoy = abiertos.filter(p => p.fechaLimite === h).length;
  const sc = Datos.lista('Registros').filter(sinConfirmar).length;
  const hora = new Date().getHours();
  $('#saludo').textContent = `${hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'}, ${(yo().nombre || '').split(' (')[0]}`;
  const items = [];
  if (vencidos) items.push(`<li><button class="alerta" data-abrir="pendientes">${vencidos} pendiente${vencidos > 1 ? 's' : ''} vencido${vencidos > 1 ? 's' : ''}</button></li>`);
  if (deHoy) items.push(`<li><button data-abrir="pendientes">${deHoy} pendiente${deHoy > 1 ? 's' : ''} para hoy</button></li>`);
  if (sc && es('directora')) items.push(`<li><button class="alerta" data-abrir="seguimiento" data-ver="sin">${sc} indicaci${sc > 1 ? 'ones' : 'ón'} sin confirmación escrita</button></li>`);
  if (!items.length) items.push('<li class="tranquilo">Todo al día.</li>');
  $('#resumen').innerHTML = items.join('');
  const g = $('#globo');
  g.hidden = !(vencidos + deHoy);
  g.textContent = vencidos + deHoy;
  pintarSync();
}

function pintarSync() {
  const b = $('#sync');
  if (!b) return;
  const S = Datos.S, n = S.cola.length;
  let clase = 'ok', texto = 'Todo guardado';
  if (S.sincronizando) { clase = 'trabajando'; texto = 'Guardando…'; }
  else if (S.estado === 'sinred') { clase = 'pendiente'; texto = n ? `Sin internet · ${n} por enviar` : 'Sin internet'; }
  else if (S.estado === 'error') { clase = 'error'; texto = 'No se pudo enviar'; }
  else if (n) { clase = 'pendiente'; texto = `${n} por enviar`; }
  b.className = 'sync ' + clase;
  b.textContent = texto;
  b.title = S.ultimoError || (S.ultimaSync ? 'Última vez: ' + fmtFH(S.ultimaSync) : '');
}

/* ─────────── Ventanas flotantes ─────────── */
const Modal = {
  pila: [],
  abrir(nombre, params) { this.pila.push({ nombre, params: params || {} }); history.pushState({ bp: this.pila.length }, ''); this.pintar(true); },
  reemplazar(nombre, params) { this.pila[this.pila.length - 1] = { nombre, params: params || {} }; this.pintar(true); },
  atras() { history.back(); },
  cerrarTodo() { const n = this.pila.length; if (n) history.go(-n); },
  pintar(nueva) {
    const capa = $('#capa');
    if (!capa) return;
    if (!this.pila.length) { capa.hidden = true; capa.innerHTML = ''; document.body.classList.remove('con-ventana'); actualizarInicio(); return; }
    const top = this.pila[this.pila.length - 1];
    const v = VENTANAS[top.nombre](top.params);
    const scroll = !nueva && $('.ventana-cuerpo') ? $('.ventana-cuerpo').scrollTop : 0;
    capa.innerHTML = `<div class="ventana ${v.ancha ? 'ancha' : ''}" role="dialog" aria-modal="true" aria-labelledby="titulo-ventana">
      <header class="ventana-cab">
        ${this.pila.length > 1 ? `<button class="icono-b" data-accion="atras" aria-label="Regresar">${ICONO.atras}</button>` : '<span class="icono-b hueco"></span>'}
        <h2 id="titulo-ventana">${esc(v.titulo)}</h2>
        <button class="icono-b" data-accion="cerrar-ventanas" aria-label="Cerrar">${ICONO.cerrar}</button>
      </header>
      <div class="ventana-cuerpo">${v.cuerpo}</div>
    </div>`;
    capa.hidden = false;
    document.body.classList.add('con-ventana');
    $('.ventana-cuerpo').scrollTop = scroll;
    if (v.despues) v.despues();
  },
  repintar() { if (this.pila.length && !editando()) this.pintar(false); else if (!this.pila.length) actualizarInicio(); }
};
window.addEventListener('popstate', () => {
  const n = (history.state && history.state.bp) || 0;
  if (n < Modal.pila.length) { Modal.pila.length = n; Modal.pintar(true); }
});

function editando() {
  const a = document.activeElement;
  if (a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && !a.dataset.filtro && $('#capa') && $('#capa').contains(a)) return true;
  return !!$('#capa form[data-form] textarea:not(:placeholder-shown), #capa .dictado .activo');
}

const Reconocimiento = window.SpeechRecognition || window.webkitSpeechRecognition;
function campoDictado(nombre, valor, filas, placeholder, requerido) {
  return `<div class="dictado"><textarea name="${nombre}" rows="${filas || 3}" placeholder="${esc(placeholder || '')}"${requerido ? ' required' : ''} maxlength="5000">${esc(valor || '')}</textarea>
    ${Reconocimiento ? `<button type="button" class="micro" data-accion="dictar" aria-label="Dictar con la voz">${ICONO.micro}<span>Dictar</span></button>` : '<small class="pista">Para dictar, toca el micrófono de tu teclado.</small>'}</div>`;
}

const VENTANAS = {};

/* 2.1 Registrar llamada: tres preguntas */
VENTANAS.llamada = () => {
  const fr = frecuentes(5);
  const resto = contactos().filter(c => !fr.includes(c));
  const viernes = (() => { const d = new Date(); const n = (5 - d.getDay() + 7) % 7; return n; })();
  return {
    titulo: 'Registrar llamada',
    cuerpo: `<form data-form="llamada" class="pila">
      <fieldset class="pregunta"><legend><span class="num">1</span>¿Quién llamó?</legend>
        <div class="opciones-chip">
          ${fr.map(c => `<label class="opcion"><input type="radio" name="quien" value="${esc(c.id)}" required><span><b>${esc(c.nombre)}</b><small>${esc(c.cargo || c.grupo || '')}</small></span></label>`).join('')}
          <label class="opcion"><input type="radio" name="quien" value="otro" required><span><b>Otra persona</b><small>Escribir nombre</small></span></label>
        </div>
        <div class="pila" data-si="quien=otro" hidden>
          <input name="otroNombre" maxlength="200" placeholder="Nombre y cargo">
          ${resto.length ? selectPersonas('otroContacto', '', 'o elígela del directorio') : ''}
        </div>
      </fieldset>
      <fieldset class="pregunta"><legend><span class="num">2</span>¿Qué te pidió?</legend>
        ${campoDictado('que', '', 4, 'Escribe o dicta lo que te indicaron', true)}
      </fieldset>
      <fieldset class="pregunta"><legend><span class="num">3</span>¿Para cuándo?</legend>
        <div class="opciones-chip compactas">
          ${[['hoy', 'Hoy'], ['manana', 'Mañana'], ['semana', viernes ? 'Este viernes' : 'Hoy viernes'], ['otra', 'Otra fecha'], ['sin', 'Sin fecha']].map(([v, t], i) =>
            `<label class="opcion"><input type="radio" name="cuando" value="${v}"${i === 0 ? ' checked' : ''}><span><b>${t}</b></span></label>`).join('')}
        </div>
        <input type="date" name="otraFecha" data-si="cuando=otra" hidden min="${hoy()}">
      </fieldset>
      <details class="mas-opciones"><summary>Más opciones</summary>
        <div class="pila">
          <div class="fila">
            <label>Fecha y hora de la llamada<input type="datetime-local" name="fechaEvento" value="${ahoraLocalInput()}"></label>
            <label>¿Quién llamó a quién?<select name="direccion">${opciones([['recibido', 'Me llamaron'], ['enviado', 'Yo llamé']], 'recibido')}</select></label>
          </div>
          <label>Adjuntar captura o documento<input type="file" name="archivos" multiple accept="image/*,application/pdf,.doc,.docx"></label>
          ${es('directora') ? '<label class="casilla"><input type="checkbox" name="confidencial" value="SI"> Confidencial (solo yo la veo)</label>' : ''}
        </div>
      </details>
      <button class="btn primario grande">Guardar</button>
    </form>`
  };
};

/* Confirmación por correo */
function textoConfirmacion(reg) {
  const c = contacto(reg.interlocutorId);
  const d = new Date(reg.fechaEvento);
  const lugar = { llamada: 'nuestra llamada', visita: 'su visita', reunion: 'nuestra reunión', mensaje: 'su mensaje' }[reg.tipo] || 'nuestra comunicación';
  const lineas = String(reg.indicaciones || '').split('\n').map(s => s.trim()).filter(Boolean);
  const lista = lineas.length > 1 ? lineas.map((s, i) => `${i + 1}. ${s.replace(/^\d+[.)]\s*/, '')}`).join('\n') : (lineas[0] || '');
  return `Buen día${c ? ', ' + c.nombre : ''}:\n\nConforme a ${lugar} del ${d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' })}, a las ${fmtHora(reg.fechaEvento)} h, confirmo ${lineas.length > 1 ? 'las indicaciones recibidas' : 'la indicación recibida'}:\n\n${lista}\n\nProcederé en consecuencia. Si algo no corresponde a lo acordado, le agradeceré me lo indique.\n\nSaludos cordiales.\n\n${yo().nombre}\n${(Datos.S.plantel || {}).nombre || ''}`;
}

VENTANAS.confirmar = ({ id, nuevo, recordatorio }) => {
  const reg = Datos.obtener('Registros', id);
  if (!reg) return { titulo: 'Confirmación', cuerpo: '<p class="vacio">Registro no encontrado.</p>' };
  const c = contacto(reg.interlocutorId);
  const d = new Date(reg.fechaEvento);
  return {
    titulo: nuevo ? 'Llamada guardada' : 'Confirmación por correo',
    cuerpo: `${nuevo ? `<p class="exito">Guardada${recordatorio ? ' con recordatorio para el ' + esc(fmtFCorta(recordatorio)) : ''}.</p>` : ''}
      <h3>¿Preparo el correo de confirmación?</h3>
      <p class="nota">Queda como <b>borrador en tu Gmail</b> para que lo leas o cambies antes de enviarlo. Cuando lo envíes, se liga solo a esta llamada.${Datos.esDemo() ? ' <b>Demostración: no se crea ningún borrador real.</b>' : ''}</p>
      <form data-form="confirmar" data-id="${esc(reg.id)}" class="pila">
        <label>Para<input name="para" type="email" multiple required value="${esc(c && c.correo || '')}" placeholder="correo@dominio"></label>
        <details><summary>Ver o cambiar el mensaje</summary>
          <div class="pila">
            <label>Con copia a<input name="cc" type="email" multiple></label>
            <label>Asunto<input name="asunto" required maxlength="250" value="${esc('Confirmación de indicaciones – ' + (TIPOS[reg.tipo] || '').toLowerCase() + ' del ' + d.toLocaleDateString('es-MX'))}"></label>
            <label>Mensaje<textarea name="cuerpo" rows="12" required>${esc(textoConfirmacion(reg))}</textarea></label>
          </div>
        </details>
        <div class="botones"><button class="btn primario grande">Sí, dejarlo en borrador</button><button type="button" class="btn grande" data-accion="cerrar-ventanas">Ahora no</button></div>
      </form>`
  };
};

/* Mis pendientes */
function itemPendiente(p) {
  const h = hoy();
  const reg = p.registroId ? Datos.obtener('Registros', p.registroId) : null;
  const estado = p.estado === 'Cerrado' ? '' : (p.fechaLimite && p.fechaLimite < h ? chip('Vencido', 'rojo') : (p.fechaLimite === h ? chip('Hoy', 'ambar') : ''));
  return `<li class="pend ${p.estado === 'Cerrado' ? 'hecho' : ''}">
    <button class="check" data-accion="completar" data-id="${esc(p.id)}" aria-label="${p.estado === 'Cerrado' ? 'Reabrir' : 'Marcar como hecho'}"></button>
    <button class="pend-texto" data-abrir="recordatorio" data-id="${esc(p.id)}">
      <b>${esc(p.compromiso)}</b>
      <small>${p.fechaLimite ? esc(fmtFCorta(p.fechaLimite)) : 'Sin fecha'}${p.hora ? ' · ' + esc(p.hora) + ' h' : ''}${reg ? ' · ' + esc(reg.asunto) : ''}</small>
      <span class="marcas">${estado}${p._local ? chip('Por enviar', 'ambar') : ''}</span>
    </button></li>`;
}

VENTANAS.pendientes = () => {
  const h = hoy();
  const todos = misPendientes().sort((a, b) => ((a.fechaLimite || '9999') + (a.hora || '')) < ((b.fechaLimite || '9999') + (b.hora || '')) ? -1 : 1);
  const ab = todos.filter(p => p.estado !== 'Cerrado');
  const grupos = [['Vencidos', ab.filter(p => p.fechaLimite && p.fechaLimite < h)], ['Hoy', ab.filter(p => p.fechaLimite === h)],
    ['Próximos', ab.filter(p => p.fechaLimite > h)], ['Sin fecha', ab.filter(p => !p.fechaLimite)]];
  const hechos = todos.filter(p => p.estado === 'Cerrado').sort((a, b) => a.fechaCierre < b.fechaCierre ? 1 : -1).slice(0, 10);
  return {
    titulo: 'Mis pendientes',
    cuerpo: `<button class="btn primario grande ancho" data-abrir="recordatorio">+ Nuevo recordatorio</button>
      ${grupos.map(([t, l]) => l.length ? `<section class="bloque"><h3>${t}</h3><ul class="lista-pend">${l.map(itemPendiente).join('')}</ul></section>` : '').join('')}
      ${!ab.length ? '<p class="vacio">No tienes pendientes. ¡Bien!</p>' : ''}
      ${hechos.length ? `<details class="bloque"><summary>Hechos recientemente</summary><ul class="lista-pend">${hechos.map(itemPendiente).join('')}</ul></details>` : ''}`
  };
};

/* 2.2 Recordatorio (se agrega al calendario de Google) */
VENTANAS.recordatorio = ({ id, registro, fecha }) => {
  const p = id ? Datos.obtener('Pendientes', id) : null;
  const regId = p ? p.registroId : registro;
  const reg = regId ? Datos.obtener('Registros', regId) : null;
  return {
    titulo: p ? 'Recordatorio' : 'Nuevo recordatorio',
    cuerpo: `<form data-form="recordatorio" data-id="${esc(id || '')}" data-registro="${esc(regId || '')}" class="pila">
      <label>¿Qué tienes que hacer?${campoDictado('compromiso', p ? p.compromiso : (reg ? reg.asunto : ''), 2, 'Por ejemplo: enviar el reporte de matrícula', true)}</label>
      <div class="fila">
        <label>Fecha<input type="date" name="fechaLimite" value="${esc(p ? p.fechaLimite : (fecha || hoy()))}"></label>
        <label>Hora (opcional)<input type="time" name="hora" value="${esc(p ? p.hora || '' : '')}"></label>
      </div>
      <label>Avisarme<select name="avisoMin">${opciones(AVISOS, p ? p.avisoMin || '0' : '30')}</select></label>
      <label>Nota<textarea name="nota" rows="2" maxlength="1000">${esc(p ? p.nota : '')}</textarea></label>
      ${reg ? `<p class="nota">Relacionado con: <button type="button" class="enlace" data-abrir="detalle" data-id="${esc(reg.id)}">${esc(reg.asunto)}</button></p>` : ''}
      <p class="nota">Con fecha, aparece en tu calendario de Google con el aviso que elijas.</p>
      <div class="botones">
        <button class="btn primario grande">Guardar</button>
        ${p ? `<button type="button" class="btn grande" data-accion="completar" data-id="${esc(p.id)}" data-cerrar="1">${p.estado === 'Cerrado' ? 'Reabrir' : 'Marcar como hecho'}</button>` : ''}
      </div>
    </form>`
  };
};

/* 3. Seguimiento: línea del tiempo, edición y expedientes */
VENTANAS.seguimiento = () => {
  const f = ui.filtros;
  return {
    titulo: 'Seguimiento',
    ancha: true,
    cuerpo: `<div class="barra-seg">
        <input type="search" data-filtro="texto" placeholder="Buscar asunto, persona o texto" value="${esc(f.texto || '')}">
        <select data-filtro="tipo">${opciones(Object.entries(TIPOS), f.tipo, 'Todo tipo')}</select>
        <select data-filtro="grupo">${opciones(GRUPOS.map(g => [g, g]), f.grupo, 'Todas las personas')}</select>
        <select data-filtro="ver">${opciones([['vigentes', 'Vigentes'], ['sin', 'Sin confirmación escrita'], ['papelera', 'Papelera']], f.ver)}</select>
      </div>
      <div class="botones">
        <button class="btn primario" data-abrir="registro">+ Nuevo</button>
        ${es('directora') ? '<button class="btn" data-abrir="expediente">Crear expediente</button>' : ''}
      </div>
      <div id="lista-seg"></div>`,
    despues: pintarSeguimiento
  };
};

function pintarSeguimiento() {
  const cont = $('#lista-seg');
  if (!cont) return;
  const f = ui.filtros, t = (f.texto || '').toLowerCase();
  const regs = Datos.lista('Registros').filter(r => {
    if (f.ver === 'papelera' ? r.estado !== 'papelera' : r.estado === 'papelera') return false;
    if (f.ver === 'sin' && !sinConfirmar(r)) return false;
    if (f.tipo && r.tipo !== f.tipo) return false;
    if (f.grupo) { const c = contacto(r.interlocutorId); if (!c || c.grupo !== f.grupo) return false; }
    return !t || [r.asunto, r.resumen, r.indicaciones, interlocutor(r), r.tema].join(' ').toLowerCase().includes(t);
  }).sort((a, b) => a.fechaEvento < b.fechaEvento ? 1 : -1);
  const grupos = {};
  regs.forEach(r => { const d = fechaLocal(r.fechaEvento); (grupos[d] = grupos[d] || []).push(r); });
  cont.innerHTML = regs.length ? Object.keys(grupos).map(d => `<section class="dia"><h3>${esc(fmtDia(d))}</h3>
    <ul class="linea">${grupos[d].map(itemRegistro).join('')}</ul></section>`).join('') : '<p class="vacio">No hay registros con esos filtros.</p>';
}

function itemRegistro(r) {
  const n = adjuntosDe(r.id).length;
  return `<li><button class="item" data-abrir="detalle" data-id="${esc(r.id)}">
    <span class="hora">${esc(fmtHora(r.fechaEvento))}</span>
    <span class="cuerpo"><b>${esc(r.asunto || '(sin asunto)')}</b>
      <small>${chip(TIPOS[r.tipo] || r.tipo, 't-' + r.tipo)} ${esc(r.direccion === 'enviado' ? 'a' : 'de')} ${esc(interlocutor(r) || '—')}</small>
      <span class="marcas">${sinConfirmar(r) ? (borradorDe(r) ? chip('Borrador en Gmail, falta enviarlo', 'ambar') : chip('Sin confirmación escrita', 'rojo')) : ''}${r.estado === 'borrador' ? chip('Borrador sin enviar', 'ambar') : ''}${r.confirmacionId ? chip('Confirmado por escrito', 'verde') : ''}${r.confidencial === 'SI' ? chip('Confidencial', 'gris') : ''}${Number(r.version) > 1 ? chip('Editado', 'gris') : ''}${r.origen === 'gmail' ? chip('Gmail', 'azul') : ''}${n ? chip(n + ' adjunto' + (n > 1 ? 's' : ''), '') : ''}${r._local ? chip('Por enviar', 'ambar') : ''}</span>
    </span></button></li>`;
}

VENTANAS.detalle = ({ id }) => {
  const r = Datos.obtener('Registros', id);
  if (!r) return { titulo: 'Registro', cuerpo: '<p class="vacio">Registro no encontrado.</p>' };
  const conf = r.confirmacionId ? Datos.obtener('Registros', r.confirmacionId) : null;
  const confirma = Datos.lista('Registros').find(x => x.confirmacionId === r.id);
  const adj = adjuntosDe(r.id);
  const pend = Datos.lista('Pendientes').filter(p => p.registroId === r.id);
  const vers = Datos.lista('Versiones').filter(v => v.registroId === r.id).sort((a, b) => Number(b.version) - Number(a.version));
  const ligables = Datos.lista('Registros').filter(x => x.tipo === 'correo' && x.direccion === 'enviado' && x.id !== r.id && x.estado !== 'papelera' && x.fechaEvento >= r.fechaEvento && !Datos.lista('Registros').some(y => y.confirmacionId === x.id));
  const dir = es('directora');
  return {
    titulo: TIPOS[r.tipo] || 'Registro',
    ancha: true,
    cuerpo: `<h3 class="titulo-reg">${esc(r.asunto || '(sin asunto)')}</h3>
      <div class="marcas">${sinConfirmar(r) ? chip('Sin confirmación escrita', 'rojo') : ''}${r.confidencial === 'SI' ? chip('Confidencial', 'gris') : ''}${r.estado === 'papelera' ? chip('En papelera', 'gris') : ''}${r._local ? chip('Por enviar', 'ambar') : ''}</div>
      <dl class="ficha">
        <dt>Fecha</dt><dd>${esc(fmtFH(r.fechaEvento))}</dd>
        <dt>${r.direccion === 'enviado' ? 'Para' : 'De'}</dt><dd>${esc(interlocutor(r) || '—')}</dd>
        ${r.tema ? `<dt>Tema</dt><dd>${esc(r.tema)}</dd>` : ''}
        ${r.resumen ? `<dt>${r.tipo === 'minuta' ? 'Acuerdos' : 'Resumen'}</dt><dd class="pre">${esc(r.resumen)}</dd>` : ''}
        ${r.indicaciones ? `<dt>Indicaciones</dt><dd class="pre destacado">${esc(r.indicaciones)}</dd>` : ''}
        ${conf ? `<dt>Confirmado por escrito</dt><dd><button class="enlace" data-abrir="detalle" data-id="${esc(conf.id)}">${esc(conf.asunto)}</button> · ${esc(fmtFH(conf.fechaEvento))}</dd>` : ''}
        ${confirma ? `<dt>Confirma a</dt><dd><button class="enlace" data-abrir="detalle" data-id="${esc(confirma.id)}">${esc(confirma.asunto)}</button></dd>` : ''}
        <dt>Registró</dt><dd>${esc(nombreUsuario(r.capturadoPor))} · ${esc(fmtFH(r.fechaCaptura))}</dd>
        ${Number(r.version) > 1 ? `<dt>Editado</dt><dd>${esc(nombreUsuario(r.editadoPor))} · ${esc(fmtFH(r.editadoEn))} (versión ${esc(r.version)})</dd>` : ''}
        ${r.estado === 'papelera' ? `<dt>Motivo del borrado</dt><dd>${esc(r.motivoAnulacion)}</dd>` : ''}
      </dl>
      ${r.estado === 'borrador' ? `<div class="aviso-caja ambar"><p>Este correo está en <b>Gmail › Borradores</b>. Revísalo y envíalo desde ahí; en unos minutos quedará ligado como constancia escrita.</p>
        ${Datos.esDemo() ? `<button class="btn" data-accion="simular-envio" data-id="${esc(r.id)}">Simular que lo envié (demostración)</button>` : ''}</div>` : ''}
      ${sinConfirmar(r) && dir && borradorDe(r) ? `<div class="aviso-caja ambar"><p>La confirmación ya está en tus <b>borradores de Gmail</b>; falta enviarla.</p>
        <button class="btn" data-abrir="detalle" data-id="${esc(borradorDe(r).id)}">Ver el borrador</button></div>` : ''}
      ${sinConfirmar(r) && dir && !borradorDe(r) ? `<div class="aviso-caja"><p>Estas indicaciones aún no tienen respaldo escrito.</p>
        <button class="btn primario" data-abrir="confirmar" data-id="${esc(r.id)}">Preparar correo de confirmación</button>
        ${ligables.length ? `<form data-form="ligar" data-id="${esc(r.id)}" class="en-linea"><select name="correo" required>${opciones(ligables.map(c => [c.id, fmtF(c.fechaEvento) + ' · ' + c.asunto]), '', 'o elegir un correo ya enviado…')}</select><button class="btn">Ligar</button></form>` : ''}
      </div>` : ''}
      <div class="botones acciones-reg">
        ${r.estado !== 'papelera' ? `<button class="btn" data-abrir="recordatorio" data-registro="${esc(r.id)}">+ Recordatorio</button>` : ''}
        ${dir && r.estado !== 'papelera' && !r._local ? `<button class="btn" data-abrir="registro" data-id="${esc(r.id)}">Editar</button><button class="btn peligro" data-abrir="borrar" data-id="${esc(r.id)}">Borrar</button>` : ''}
        ${dir && r.estado === 'papelera' ? `<button class="btn" data-accion="restaurar" data-id="${esc(r.id)}">Restaurar</button>` : ''}
      </div>
      ${pend.length ? `<section class="bloque"><h3>Recordatorios</h3><ul class="lista-pend">${pend.map(itemPendiente).join('')}</ul></section>` : ''}
      <section class="bloque"><h3>Adjuntos</h3>
        ${adj.length ? `<ul class="lista-adj">${adj.map(a => `<li><button class="enlace" data-accion="descargar" data-id="${esc(a.id)}">${esc(a.nombre)}</button> <small>${esc(tamano(a.tamano))}</small></li>`).join('')}</ul>` : '<p class="nota">Sin adjuntos.</p>'}
        ${r.estado !== 'papelera' ? `<form data-form="adjuntar" data-id="${esc(r.id)}" class="en-linea"><input type="file" name="archivos" multiple required><button class="btn">Adjuntar</button></form>` : ''}
      </section>
      ${vers.length ? `<details class="bloque"><summary>Versiones anteriores (${vers.length})</summary><ul class="lista-ver">${vers.map(v => `<li><b>Versión ${esc(v.version)}</b> <small>vigente hasta ${esc(fmtFH(v.reemplazadaEn))}</small>
        <div class="pre">${esc([v.asunto, v.resumen, v.indicaciones].filter(Boolean).join('\n'))}</div></li>`).join('')}</ul></details>` : ''}`
  };
};

/* Nuevo registro de cualquier tipo, o edición */
VENTANAS.registro = ({ id, tipo }) => {
  const r = id ? Datos.obtener('Registros', id) : null;
  const v = r || { tipo: tipo || 'oficio', direccion: 'recibido' };
  return {
    titulo: r ? 'Editar registro' : 'Nuevo registro',
    ancha: true,
    cuerpo: `<form data-form="registro" data-id="${esc(id || '')}" class="pila">
      ${r ? '<p class="nota">Se guarda la versión anterior; el cambio queda registrado con fecha y nombre.</p>' : ''}
      <div class="fila">
        <label>Tipo<select name="tipo">${opciones(Object.entries(TIPOS), v.tipo)}</select></label>
        <label>Sentido<select name="direccion">${opciones([['recibido', 'Recibido'], ['enviado', 'Enviado / emitido por mí']], v.direccion)}</select></label>
      </div>
      <div class="fila">
        <label>Fecha y hora<input type="datetime-local" name="fechaEvento" value="${ahoraLocalInput(r && r.fechaEvento)}" required></label>
        <label>Tema<input name="tema" list="lista-temas" maxlength="120" value="${esc(v.tema || '')}" placeholder="Coordinación, Familias…"><datalist id="lista-temas">${temas().map(t => `<option value="${esc(t)}">`).join('')}</datalist></label>
      </div>
      <div class="fila">
        <label>Persona${selectPersonas('interlocutorId', v.interlocutorId, 'Elegir del directorio…')}</label>
        <label>u otra persona o grupo<input name="interlocutorTexto" maxlength="200" value="${esc(v.interlocutorTexto || '')}" placeholder="Ej.: Docentes de Maternales"></label>
      </div>
      <label>Asunto<input name="asunto" required maxlength="300" value="${esc(v.asunto || '')}"></label>
      <label>Resumen o acuerdos${campoDictado('resumen', v.resumen, 4, 'Qué se trató')}</label>
      <label>Indicaciones o compromisos${campoDictado('indicaciones', v.indicaciones, 3, 'Una por línea')}</label>
      ${r ? '' : `<label>Adjuntos (hasta ${MAX_MB} MB cada uno)<input type="file" name="archivos" multiple></label>
        <div class="fila"><label>Recordatorio (opcional)<input type="date" name="fechaLimite"></label><label>Hora<input type="time" name="hora"></label></div>
        ${es('directora') ? '<label class="casilla"><input type="checkbox" name="confidencial" value="SI"> Confidencial (solo yo lo veo)</label>' : ''}`}
      <button class="btn primario grande">Guardar</button>
    </form>`
  };
};

VENTANAS.borrar = ({ id }) => {
  const r = Datos.obtener('Registros', id);
  return {
    titulo: 'Borrar registro',
    cuerpo: `<p><b>${esc(r ? r.asunto : '')}</b></p>
      <p class="nota">Pasa a la papelera: deja de verse en el seguimiento, pero puedes restaurarlo. Así nadie puede decir que se perdió información.</p>
      <form data-form="borrar" data-id="${esc(id)}" class="pila">
        <label>¿Por qué lo borras?<input name="motivo" required maxlength="500" placeholder="Por ejemplo: registro duplicado"></label>
        <button class="btn peligro grande">Borrar</button>
      </form>`
  };
};

VENTANAS.expediente = () => {
  const f = ui.exp;
  return {
    titulo: 'Crear expediente',
    cuerpo: `<p class="nota">Reúne en orden todo lo de una persona, un tema o un periodo.</p>
      <form data-form="expediente" class="pila" id="form-exp">
        <label>Persona${selectPersonas('interlocutorId', f.interlocutorId, 'Todas')}</label>
        <div class="fila">
          <label>Grupo<select name="grupo">${opciones(GRUPOS.map(g => [g, g]), f.grupo, 'Todos')}</select></label>
          <label>Tema<select name="tema">${opciones(temas().map(t => [t, t]), f.tema, 'Todos')}</select></label>
        </div>
        <div class="fila"><label>Desde<input type="date" name="desde" value="${esc(f.desde || '')}"></label><label>Hasta<input type="date" name="hasta" value="${esc(f.hasta || '')}"></label></div>
        <label class="casilla"><input type="checkbox" name="incluirAnulados" value="1"${f.incluirAnulados ? ' checked' : ''}> Incluir lo que está en la papelera</label>
        <p class="nota" id="conteo-exp"></p>
        <div class="botones">
          <button class="btn primario" name="modo" value="previa">Ver e imprimir</button>
          ${Datos.esDemo() ? '' : '<button class="btn" name="modo" value="drive">Guardar PDF en Drive</button>'}
        </div>
      </form><div id="resultado-exp"></div>`,
    despues: contarExpediente
  };
};

function filtrosExp(fd) { return { interlocutorId: fd.get('interlocutorId') || '', grupo: fd.get('grupo') || '', tema: fd.get('tema') || '', desde: fd.get('desde') || '', hasta: fd.get('hasta') || '', incluirAnulados: !!fd.get('incluirAnulados') }; }
function registrosExp(f) {
  return Datos.lista('Registros').filter(r => (f.incluirAnulados || r.estado !== 'papelera') && (!f.tema || r.tema === f.tema) &&
    (!f.interlocutorId || r.interlocutorId === f.interlocutorId) && (!f.grupo || (contacto(r.interlocutorId) || {}).grupo === f.grupo) &&
    (!f.desde || fechaLocal(r.fechaEvento) >= f.desde) && (!f.hasta || fechaLocal(r.fechaEvento) <= f.hasta))
    .sort((a, b) => a.fechaEvento < b.fechaEvento ? -1 : 1);
}
function contarExpediente() { const f = $('#form-exp'); if (f) $('#conteo-exp').textContent = registrosExp(filtrosExp(new FormData(f))).length + ' registro(s) con estos filtros.'; }

VENTANAS.vistaExpediente = () => {
  const f = ui.exp, regs = registrosExp(f), pl = Datos.S.plantel || {};
  const persona = f.interlocutorId ? (contacto(f.interlocutorId) || {}).nombre : '';
  let anexo = 0;
  return {
    titulo: 'Expediente',
    ancha: true,
    cuerpo: `<div class="botones"><button class="btn primario" data-accion="imprimir">Imprimir o guardar PDF</button></div>
    <article class="imprimible expediente">
      <h1>Expediente${persona ? ' – ' + esc(persona) : f.tema ? ' – ' + esc(f.tema) : ''}</h1>
      <p><b>Plantel:</b> ${esc(pl.nombre)}<br><b>Periodo:</b> ${esc(f.desde ? fmtF(f.desde) : 'inicio')} a ${esc(f.hasta ? fmtF(f.hasta) : 'hoy')} · <b>Registros:</b> ${regs.length}<br>
      <b>Elaboró:</b> ${esc(yo().nombre)} · ${esc(fmtFH(new Date().toISOString()))}</p>
      <h2>Línea del tiempo</h2>
      <table><thead><tr><th>#</th><th>Fecha</th><th>Tipo</th><th>Persona</th><th>Asunto</th><th>Constancia escrita</th></tr></thead><tbody>
      ${regs.map((r, i) => `<tr><td>${i + 1}</td><td>${esc(fmtFH(r.fechaEvento))}</td><td>${esc(TIPOS[r.tipo])}</td><td>${esc(interlocutor(r))}</td><td>${esc(r.asunto)}${r.estado === 'papelera' ? ' (borrado)' : ''}</td><td>${r.confirmacionId ? 'Sí' : sinConfirmar(r) ? '<b class="rojo-t">No</b>' : '—'}</td></tr>`).join('')}
      </tbody></table>
      ${regs.map((r, i) => {
        const adj = adjuntosDe(r.id);
        const vers = Datos.lista('Versiones').filter(v => v.registroId === r.id);
        return `<section class="ficha-exp"><h2>${i + 1}. ${esc(r.asunto)}</h2><dl class="ficha">
          <dt>Tipo</dt><dd>${esc(TIPOS[r.tipo])} (${r.direccion === 'enviado' ? 'enviado' : 'recibido'})</dd><dt>Fecha</dt><dd>${esc(fmtFH(r.fechaEvento))}</dd>
          <dt>Registrado</dt><dd>${esc(fmtFH(r.fechaCaptura))} por ${esc(nombreUsuario(r.capturadoPor))}</dd><dt>Persona</dt><dd>${esc(interlocutor(r))}</dd>
          ${r.resumen ? `<dt>Resumen</dt><dd class="pre">${esc(r.resumen)}</dd>` : ''}${r.indicaciones ? `<dt>Indicaciones</dt><dd class="pre">${esc(r.indicaciones)}</dd>` : ''}
          ${r.confirmacionId ? `<dt>Confirmado en</dt><dd>${esc((Datos.obtener('Registros', r.confirmacionId) || {}).asunto || '')}</dd>` : ''}
          ${Number(r.version) > 1 ? `<dt>Ediciones</dt><dd>Versión ${esc(r.version)}; ${vers.length} versión(es) anterior(es) conservada(s).</dd>` : ''}
          ${r.hash ? `<dt>Huella digital</dt><dd class="mono">${esc(r.hash)}</dd>` : ''}
          ${r.estado === 'papelera' ? `<dt>Borrado</dt><dd>${esc(r.motivoAnulacion)}</dd>` : ''}</dl>
          ${adj.length ? `<p><b>Anexos:</b></p><ul>${adj.map(a => `<li>Anexo ${++anexo}: ${esc(a.nombre)}</li>`).join('')}</ul>` : ''}</section>`;
      }).join('')}
    </article>`
  };
};

VENTANAS.huella = () => ({
  titulo: 'Entrar más rápido',
  cuerpo: `<div class="centrado">${ICONO.huella.replace('<svg', '<svg class="icono-grande"')}
    <h3>¿Quieres entrar con tu huella o rostro?</h3>
    <p class="nota">La próxima vez solo tocas el sensor de tu celular. Puedes desactivarlo en Más › Seguridad.</p>
    <div class="botones centrados"><button class="btn primario grande" data-accion="activar-huella">Sí, activar</button><button class="btn grande" data-accion="cerrar-ventanas">Ahora no</button></div></div>`
});

VENTANAS.clave = () => ({ titulo: 'Cambiar contraseña', cuerpo: pantallaClave(false) });

/* ─────────── Formularios ─────────── */
async function leerArchivo(file) {
  if (file.size > MAX_MB * 1048576) throw new Error(`"${file.name}" pesa más de ${MAX_MB} MB.`);
  const buf = await file.arrayBuffer();
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  return { nombre: file.name, mime: file.type || MIMES[ext] || 'application/octet-stream', tamano: file.size, hashArchivo: await Seg.sha256Hex(buf), base64: Seg.aB64(buf) };
}
async function adjuntar(padreId, files) {
  for (const file of files) await Datos.accion('Adjuntos', 'crear', Object.assign({ id: Seg.uuid(), entidad: 'Registros', padreId }, await leerArchivo(file)));
}
const primeraLinea = t => { const l = String(t).split('\n').map(s => s.trim()).find(Boolean) || ''; return l.length > 80 ? l.slice(0, 77) + '…' : l; };

const FORMS = {
  async conectar(f, fd) {
    const url = String(fd.get('url')).trim();
    const info = await Datos.infoServidor(url);
    localStorage.setItem('bp_api', url);
    localStorage.setItem('bp_plantel', info.plantel.nombre);
    pantallaEntrar();
  },
  async entrar(f, fd) {
    const r = await Datos.entrar(localStorage.getItem('bp_api'), fd.get('usuario'), String(fd.get('clave')));
    await despuesDeEntrar(r);
  },
  async codigo(f, fd) {
    const r = await Datos.verificarCodigo(String(fd.get('codigo')).trim(), !!fd.get('confiar'));
    await despuesDeEntrar(r);
  },
  async clave(f, fd) {
    const nueva = String(fd.get('nueva'));
    if (nueva !== String(fd.get('repite'))) throw new Error('Las contraseñas nuevas no coinciden.');
    await Datos.cambiarPin(String(fd.get('actual')), nueva);
    aviso('Contraseña actualizada.');
    if (f.dataset.forzada === '1') { abrirInicio(); ofrecerHuella(); } else Modal.cerrarTodo();
  },

  async llamada(f, fd) {
    const quien = fd.get('quien');
    let interlocutorId = '', interlocutorTexto = '';
    if (quien === 'otro') {
      interlocutorId = fd.get('otroContacto') || '';
      interlocutorTexto = String(fd.get('otroNombre') || '').trim();
      if (!interlocutorId && !interlocutorTexto) throw new Error('Escribe quién llamó.');
    } else interlocutorId = quien;
    const que = String(fd.get('que')).trim();
    const cuando = fd.get('cuando');
    const viernes = (() => { const d = new Date(); d.setDate(d.getDate() + ((5 - d.getDay() + 7) % 7)); return corta(d); })();
    const fecha = { hoy: hoy(), manana: masDias(1), semana: viernes, otra: fd.get('otraFecha'), sin: '' }[cuando] || '';
    if (cuando === 'otra' && !fecha) throw new Error('Elige la fecha.');
    const c = contacto(interlocutorId);
    const fe = new Date(fd.get('fechaEvento') || Date.now());
    const id = Seg.uuid();
    const files = [...(f.querySelector('[name=archivos]').files || [])];
    for (const file of files) if (file.size > MAX_MB * 1048576) throw new Error(`"${file.name}" pesa más de ${MAX_MB} MB.`);
    const confidencial = fd.get('confidencial') === 'SI' ? 'SI' : 'NO';
    await Datos.accion('Registros', 'crear', {
      id, tipo: 'llamada', direccion: fd.get('direccion') || 'recibido', fechaEvento: (isNaN(fe) ? new Date() : fe).toISOString(), fechaCaptura: new Date().toISOString(),
      tema: c ? (c.area || c.grupo || '') : 'General', interlocutorId, interlocutorTexto, asunto: primeraLinea(que), resumen: '', indicaciones: que, confidencial
    });
    await adjuntar(id, files);
    if (fecha) await Datos.accion('Pendientes', 'crear', { id: Seg.uuid(), registroId: id, compromiso: primeraLinea(que), responsableId: yo().id, fechaLimite: fecha, hora: '', avisoMin: 0, nota: '', confidencial });
    if (es('directora') && (fd.get('direccion') || 'recibido') === 'recibido') Modal.reemplazar('confirmar', { id, nuevo: true, recordatorio: fecha });
    else { aviso('Llamada guardada.'); Modal.cerrarTodo(); }
  },

  async confirmar(f, fd) {
    const reg = Datos.obtener('Registros', f.dataset.id);
    const lista = s => String(s || '').split(/[,;]/).map(x => x.trim()).filter(Boolean);
    const para = lista(fd.get('para')), cc = lista(fd.get('cc'));
    if (!para.length || !para.concat(cc).every(c => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c))) throw new Error('Revisa el correo de destino.');
    const c = contacto(reg.interlocutorId);
    if (c && !c.correo && para.length === 1) await Datos.accion('Directorio', 'actualizar', Object.assign({}, c, { correo: para[0] }));
    await Datos.accion('Correos', 'enviar', {
      id: Seg.uuid(), para: para.join(','), cc: cc.join(','), asunto: fd.get('asunto'), cuerpo: fd.get('cuerpo'),
      tema: reg.tema, interlocutorId: reg.interlocutorId, relacionadoId: reg.id, confidencial: reg.confidencial
    });
    aviso(Datos.esDemo() ? 'Listo (demostración: no se creó ningún borrador real).' : navigator.onLine ? 'Creando el borrador en tu Gmail…' : 'El borrador se creará en cuanto haya internet.', '', 6000);
    Modal.cerrarTodo();
  },

  async recordatorio(f, fd) {
    const datos = { compromiso: String(fd.get('compromiso')).trim(), fechaLimite: fd.get('fechaLimite') || '', hora: fd.get('hora') || '', avisoMin: fd.get('avisoMin') || '0', nota: String(fd.get('nota') || '').trim() };
    if (datos.hora && !datos.fechaLimite) throw new Error('Para poner hora, elige también la fecha.');
    if (f.dataset.id) await Datos.accion('Pendientes', 'actualizar', Object.assign({ id: f.dataset.id }, datos));
    else await Datos.accion('Pendientes', 'crear', Object.assign({ id: Seg.uuid(), registroId: f.dataset.registro || '', responsableId: yo().id, confidencial: 'NO' }, datos));
    aviso(datos.fechaLimite ? 'Recordatorio guardado. Se agregará a tu calendario.' : 'Recordatorio guardado.');
    Modal.atras();
  },

  async registro(f, fd) {
    const fe = new Date(fd.get('fechaEvento'));
    if (isNaN(fe)) throw new Error('Revisa la fecha y hora.');
    const campos = {
      tipo: fd.get('tipo'), direccion: fd.get('direccion'), fechaEvento: fe.toISOString(), tema: String(fd.get('tema')).trim(),
      interlocutorId: fd.get('interlocutorId') || '', interlocutorTexto: String(fd.get('interlocutorTexto')).trim(),
      asunto: String(fd.get('asunto')).trim(), resumen: String(fd.get('resumen')).trim(), indicaciones: String(fd.get('indicaciones')).trim()
    };
    if (f.dataset.id) {
      await Datos.accion('Registros', 'actualizar', { id: f.dataset.id, campos });
      aviso('Cambios guardados. La versión anterior se conserva.');
      Modal.atras();
      return;
    }
    const files = [...f.querySelector('[name=archivos]').files];
    for (const file of files) if (file.size > MAX_MB * 1048576) throw new Error(`"${file.name}" pesa más de ${MAX_MB} MB.`);
    const id = Seg.uuid();
    const confidencial = fd.get('confidencial') === 'SI' ? 'SI' : 'NO';
    await Datos.accion('Registros', 'crear', Object.assign({ id, fechaCaptura: new Date().toISOString(), confidencial }, campos));
    await adjuntar(id, files);
    if (fd.get('fechaLimite')) await Datos.accion('Pendientes', 'crear', { id: Seg.uuid(), registroId: id, compromiso: campos.asunto, responsableId: yo().id, fechaLimite: fd.get('fechaLimite'), hora: fd.get('hora') || '', avisoMin: fd.get('hora') ? 30 : 0, nota: '', confidencial });
    aviso('Registro guardado.');
    Modal.reemplazar('detalle', { id });
  },

  async borrar(f, fd) {
    await Datos.accion('Registros', 'actualizar', { id: f.dataset.id, estado: 'papelera', motivoAnulacion: String(fd.get('motivo')).trim() });
    aviso('Enviado a la papelera.');
    history.go(-2);
  },
  async ligar(f, fd) {
    await Datos.accion('Registros', 'actualizar', { id: f.dataset.id, confirmacionId: fd.get('correo') });
    aviso('Correo ligado como constancia escrita.');
    Modal.pintar(false);
  },
  async adjuntar(f) {
    await adjuntar(f.dataset.id, [...f.querySelector('[name=archivos]').files]);
    aviso('Adjunto guardado.');
    Modal.pintar(false);
  },
  async expediente(f, fd, boton) {
    ui.exp = filtrosExp(fd);
    if (!registrosExp(ui.exp).length) throw new Error('No hay registros con esos filtros.');
    if (!boton || boton.value !== 'drive') return Modal.abrir('vistaExpediente');
    aviso('Generando el expediente en Drive…', '', 15000);
    const r = await Datos.llamarConSesion('generarExpediente', { filtros: ui.exp });
    $('#resultado-exp').innerHTML = `<div class="aviso-caja"><p>Listo: ${r.registros} registro(s) y ${r.anexos} anexo(s). Integridad: ${r.fallas ? `<b class="rojo-t">${r.fallas} con diferencias</b>` : 'sin alteraciones'}.</p>
      <a class="btn primario" href="${esc(r.pdfUrl)}" target="_blank" rel="noopener">Abrir PDF</a> <a class="btn" href="${esc(r.carpetaUrl)}" target="_blank" rel="noopener">Abrir carpeta</a></div>`;
    aviso('Expediente listo.');
  }
};

async function despuesDeEntrar(r) {
  ui.ultimaActividad = Date.now();
  if (r.requiereCodigo) return pantallaCodigo(r);
  if (r.debeCambiarPin) return pantallaClave(true);
  abrirInicio();
  if (r.reiniciada) aviso('Tu contraseña cambió; se preparó de nuevo este equipo.');
  if (r.sinRed) aviso('Sin internet: lo que registres se enviará al volver la conexión.');
  ofrecerHuella(r);
}

async function ofrecerHuella(r) {
  const e = await Datos.estadoEquipo();
  ui.equipo = e;
  const clave = 'bp_huella_preguntada_' + yo().usuario;
  if (esMovil() && e.confianza && !e.huella && !localStorage.getItem(clave) && await Huella.disponible()) {
    localStorage.setItem(clave, '1');
    Modal.abrir('huella');
  }
}

/* ─────────── Botones ─────────── */
let dictando = null;
const ACCIONES = {
  demo() { localStorage.setItem('bp_api', 'demo'); localStorage.setItem('bp_plantel', Demo.plantel.nombre); pantallaEntrar(); },
  'cambiar-plantel'() { localStorage.removeItem('bp_api'); pantallaConectar(); },
  'otra-cuenta'() { const api = localStorage.getItem('bp_api'); pantalla(''); pantallaEntrarNueva(api); },
  'volver-entrar'() { pantallaEntrar(); },
  async 'entrar-huella'(el) {
    try { await despuesDeEntrar(await Datos.entrarConHuella(localStorage.getItem('bp_api'), el.dataset.usuario)); }
    catch (e) { aviso(e.name === 'NotAllowedError' ? 'No se reconoció la huella. Intenta de nuevo o usa tu contraseña.' : e.message, 'error'); }
  },
  async 'activar-huella'() {
    try { await Datos.activarHuella(); ui.equipo.huella = true; aviso('Listo: la próxima vez entra con tu huella.'); Modal.cerrarTodo(); }
    catch (e) { aviso(e.name === 'NotAllowedError' ? 'No se activó la huella.' : e.message, 'error'); }
  },
  atras() { Modal.atras(); },
  'cerrar-ventanas'() { Modal.cerrarTodo(); },
  mas() {
    const w = window.open('mas.html', 'bitacora-mas');
    if (!w) aviso('Permite las ventanas emergentes para abrir "Más".', 'error');
  },
  sincronizar() { Datos.sincronizar(); },
  bloquear() { const u = yo().usuario; avisarMas({ tipo: 'cerrar' }); Datos.bloquear(); pantallaEntrar(u); },
  async completar(el) {
    const p = Datos.obtener('Pendientes', el.dataset.id);
    await Datos.accion('Pendientes', 'actualizar', { id: p.id, estado: p.estado === 'Cerrado' ? 'Abierto' : 'Cerrado' });
    if (p.estado === 'Cerrado') aviso('¡Hecho!');
    if (el.dataset.cerrar) Modal.atras(); else Modal.pintar(false);
  },
  async 'simular-envio'(el) {
    const b = Datos.obtener('Registros', el.dataset.id);
    await Datos.accion('Registros', 'actualizar', { id: b.id, estado: 'vigente' });
    if (b.relacionadoId) await Datos.accion('Registros', 'actualizar', { id: b.relacionadoId, confirmacionId: b.id });
    aviso('Demostración: el correo quedó como enviado y ligado a la llamada.');
    Modal.pintar(false);
  },
  async restaurar(el) { await Datos.accion('Registros', 'actualizar', { id: el.dataset.id, estado: 'vigente' }); aviso('Registro restaurado.'); Modal.pintar(false); },
  async descargar(el) {
    const f = await Datos.archivo(el.dataset.id);
    const url = URL.createObjectURL(new Blob([Seg.deB64(f.base64)], { type: f.mime }));
    const a = document.createElement('a');
    a.href = url; a.download = f.nombre;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
  imprimir() { document.body.classList.add('imprimiendo'); try { window.print(); } finally { setTimeout(() => document.body.classList.remove('imprimiendo'), 500); } },
  dictar(el) {
    if (dictando) { dictando.stop(); return; }
    const ta = el.closest('.dictado').querySelector('textarea');
    const rec = new Reconocimiento();
    rec.lang = 'es-MX'; rec.continuous = true; rec.interimResults = false;
    rec.onresult = e => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!e.results[i].isFinal) continue;
        let t = e.results[i][0].transcript.trim();
        if (!ta.value.trim()) t = t.charAt(0).toUpperCase() + t.slice(1);
        ta.value = (ta.value.trim() ? ta.value.trimEnd() + ' ' : '') + t;
      }
    };
    rec.onerror = e => aviso(e.error === 'not-allowed' ? 'Permite el uso del micrófono para dictar.' : 'No se pudo dictar; puedes escribir.', 'error');
    rec.onend = () => { el.classList.remove('activo'); el.querySelector('span').textContent = 'Dictar'; dictando = null; };
    rec.start();
    el.classList.add('activo');
    el.querySelector('span').textContent = 'Detener';
    dictando = rec;
  }
};

function pantallaEntrarNueva() {
  pantalla(`<main class="acceso"><div class="acceso-caja">${logoHtml()}<h1>${esc(localStorage.getItem('bp_plantel') || '')}</h1>
    <form data-form="entrar" class="pila">
      <label>Usuario<input name="usuario" autocomplete="username" autocapitalize="none" spellcheck="false" required></label>
      <label>Contraseña<input name="clave" type="password" autocomplete="current-password" required minlength="8"></label>
      <button class="btn primario grande">Entrar</button>
    </form><button class="enlace" data-accion="volver-entrar">Volver</button></div></main>`);
}

/* ─────────── Comunicación con la página "Más" ─────────── */
const canal = 'BroadcastChannel' in window ? new BroadcastChannel(CANAL) : null;
function avisarMas(m) { if (canal) canal.postMessage(m); }
function estadoPublico() {
  const S = Datos.S;
  return { perfil: S.perfil, plantel: S.plantel, t: S.t, cola: S.cola.length, estado: S.estado, ultimaSync: S.ultimaSync, ultimoError: S.ultimoError, errores: S.errores, demo: Datos.esDemo(), equipo: ui.equipo, movil: esMovil() };
}
function difundir() { if (Boveda.abierta()) avisarMas({ tipo: 'estado', estado: estadoPublico() }); }
if (canal) {
  canal.onmessage = async ({ data }) => {
    if (data.tipo === 'actividad') { ui.ultimaActividad = Date.now(); return; }
    if (!data.pide) return;
    const responder = r => canal.postMessage(Object.assign({ re: data.pide }, r));
    if (!Boveda.abierta()) return responder({ error: 'BLOQUEADA' });
    try {
      let r = {};
      if (data.tipo === 'hola') r = { estado: estadoPublico() };
      else if (data.tipo === 'accion') await Datos.accion(data.entidad, data.op, data.datos);
      else if (data.tipo === 'servidor') r = { resultado: await Datos.llamarConSesion(data.accion, data.cuerpo || {}) };
      else if (data.tipo === 'sincronizar') await Datos.sincronizar();
      else if (data.tipo === 'cambiarClave') await Datos.cambiarPin(data.actual, data.nueva);
      else if (data.tipo === 'revocar') { await Datos.revocarEquipos(); ui.equipo = await Datos.estadoEquipo(); }
      else if (data.tipo === 'desactivarHuella') { await Datos.desactivarHuella(); ui.equipo = await Datos.estadoEquipo(); }
      else if (data.tipo === 'exportar') r = { respaldo: await Boveda.exportar() };
      else if (data.tipo === 'limpiarErrores') await Datos.limpiarErrores();
      responder(Object.assign({ ok: true }, r));
      difundir();
    } catch (e) { responder({ error: e.message || String(e) }); }
  };
}
setInterval(() => { if (Boveda.abierta()) avisarMas({ tipo: 'latido' }); }, 4000);
window.addEventListener('pagehide', () => avisarMas({ tipo: 'cerrar' }));

/* ─────────── Eventos ─────────── */
document.addEventListener('submit', async e => {
  const f = e.target.closest('form[data-form]');
  if (!f) return;
  e.preventDefault();
  if (dictando) dictando.stop();
  const bs = $$('button', f);
  bs.forEach(b => { b.disabled = true; });
  try { await FORMS[f.dataset.form](f, new FormData(f), e.submitter || null); }
  catch (err) { aviso(err.message || String(err), 'error'); }
  finally { bs.forEach(b => { b.disabled = false; }); }
});

document.addEventListener('click', async e => {
  ui.ultimaActividad = Date.now();
  const ab = e.target.closest('[data-abrir]');
  if (ab) {
    e.preventDefault();
    if (ab.dataset.ver) ui.filtros.ver = ab.dataset.ver;
    else if (ab.dataset.abrir === 'seguimiento') ui.filtros.ver = 'vigentes';
    return Modal.abrir(ab.dataset.abrir, { id: ab.dataset.id, registro: ab.dataset.registro, fecha: ab.dataset.fecha });
  }
  const el = e.target.closest('[data-accion]');
  if (!el || !ACCIONES[el.dataset.accion]) return;
  e.preventDefault();
  try { await ACCIONES[el.dataset.accion](el); } catch (err) { aviso(err.message || String(err), 'error'); }
});

document.addEventListener('input', e => {
  ui.ultimaActividad = Date.now();
  const el = e.target;
  if (el.dataset && el.dataset.filtro) { ui.filtros[el.dataset.filtro] = el.value; pintarSeguimiento(); }
  if (el.form && el.form.id === 'form-exp') contarExpediente();
});
document.addEventListener('change', e => {
  const f = e.target.form;
  if (!f) return;
  $$('[data-si]', f).forEach(x => { const [n, v] = x.dataset.si.split('='); const sel = f.querySelector(`[name="${n}"]:checked`); x.hidden = !(sel && sel.value === v); });
  if (f.id === 'form-exp') contarExpediente();
});
document.addEventListener('keydown', () => { ui.ultimaActividad = Date.now(); });

document.addEventListener('logo-cambiado', () => { const p = $('.portada'); if (p) p.classList.toggle('logo-propio', !!logoPropio()); });
window.addEventListener('online', () => Datos.sincronizar());
window.addEventListener('offline', () => { Datos.S.estado = 'sinred'; pintarSync(); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && Boveda.abierta()) Datos.sincronizar(); });

Datos.escuchar(() => { pintarSync(); difundir(); if (Boveda.abierta() && $('.inicio')) Modal.repintar(); });

setInterval(() => {
  if (Boveda.abierta() && Date.now() - ui.ultimaActividad > BLOQUEO_MIN * 60000) { ACCIONES.bloquear(); aviso('Se bloqueó por inactividad.'); }
}, 30000);
setInterval(() => { if (Boveda.abierta()) Datos.sincronizar(); }, 5 * 60000);

(function iniciar() {
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  if (!window.crypto || !crypto.subtle || !window.indexedDB) {
    $('#raiz').innerHTML = '<main class="acceso"><div class="acceso-caja"><h1>Navegador no compatible</h1><p>Abre la bitácora en Chrome, Edge o Safari actualizados.</p></div></main>';
    return;
  }
  history.replaceState({ bp: 0 }, '');
  if (localStorage.getItem('bp_api')) pantallaEntrar(); else pantallaConectar();
})();
