/* Bitácora – Agenda de la dirección, ciclo escolar 2026-2027 (educación inicial)
 * Fechas: Calendario Escolar 2026-2027, DOF 15/07/2026 (Acuerdo 07/07/26).
 * Ilustraciones y frases originales: "Lupita", una niña que observa con humor la vida de la dirección. */
'use strict';

const AGENDA_CICLO = '2026-2027';
const AGENDA_MESES = ['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01', '2027-02', '2027-03', '2027-04', '2027-05', '2027-06', '2027-07'];
const NOMBRE_MES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

/* Fechas oficiales. [desde, hasta, tipo, texto] */
const AGENDA_SEP = [
  ['2026-08-31', '2026-08-31', 'inicio', 'Inicio de clases'],
  ['2026-09-16', '2026-09-16', 'suspension', 'Día de la Independencia'],
  ['2026-09-25', '2026-09-25', 'cte', 'Consejo Técnico Escolar'],
  ['2026-10-30', '2026-10-30', 'cte', 'Consejo Técnico Escolar'],
  ['2026-11-02', '2026-11-02', 'suspension', 'Suspensión de labores'],
  ['2026-11-13', '2026-11-13', 'registro', 'Registro de calificaciones'],
  ['2026-11-16', '2026-11-16', 'suspension', 'Aniversario de la Revolución'],
  ['2026-11-23', '2026-11-26', 'registro', 'Registro y comunicación de resultados'],
  ['2026-11-27', '2026-11-27', 'cte', 'Consejo Técnico Escolar'],
  ['2026-12-21', '2027-01-06', 'vacaciones', 'Vacaciones de invierno'],
  ['2027-01-29', '2027-01-29', 'cte', 'Consejo Técnico Escolar'],
  ['2027-02-01', '2027-02-01', 'suspension', 'Día de la Constitución'],
  ['2027-02-02', '2027-02-12', 'preinscripcion', 'Preinscripciones ciclo 2027-2028'],
  ['2027-02-26', '2027-02-26', 'cte', 'Consejo Técnico Escolar'],
  ['2027-03-05', '2027-03-05', 'registro', 'Registro de calificaciones'],
  ['2027-03-15', '2027-03-15', 'suspension', 'Natalicio de Benito Juárez'],
  ['2027-03-22', '2027-04-02', 'vacaciones', 'Vacaciones de Semana Santa'],
  ['2027-04-30', '2027-04-30', 'cte', 'Consejo Técnico Escolar'],
  ['2027-05-05', '2027-05-05', 'suspension', 'Batalla de Puebla'],
  ['2027-05-28', '2027-05-28', 'cte', 'Consejo Técnico Escolar'],
  ['2027-06-25', '2027-06-25', 'cte', 'Consejo Técnico Escolar'],
  ['2027-07-02', '2027-07-02', 'registro', 'Registro de calificaciones'],
  ['2027-07-09', '2027-07-09', 'fin', 'Fin de clases'],
  ['2027-07-10', '2027-07-31', 'vacaciones', 'Receso de clases']
];
const AGENDA_LEYENDA = { inicio: 'Inicio / fin', cte: 'Consejo Técnico', suspension: 'Suspensión', vacaciones: 'Vacaciones', registro: 'Registro / evaluación', preinscripcion: 'Preinscripciones' };

/* Tareas sugeridas por mes para la dirección de un CAI: [administrativa, pedagógica, convivencia] */
const AGENDA_TAREAS = {
  '2026-08': [
    ['Integrar plantilla de personal, horarios y comisiones', 'Revisar expedientes de inscripción de cada niña y niño', 'Verificar inventario y condiciones de seguridad del inmueble', 'Actualizar el directorio de autoridades y proveedores'],
    ['Participar en la fase intensiva del Consejo Técnico', 'Acordar el diagnóstico inicial por sala', 'Organizar espacios y materiales por grupo de edad'],
    ['Planear el periodo de adaptación (ingreso gradual)', 'Preparar la reunión de bienvenida con familias', 'Definir acuerdos de convivencia del personal']],
  '2026-09': [
    ['Confirmar matrícula y listas de asistencia por sala', 'Actualizar el Programa Interno de Protección Civil y brigadas', 'Conformar o renovar la Asociación de padres de familia'],
    ['Dar seguimiento al periodo de adaptación', 'Observar las salas y registrar necesidades de apoyo', 'Preparar la sesión de CTE del 25 de septiembre'],
    ['Reunión con familias por sala', 'Actualizar alergias, cuidados especiales y contactos de emergencia', 'Ceremonia breve por las fiestas patrias']],
  '2026-10': [
    ['Revisar botiquín, fichas médicas y bitácoras de higiene', 'Integrar el reporte mensual de asistencia', 'Programar mantenimiento menor del inmueble'],
    ['Visitas de acompañamiento a salas', 'Ajustar la planeación según lo observado', 'Preparar la sesión de CTE del 30 de octubre'],
    ['Actividad de Día de Muertos con familias', 'Taller o plática para familias (crianza, alimentación, sueño)']],
  '2026-11': [
    ['Registro de calificaciones (13 de noviembre)', 'Registro y comunicación de resultados (23 al 26)', 'Preparar el informe trimestral que solicite la autoridad'],
    ['Primera valoración de avances por sala', 'Preparar la sesión de CTE del 27 de noviembre'],
    ['Entrevistas con familias para compartir avances', 'Reconocer en equipo el trabajo del primer trimestre']],
  '2026-12': [
    ['Resguardar documentos e inventario antes de vacaciones', 'Dejar programadas guardias y responsables', 'Revisar pendientes con la supervisión'],
    ['Cerrar registros de avances del primer periodo', 'Planear el regreso de enero por sala'],
    ['Convivio o festival de fin de año con la Asociación', 'Revisar medidas de seguridad y alimentos en eventos']],
  '2027-01': [
    ['Revisar asistencia y bajas del regreso', 'Actualizar expedientes y datos de contacto'],
    ['Replantear la planeación para el segundo periodo', 'Preparar la sesión de CTE del 29 de enero'],
    ['Reunión de inicio de año con familias', 'Acordar el calendario de actividades con la Asociación']],
  '2027-02': [
    ['Difundir y atender preinscripciones (2 al 12 de febrero)', 'Proyectar lugares disponibles por sala para 2027-2028'],
    ['Seguimiento a planeaciones y avances', 'Preparar la sesión de CTE del 26 de febrero'],
    ['Actividades de amistad y convivencia en salas', 'Honores breves por el Día de la Bandera (24 de febrero)']],
  '2027-03': [
    ['Registro de calificaciones (5 de marzo)', 'Informe trimestral para la autoridad', 'Dejar en orden el plantel antes de Semana Santa'],
    ['Segunda valoración de avances por sala', 'Ajustar apoyos para niñas y niños que lo requieran'],
    ['Actividad de primavera con familias', 'Reconocimiento al personal en el Día Internacional de la Mujer']],
  '2027-04': [
    ['Revisar inventario y mantenimiento al regreso (5 de abril)', 'Actualizar el directorio y la plantilla'],
    ['Visitas de acompañamiento a salas', 'Preparar la sesión de CTE del 30 de abril'],
    ['Celebración del Día de la Niña y el Niño (antes del 30, día de CTE)', 'Plática con familias sobre hábitos y lectura en casa']],
  '2027-05': [
    ['Programar actividades y documentos del cierre de ciclo', 'Revisar avance del Programa de Protección Civil'],
    ['Evaluar avances del segundo periodo', 'Preparar la sesión de CTE del 28 de mayo'],
    ['Festejo incluyente para las familias (10 de mayo)', 'Reconocimiento al personal (15 de mayo)']],
  '2027-06': [
    ['Informe trimestral para la autoridad', 'Proyección de matrícula y necesidades 2027-2028'],
    ['Integrar expedientes de evaluación por sala', 'Preparar la sesión de CTE del 25 de junio'],
    ['Reunión de cierre con familias', 'Preparar la transición de quienes pasan a preescolar o primaria']],
  '2027-07': [
    ['Registro de calificaciones (2 de julio)', 'Entregar documentación, inventario y resguardos', 'Respaldar la Bitácora y los expedientes del ciclo'],
    ['Informe final de avances por sala', 'Recoger aprendizajes del ciclo para el siguiente'],
    ['Convivio de clausura con familias (antes del 9 de julio)', 'Agradecer al personal y a la Asociación']]
};

/* Frases originales de Lupita, una por mes: humor de la vida real en la dirección */
const AGENDA_FRASES = {
  '2026-08': '¿Por qué le dicen “regreso a clases” si los papeles nunca se fueron de vacaciones?',
  '2026-09': 'Septiembre: mes de la patria, del simulacro… y de descubrir que nadie sabe dónde quedó el extintor.',
  '2026-10': 'Lo bueno de los oficios urgentes es que siempre llegan cuando ya era tarde.',
  '2026-11': 'Evaluar avances, fácil. Lo difícil es evaluar el formato para evaluar avances.',
  '2026-12': 'Las vacaciones empiezan el 21. El cansancio empezó en septiembre.',
  '2027-01': 'Propósito de año nuevo: contestar los correos del año viejo.',
  '2027-02': 'Preinscripciones: la temporada en que todo el mundo descubre que el CAI existe.',
  '2027-03': 'A mitad del ciclo ya no cuento los días. Cuento los Consejos Técnicos.',
  '2027-04': 'El Día de la Niña y el Niño es el único día en que los adultos admiten quién manda.',
  '2027-05': 'Festival, festejo, festín… y después, ¿quién barre?',
  '2027-06': 'Si el informe es trimestral, ¿por qué se siente semanal?',
  '2027-07': 'Cerrar el ciclo es fácil. Lo difícil es encontrar la llave del archivo.'
};

/* ── Ilustración original: Lupita (cabello largo, suelto y chino; lentes redondos; overol) ── */
function lupita(pose) {
  const T = 'stroke="#231f20" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"';
  const piel = '#f3cfa8', pelo = '#5a3423', overol = '#3e7c8c', playera = '#fdf6e3';
  // cabello: rizos alrededor de la cabeza y cayendo por la espalda
  let rizos = '';
  const puntos = [];
  for (let i = 0; i < 26; i++) {
    const a = Math.PI * (0.95 + i * 1.1 / 25) ; // de un lado a otro por arriba
    puntos.push([75 + 44 * Math.cos(a + Math.PI * 0.55), 66 + 44 * Math.sin(a + Math.PI * 0.55)]);
  }
  for (let y = 70; y <= 150; y += 13) { puntos.push([30 + (y % 2) * 2, y]); puntos.push([120 - (y % 2) * 2, y]); puntos.push([38, y + 6]); puntos.push([112, y + 6]); }
  puntos.forEach(([x, y], k) => { rizos += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(11 + (k % 3) * 1.5).toFixed(1)}" fill="${pelo}" ${T}/>`; });
  const masaPelo = `<path d="M34 60 C34 22 116 22 116 60 L122 150 C100 160 50 160 28 150 Z" fill="${pelo}"/>`;
  const fleco = [[52, 38], [64, 31], [77, 29], [90, 32], [101, 40]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10" fill="${pelo}" ${T}/>`).join('');
  const cuerpo = `<path d="M60 150 L58 194 M90 150 L92 194" ${T} fill="none"/>
    <path d="M48 196 h14 v-4 a6 6 0 0 0 -6 -6 h-4 a6 6 0 0 0 -6 6 z M88 196 h14 v-4 a6 6 0 0 0 -6 -6 h-4 a6 6 0 0 0 -6 6 z" fill="#c0392b" ${T}/>
    <path d="M56 104 C52 120 50 140 48 156 L102 156 C100 140 98 120 94 104 Z" fill="${playera}" ${T}/>
    <path d="M58 122 L92 122 L100 156 L50 156 Z" fill="${overol}" ${T}/>
    <path d="M60 122 L58 104 M90 122 L92 104" stroke="${overol}" stroke-width="6" stroke-linecap="round"/>
    <rect x="68" y="130" width="14" height="10" rx="2" fill="none" ${T}/>
    <path d="M70 96 L70 106 M80 96 L80 106" ${T}/>`;
  const cara = (mod) => `<circle cx="75" cy="66" r="31" fill="${piel}" ${T}/>
    <circle cx="63" cy="66" r="10" fill="#fff" fill-opacity=".55" ${T}/><circle cx="87" cy="66" r="10" fill="#fff" fill-opacity=".55" ${T}/><path d="M73 66 h4" ${T}/>
    ${mod.ojos || '<circle cx="63" cy="67" r="2.6" fill="#231f20"/><circle cx="87" cy="67" r="2.6" fill="#231f20"/>'}
    ${mod.cejas || '<path d="M56 52 q7 -4 13 -1 M81 51 q7 -3 13 1" fill="none" ' + T + '/>'}
    <circle cx="58" cy="80" r="1.3" fill="#b5651d"/><circle cx="62" cy="83" r="1.3" fill="#b5651d"/><circle cx="92" cy="80" r="1.3" fill="#b5651d"/><circle cx="88" cy="83" r="1.3" fill="#b5651d"/>
    ${mod.boca || '<path d="M68 86 h14" fill="none" ' + T + '/>'}`;
  const brazo = d => `<path d="${d}" fill="none" stroke="${playera}" stroke-width="9" stroke-linecap="round"/><path d="${d}" fill="none" ${T}/>`;
  const mano = (x, y) => `<circle cx="${x}" cy="${y}" r="5" fill="${piel}" ${T}/>`;
  const P = {
    pensando: { extra: brazo('M94 110 C104 118 100 100 90 92') + mano(88, 90) + brazo('M56 110 C50 126 48 136 50 146') + mano(50, 147),
      cejas: `<path d="M56 50 q7 -6 13 -2 M81 54 q7 0 13 -2" fill="none" ${T}/>`, boca: `<path d="M69 87 q6 -2 12 0" fill="none" ${T}/>` },
    brazos: { extra: brazo('M56 110 C60 126 82 128 94 120') + brazo('M94 110 C90 126 68 128 56 120') + mano(94, 120) + mano(56, 120),
      cejas: `<path d="M56 50 l13 5 M94 50 l-13 5" fill="none" ${T}/>`, boca: `<path d="M68 88 q4 -3 7 0 q4 3 7 0" fill="none" ${T}/>` },
    papeles: { extra: `<g transform="rotate(-6 75 128)"><rect x="48" y="112" width="54" height="10" fill="#fff" ${T}/><rect x="46" y="121" width="58" height="10" fill="#fff" ${T}/><rect x="49" y="130" width="52" height="10" fill="#fff" ${T}/><rect x="47" y="102" width="56" height="10" fill="#fff" ${T}/></g>` + mano(46, 126) + mano(104, 120) +
      `<path d="M112 42 q4 8 0 12 q-4 -4 0 -12z" fill="#8fc1d4" ${T}/>`, boca: `<path d="M68 87 q3 -3 5 0 q3 3 5 0 q3 -3 5 0" fill="none" ${T}/>`,
      cejas: `<path d="M56 54 q7 -6 13 -4 M81 50 q7 -2 13 4" fill="none" ${T}/>` },
    senalando: { extra: brazo('M94 110 C108 100 118 84 124 70') + mano(125, 68) + `<path d="M125 63 l3 -9" ${T}/>` + brazo('M56 110 C50 126 48 136 50 146') + mano(50, 147),
      boca: `<path d="M67 84 q8 10 16 0 z" fill="#8a2f2f" ${T}/>`, cejas: `<path d="M56 49 q7 -5 13 -2 M81 47 q7 -3 13 2" fill="none" ${T}/>` },
    oficio: { extra: `<rect x="44" y="92" width="62" height="44" rx="2" fill="#fff" ${T}/><path d="M52 102 h30 M52 110 h46 M52 118 h40 M52 126 h22" fill="none" stroke="#8b8b8b" stroke-width="2"/><text x="96" y="104" font-size="7" font-family="Arial" font-weight="700" fill="#c0392b" text-anchor="end">URGENTE</text>` + mano(44, 112) + mano(106, 112),
      cejas: `<path d="M55 46 q8 -6 14 0 M81 46 q8 -6 14 0" fill="none" ${T}/>`, ojos: `<circle cx="63" cy="69" r="2.6" fill="#231f20"/><circle cx="87" cy="69" r="2.6" fill="#231f20"/>`, boca: '' },
    sorpresa: { extra: brazo('M56 110 C48 100 46 90 50 80') + mano(50, 78) + brazo('M94 110 C102 100 104 90 100 80') + mano(100, 78),
      ojos: `<circle cx="63" cy="66" r="3.6" fill="#231f20"/><circle cx="87" cy="66" r="3.6" fill="#231f20"/>`, boca: `<ellipse cx="75" cy="87" rx="4.5" ry="6" fill="#8a2f2f" ${T}/>`,
      cejas: `<path d="M56 46 q7 -6 13 -3 M81 43 q7 -3 13 3" fill="none" ${T}/>` }
  };
  const m = P[pose] || P.pensando;
  return `<svg class="lupita" viewBox="0 0 150 205" role="img" aria-label="Ilustración: Lupita">${masaPelo}${rizos}${cuerpo}${cara(m)}${fleco}${m.extra || ''}</svg>`;
}
const POSES = ['oficio', 'senalando', 'papeles', 'pensando', 'brazos', 'sorpresa', 'pensando', 'oficio', 'brazos', 'senalando', 'papeles', 'sorpresa'];

/* ── Datos de la agenda ── */
const mesActualAgenda = () => { const m = hoy().slice(0, 7); return AGENDA_MESES.includes(m) ? m : AGENDA_MESES[0]; };
const nombreMes = m => NOMBRE_MES[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4);
const AREAS = [['administrativa', 'Administrativa'], ['pedagogica', 'Pedagógica'], ['convivencia', 'Convivencia']];

function eventosSep(fecha) { return AGENDA_SEP.filter(([a, b]) => fecha >= a && fecha <= b); }
function eventosSepMes(mes) { return AGENDA_SEP.filter(([a, b]) => a.slice(0, 7) <= mes && b.slice(0, 7) >= mes); }

function tareasMes(mes) {
  const guardadas = Datos.lista('Agenda').filter(x => x.mes === mes);
  const porId = {};
  guardadas.forEach(x => { porId[x.id] = x; });
  const out = { administrativa: [], pedagogica: [], convivencia: [] };
  AREAS.forEach(([area], i) => {
    (AGENDA_TAREAS[mes] ? AGENDA_TAREAS[mes][i] : []).forEach((texto, j) => {
      const id = `sug-${mes}-${area.slice(0, 3)}-${j}`;
      const g = porId[id];
      out[area].push(Object.assign({ id, mes, area, texto, fecha: '', hecho: 'NO', origen: 'sugerida', oculto: 'NO' }, g || {}));
    });
    guardadas.filter(x => x.area === area && x.origen === 'propia').sort((a, b) => (a.fecha || '9') < (b.fecha || '9') ? -1 : 1).forEach(x => out[area].push(x));
  });
  Object.keys(out).forEach(k => { out[k] = out[k].filter(t => t.oculto !== 'SI'); });
  return out;
}
const notaMes = mes => (Datos.obtener('Agenda', 'nota-' + mes) || {}).texto || '';
const fraseMes = mes => (Datos.obtener('Agenda', 'frase-' + mes) || {}).texto || AGENDA_FRASES[mes] || '';
function imagenFila(mes) {
  const ok = f => f && f.oculto !== 'SI' && f.texto;
  const propia = Datos.obtener('Agenda', 'img-' + mes);
  if (ok(propia)) return propia;
  const todos = Datos.obtener('Agenda', 'img-todos');
  return ok(todos) ? todos : null;
}
/* Carga la imagen elegida por la directora (guardada cifrada en el equipo después de la primera descarga) */
async function cargarImagenMes(mes) {
  const f = imagenFila(mes);
  const caja = $('#agenda-ilustra');
  if (!f || !caja) return;
  const clave = 'img:' + f.id + ':' + f.actualizado;
  try {
    let url = await Boveda.leer(clave);
    if (!url) { url = (await Datos.llamarConSesion('imagenAgenda', { id: f.id })).dataUrl; await Boveda.guardar(clave, url); }
    if ($('#agenda-ilustra') && ui.agendaMes === mes) $('#agenda-ilustra').innerHTML = `<img src="${esc(url)}" alt="Imagen del mes">`;
  } catch (e) { /* sin internet: se queda la ilustración de respaldo */ }
}

/* ── Ventana de la agenda ── */
VENTANAS.agenda = ({ mes }) => {
  const m = mes || ui.agendaMes || mesActualAgenda();
  ui.agendaMes = m;
  const i = AGENDA_MESES.indexOf(m);
  const tareas = tareasMes(m);
  const total = Object.values(tareas).reduce((n, l) => n + l.length, 0);
  const hechas = Object.values(tareas).reduce((n, l) => n + l.filter(t => t.hecho === 'SI').length, 0);
  return {
    titulo: 'Agenda ' + AGENDA_CICLO,
    ancha: true,
    cuerpo: `<div class="agenda-nav">
        <button class="icono-b" data-accion="agenda-mes" data-mes="${AGENDA_MESES[i - 1] || ''}" ${i ? '' : 'disabled'} aria-label="Mes anterior">${ICONO.atras}</button>
        <select data-accion-cambio="agenda-ir" aria-label="Elegir mes">${opciones(AGENDA_MESES.map(x => [x, nombreMes(x)]), m)}</select>
        <button class="icono-b girado" data-accion="agenda-mes" data-mes="${AGENDA_MESES[i + 1] || ''}" ${i < AGENDA_MESES.length - 1 ? '' : 'disabled'} aria-label="Mes siguiente">${ICONO.atras}</button>
      </div>
      <article class="imprimible agenda-mes">
        <header class="agenda-portada">
          <div class="agenda-ilustra" id="agenda-ilustra">${lupita(POSES[i % POSES.length])}</div>
          <div><p class="agenda-ciclo">${esc((Datos.S.plantel || {}).nombre || '')} · Ciclo ${AGENDA_CICLO}</p>
            <h1>${esc(nombreMes(m))}</h1>
            <p class="agenda-frase">${esc(fraseMes(m))}</p>
            <p class="agenda-avance no-imprimir">${hechas} de ${total} tareas hechas · <button class="enlace" data-abrir="agendaEditar" data-id="${m}">Cambiar imagen y frase</button></p></div>
        </header>
        ${calendarioMes(m)}
        <div class="agenda-areas">${AREAS.map(([area, titulo]) => `<section class="agenda-area area-${area}"><h2>${titulo}</h2>
          <ul>${tareas[area].map(t => itemTarea(t)).join('')}</ul>
          <form data-form="agenda-tarea" data-mes="${m}" data-area="${area}" class="agenda-agregar no-imprimir">
            <input name="texto" required maxlength="300" placeholder="Agregar tarea"><input type="date" name="fecha" aria-label="Fecha (opcional)">
            <button class="btn chico">Agregar</button></form>
          <ul class="solo-imprimir lineas"><li></li><li></li></ul></section>`).join('')}</div>
        <section class="agenda-notas"><h2>Notas del mes</h2>
          <form data-form="agenda-nota" data-mes="${m}" class="no-imprimir pila"><textarea name="texto" rows="4" maxlength="5000" placeholder="Acuerdos, ideas, pendientes sueltos…">${esc(notaMes(m))}</textarea><button class="btn chico">Guardar nota</button></form>
          <div class="solo-imprimir pre">${esc(notaMes(m))}</div><ul class="solo-imprimir lineas"><li></li><li></li><li></li><li></li></ul></section>
        <p class="nota agenda-fuente">Fechas del Calendario Escolar 2026-2027 (DOF, 15 de julio de 2026). Si tu autoridad ajusta alguna fecha para el CAI, agrégala como tarea con fecha.</p>
      </article>
      <div class="botones no-imprimir"><button class="btn primario" data-accion="imprimir">Imprimir este mes</button></div>`,
    despues: () => cargarImagenMes(m)
  };
};

/* Cambiar la imagen y la frase de un mes */
VENTANAS.agendaEditar = ({ id }) => {
  const mes = id;
  const f = Datos.obtener('Agenda', 'img-' + mes);
  const propia = f && f.oculto !== 'SI' && f.texto;
  const g = Datos.obtener('Agenda', 'img-todos');
  const general = !!(g && g.oculto !== 'SI' && g.texto);
  return {
    titulo: 'Imagen y frase de ' + nombreMes(mes),
    cuerpo: `<form data-form="agenda-editar" data-mes="${mes}" class="pila">
      <label>Nueva imagen (PNG, JPG o WEBP)<input type="file" name="imagen" accept="image/png,image/jpeg,image/webp"></label>
      <label class="casilla"><input type="checkbox" name="todos" value="1"> Usar esta imagen en todos los meses que no tengan una propia</label>
      <label>Frase del mes<textarea name="frase" rows="3" maxlength="300">${esc(fraseMes(mes))}</textarea></label>
      <p class="nota">La imagen se ajusta sola a un tamaño ligero y se guarda en el Drive del CAI. Necesitas internet para subirla.</p>
      <div class="botones"><button class="btn primario grande">Guardar</button></div>
    </form>
    <div class="botones">
      ${propia ? `<button class="btn" data-accion="agenda-quitar-imagen" data-mes="${mes}">Quitar la imagen de este mes</button>` : ''}
      ${general ? `<button class="btn" data-accion="agenda-quitar-imagen" data-mes="*">Quitar la imagen general</button>` : ''}
      <button class="btn" data-accion="agenda-frase-original" data-mes="${mes}">Volver a la frase original</button>
    </div>`
  };
};

function itemTarea(t) {
  return `<li class="tarea ${t.hecho === 'SI' ? 'hecha' : ''}">
    <button class="check-tarea" data-accion="agenda-hecho" data-id="${esc(t.id)}" aria-label="${t.hecho === 'SI' ? 'Marcar como no hecha' : 'Marcar como hecha'}"></button>
    <span class="tarea-texto">${esc(t.texto)}${t.fecha ? ` <small>${esc(fmtFCorta(t.fecha))}</small>` : ''}</span>
    <span class="tarea-botones no-imprimir">
      <button class="mini" data-accion="agenda-pendiente" data-id="${esc(t.id)}" title="Pasar a Mis pendientes" aria-label="Pasar a Mis pendientes">${ICONO.pendientes}</button>
      <button class="mini" data-accion="agenda-quitar" data-id="${esc(t.id)}" title="Quitar" aria-label="Quitar de la agenda">${ICONO.cerrar}</button>
    </span></li>`;
}

function calendarioMes(m) {
  const [y, mo] = m.split('-').map(Number);
  const primero = new Date(y, mo - 1, 1);
  const dias = new Date(y, mo, 0).getDate();
  const hueco = (primero.getDay() + 6) % 7; // lunes primero
  const pend = {};
  misPendientes().filter(p => p.fechaLimite && p.fechaLimite.slice(0, 7) === m && p.estado !== 'Cerrado').forEach(p => { (pend[p.fechaLimite] = pend[p.fechaLimite] || []).push(p); });
  Datos.lista('Agenda').filter(x => x.mes === m && x.fecha && x.oculto !== 'SI' && x.hecho !== 'SI').forEach(x => { (pend[x.fecha] = pend[x.fecha] || []).push({ compromiso: x.texto }); });
  let celdas = '';
  for (let k = 0; k < hueco; k++) celdas += '<div class="dia-cal vacio-cal"></div>';
  for (let d = 1; d <= dias; d++) {
    const f = `${m}-${pad(d)}`;
    const ev = eventosSep(f);
    const dow = (hueco + d - 1) % 7;
    const tipo = ev.length ? ev[0][2] : '';
    celdas += `<button class="dia-cal ${tipo ? 't-' + tipo : ''} ${dow > 4 ? 'finde' : ''} ${f === hoy() ? 'hoy-cal' : ''} ${f === ui.agendaDia ? 'elegido' : ''}" data-accion="agenda-dia" data-fecha="${f}"
      aria-label="${d} ${ev.map(e => e[3]).join(', ')}${pend[f] ? ', ' + pend[f].length + ' pendiente(s)' : ''}"><span>${d}</span>${pend[f] ? '<i class="punto"></i>' : ''}</button>`;
  }
  const lista = eventosSepMes(m);
  const sel = ui.agendaDia && ui.agendaDia.slice(0, 7) === m ? ui.agendaDia : '';
  return `<section class="agenda-cal">
    <div class="cal-cab">${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map(x => `<span>${x}</span>`).join('')}</div>
    <div class="cal-grid">${celdas}</div>
    <ul class="cal-fechas">${lista.map(([a, b, t, x]) => `<li><i class="marca t-${t}"></i><b>${esc(a === b ? fmtFCorta(a) : fmtFCorta(a) + ' al ' + fmtFCorta(b))}</b> ${esc(x)}</li>`).join('') || '<li>Sin fechas oficiales este mes.</li>'}</ul>
    ${sel ? `<div class="dia-detalle no-imprimir"><h3>${esc(fmtDia(sel))}</h3>
      <ul>${eventosSep(sel).map(e => `<li><i class="marca t-${e[2]}"></i>${esc(e[3])}</li>`).join('')}${(pend[sel] || []).map(p => `<li><i class="marca t-propio"></i>${esc(p.compromiso)}</li>`).join('')}</ul>
      <button class="btn chico" data-abrir="recordatorio" data-fecha="${sel}">+ Recordatorio este día</button></div>` : ''}
  </section>`;
}

/* ── Acciones y formularios de la agenda ── */
function tareaPorId(id) {
  const g = Datos.obtener('Agenda', id);
  if (g) return g;
  const mt = id.match(/^sug-(\d{4}-\d{2})-(adm|ped|con)-(\d+)$/);
  if (!mt) return null;
  const i = { adm: 0, ped: 1, con: 2 }[mt[2]];
  return { id, mes: mt[1], area: AREAS[i][0], texto: AGENDA_TAREAS[mt[1]][i][Number(mt[3])], fecha: '', hecho: 'NO', origen: 'sugerida', oculto: 'NO' };
}
async function guardarTarea(t, cambios) {
  await Datos.accion('Agenda', 'guardar', Object.assign({}, { id: t.id, mes: t.mes, area: t.area, texto: t.texto, fecha: t.fecha || '', hecho: t.hecho || 'NO', origen: t.origen, oculto: t.oculto || 'NO' }, cambios));
}

Object.assign(ACCIONES, {
  async 'agenda-quitar-imagen'(el) {
    await Datos.llamarConSesion('subirImagenAgenda', { mes: el.dataset.mes, quitar: true });
    await Datos.sincronizar();
    aviso('Imagen quitada.');
    Modal.atras();
  },
  async 'agenda-frase-original'(el) {
    const mes = el.dataset.mes;
    await Datos.accion('Agenda', 'guardar', { id: 'frase-' + mes, mes, area: 'frase', texto: '', fecha: '', hecho: 'NO', origen: 'propia', oculto: 'NO' });
    aviso('Frase original restaurada.');
    Modal.atras();
  },
  'agenda-mes'(el) { if (el.dataset.mes) { ui.agendaMes = el.dataset.mes; ui.agendaDia = ''; Modal.reemplazar('agenda', { mes: el.dataset.mes }); } },
  'agenda-dia'(el) { ui.agendaDia = ui.agendaDia === el.dataset.fecha ? '' : el.dataset.fecha; Modal.pintar(false); },
  async 'agenda-hecho'(el) { const t = tareaPorId(el.dataset.id); await guardarTarea(t, { hecho: t.hecho === 'SI' ? 'NO' : 'SI' }); Modal.pintar(false); },
  async 'agenda-quitar'(el) { const t = tareaPorId(el.dataset.id); await guardarTarea(t, { oculto: 'SI' }); aviso('Tarea quitada de la agenda.'); Modal.pintar(false); },
  async 'agenda-pendiente'(el) {
    const t = tareaPorId(el.dataset.id);
    await Datos.accion('Pendientes', 'crear', { id: Seg.uuid(), registroId: '', compromiso: t.texto, responsableId: yo().id, fechaLimite: t.fecha || '', hora: '', avisoMin: 0, nota: 'Desde la agenda de ' + nombreMes(t.mes), confidencial: 'NO' });
    aviso('Pasó a Mis pendientes' + (t.fecha ? ' y a tu calendario.' : '. Ponle fecha si quieres verla en tu calendario.'));
  }
});

Object.assign(FORMS, {
  async 'agenda-editar'(f, fd) {
    const mes = f.dataset.mes;
    const file = f.querySelector('[name=imagen]').files[0];
    if (file) {
      if (!/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error('Elige una imagen PNG, JPG o WEBP.');
      const url = URL.createObjectURL(file);
      try {
        const dataUrl = await reducirImagen(url, file.type);
        aviso('Subiendo imagen…');
        await Datos.llamarConSesion('subirImagenAgenda', { mes: fd.get('todos') ? '*' : mes, dataUrl });
      } finally { URL.revokeObjectURL(url); }
    }
    const frase = String(fd.get('frase') || '').trim();
    if (frase !== fraseMes(mes)) await Datos.accion('Agenda', 'guardar', { id: 'frase-' + mes, mes, area: 'frase', texto: frase, fecha: '', hecho: 'NO', origen: 'propia', oculto: 'NO' });
    await Datos.sincronizar();
    aviso('Listo.');
    Modal.atras();
  },
  async 'agenda-tarea'(f, fd) {
    const fecha = fd.get('fecha') || '';
    await Datos.accion('Agenda', 'guardar', { id: Seg.uuid(), mes: f.dataset.mes, area: f.dataset.area, texto: String(fd.get('texto')).trim(), fecha, hecho: 'NO', origen: 'propia', oculto: 'NO' });
    Modal.pintar(false);
  },
  async 'agenda-nota'(f, fd) {
    await Datos.accion('Agenda', 'guardar', { id: 'nota-' + f.dataset.mes, mes: f.dataset.mes, area: 'nota', texto: String(fd.get('texto')).trim(), fecha: '', hecho: 'NO', origen: 'propia', oculto: 'NO' });
    aviso('Nota guardada.');
  }
});

document.addEventListener('change', e => {
  if (e.target.dataset && e.target.dataset.accionCambio === 'agenda-ir') { ui.agendaMes = e.target.value; ui.agendaDia = ''; Modal.reemplazar('agenda', { mes: e.target.value }); }
});
