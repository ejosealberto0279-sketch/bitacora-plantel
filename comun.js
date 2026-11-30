/* Bitácora del plantel – utilidades compartidas por la página principal y la página "Más" */
'use strict';

const VERSION_APP = '0.4-cai18';
const CANAL = 'bitacora-plantel';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const corta = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const hoy = () => corta(new Date());
const masDias = n => { const d = new Date(); d.setDate(d.getDate() + n); return corta(d); };
const fechaLocal = iso => corta(new Date(iso));
const ahoraLocalInput = (iso) => { const d = iso ? new Date(iso) : new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const fmtFH = iso => iso ? new Date(iso).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) : '';
const fmtHora = iso => iso ? new Date(iso).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '';
const fmtDia = s => s ? new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const fmtF = s => s ? new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
const fmtFCorta = s => s ? new Date(s.length === 10 ? s + 'T12:00:00' : s).toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }) : '';

const ROL = { directora: 'Directora', capturista: 'Apoyo administrativo', jap: 'JAP', docente: 'Docente' };
const TIPOS = { llamada: 'Llamada', correo: 'Correo', oficio: 'Oficio', minuta: 'Minuta', instruccion: 'Instrucción', visita: 'Visita', reunion: 'Reunión', mensaje: 'Mensaje', nota: 'Nota' };
const GRUPOS = ['Autoridades', 'Personal del CAI', 'Padres de familia', 'Asociación de padres', 'Otros'];
const MIMES = { pdf: 'application/pdf', jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', heic: 'image/heic', txt: 'text/plain', doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', eml: 'message/rfc822' };
const AVISOS = [['0', 'Sin aviso'], ['10', '10 minutos antes'], ['30', '30 minutos antes'], ['60', '1 hora antes'], ['1440', '1 día antes']];

function opciones(lista, valor, vacio) {
  return (vacio !== undefined ? `<option value="">${esc(vacio)}</option>` : '') +
    lista.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(valor) ? ' selected' : ''}>${esc(t)}</option>`).join('');
}
function chip(texto, clase) { return `<span class="chip ${clase || ''}">${esc(texto)}</span>`; }
function tamano(b) { b = Number(b) || 0; return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }

function aviso(texto, tipo, ms) {
  let t = $('#aviso');
  if (!t) { t = document.createElement('div'); t.id = 'aviso'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = texto;
  t.className = 'aviso visible ' + (tipo || '');
  clearTimeout(aviso._t);
  aviso._t = setTimeout(() => { t.className = 'aviso'; }, ms || 4000);
}

/* Íconos (trazos simples, heredan el color del texto) */
const ICONO = {
  llamada: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  pendientes: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8l1.5 1.5L12 7M8 14l1.5 1.5L12 13M14 8.5h3M14 14.5h3"/></svg>',
  seguimiento: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3v18"/><circle cx="6" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><path d="M10 7h10M10 17h10M10 12h7"/></svg>',
  mas: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  micro: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
  huella: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 19c1-2 1.5-4 1.5-7a3.5 3.5 0 0 1 7 0c0 2-.3 4-1 6M12 12c0 3-.5 6-2 9M17.5 15c.3-1 .5-2 .5-3a6 6 0 0 0-11.3-2.8M4.5 15c.3-1 .5-2 .5-3"/></svg>',
  agenda: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M7.5 14h2M11 14h2M14.5 14h2M7.5 17.5h2M11 17.5h2"/></svg>',
  cerrar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  atras: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>'
};

/* Logo: el que elija la directora en Más › Plantel (se guarda en el servidor y en este equipo);
 * mientras no elija uno, se muestra la margarita provisional. */
const LOGOS_INCLUIDOS = [['logos/propuesta-1.jpg', 'Propuesta 1'], ['logos/propuesta-2.jpg', 'Propuesta 2'], ['logos/propuesta-3.jpg', 'Propuesta 3']];
function logoPropio() { try { return localStorage.getItem('bp_logo') || ''; } catch (e) { return ''; } }
function logoHtml() { return `<img class="logo-cai${logoPropio() ? ' propio' : ''}" src="${esc(logoPropio() || 'logo-cai.svg')}" alt="Logotipo del plantel">`; }
function guardarLogo(logo) {
  try {
    if (logo && logo.dataUrl) { localStorage.setItem('bp_logo', logo.dataUrl); localStorage.setItem('bp_logo_v', logo.version || ''); }
  } catch (e) { /* sin espacio */ }
  $$('img.logo-cai').forEach(i => { i.src = logoPropio() || 'logo-cai.svg'; i.classList.toggle('propio', !!logoPropio()); });
  document.dispatchEvent(new Event('logo-cambiado'));
}
window.addEventListener('storage', e => { if (e.key === 'bp_logo') guardarLogo(null); });
/* Reduce una imagen a máx. 640 px para guardarla como logo */
function reducirImagen(src, tipo) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, 640 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      res(c.toDataURL(tipo === 'image/png' ? 'image/png' : 'image/jpeg', .88));
    };
    img.onerror = () => rej(new Error('No se pudo leer la imagen.'));
    img.src = src;
  });
}
