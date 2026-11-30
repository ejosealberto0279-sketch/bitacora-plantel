/* Bitácora del plantel – cifrado local y bóveda (IndexedDB)
 * Todo lo que se guarda en el equipo va cifrado con AES-GCM 256.
 * La clave se deriva del PIN (PBKDF2, 250 000 rondas) y solo vive en memoria mientras la app está desbloqueada. */
'use strict';

const Seg = (() => {
  const enc = new TextEncoder();
  const dec = new TextDecoder();

  function aB64(buf) {
    const b = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let s = '';
    for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function deB64(s) {
    const bin = atob(s);
    const b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    return b;
  }
  async function sha256Hex(data) {
    const d = typeof data === 'string' ? enc.encode(data) : data;
    const h = await crypto.subtle.digest('SHA-256', d);
    return [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  async function derivar(pin, sal) {
    const base = await crypto.subtle.importKey('raw', enc.encode(pin), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sal, iterations: 250000, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function cifrar(clave, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, clave, enc.encode(JSON.stringify(obj)));
    return { iv: aB64(iv), ct: aB64(ct) };
  }
  async function descifrar(clave, paq) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(paq.iv) }, clave, deB64(paq.ct));
    return JSON.parse(dec.decode(pt));
  }
  function uuid() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const b = crypto.getRandomValues(new Uint8Array(16));
    b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
    const h = [...b].map(x => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }
  return { aB64, deB64, sha256Hex, derivar, cifrar, descifrar, uuid };
})();

/* Una bóveda por usuario y plantel en este equipo. */
const Boveda = (() => {
  let db = null;
  let clave = null;
  let nombreDb = '';

  function abrir(nombre) {
    return new Promise((res, rej) => {
      const r = indexedDB.open(nombre, 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  function tx(modo, fn) {
    return new Promise((res, rej) => {
      const t = db.transaction('kv', modo);
      const req = fn(t.objectStore('kv'));
      t.oncomplete = () => res(req ? req.result : undefined);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  const getRaw = k => tx('readonly', st => st.get(k));
  const putRaw = (k, v) => tx('readwrite', st => st.put(v, k));
  const delRaw = k => tx('readwrite', st => st.delete(k));
  const claves = () => tx('readonly', st => st.getAllKeys());

  async function nombreDe(apiUrl, usuario) {
    return 'bp_' + (await Seg.sha256Hex(apiUrl + '|' + usuario.toLowerCase())).slice(0, 24);
  }

  /* Registro (sin datos sensibles) de las cuentas usadas en este equipo */
  function cuentas() {
    try { return JSON.parse(localStorage.getItem('bp_cuentas') || '[]'); } catch (e) { return []; }
  }
  function recordarCuenta(c) {
    const l = cuentas().filter(x => !(x.apiUrl === c.apiUrl && x.usuario === c.usuario));
    l.unshift(c);
    try { localStorage.setItem('bp_cuentas', JSON.stringify(l.slice(0, 10))); } catch (e) { /* sin almacenamiento */ }
  }
  function olvidarCuenta(apiUrl, usuario) {
    const l = cuentas().filter(x => !(x.apiUrl === apiUrl && x.usuario === usuario));
    try { localStorage.setItem('bp_cuentas', JSON.stringify(l)); } catch (e) { /* nada */ }
  }

  async function existe(apiUrl, usuario) {
    nombreDb = await nombreDe(apiUrl, usuario);
    if (db) db.close();
    db = await abrir(nombreDb);
    return !!(await getRaw('meta'));
  }

  async function crear(apiUrl, usuario, pin) {
    await existe(apiUrl, usuario);
    const sal = crypto.getRandomValues(new Uint8Array(16));
    clave = await Seg.derivar(pin, sal);
    await putRaw('meta', { sal: Seg.aB64(sal), verificador: await Seg.cifrar(clave, 'bp-ok'), creada: new Date().toISOString() });
  }

  async function desbloquear(apiUrl, usuario, pin) {
    if (!(await existe(apiUrl, usuario))) return false;
    const meta = await getRaw('meta');
    const k = await Seg.derivar(pin, Seg.deB64(meta.sal));
    try {
      if ((await Seg.descifrar(k, meta.verificador)) !== 'bp-ok') return false;
      clave = k;
      return true;
    } catch (e) {
      return false;
    }
  }

  async function leer(k) {
    if (!clave) throw new Error('Bóveda bloqueada');
    const paq = await getRaw(k);
    return paq ? Seg.descifrar(clave, paq) : undefined;
  }
  async function guardar(k, obj) {
    if (!clave) throw new Error('Bóveda bloqueada');
    await putRaw(k, await Seg.cifrar(clave, obj));
  }
  const borrar = k => delRaw(k);

  /* Al cambiar el PIN se vuelve a cifrar todo con la clave nueva */
  async function cambiarPin(pinNuevo) {
    const lista = (await claves()).filter(k => k !== 'meta' && k !== 'llavero');
    const datos = {};
    for (const k of lista) datos[k] = await leer(k);
    const sal = crypto.getRandomValues(new Uint8Array(16));
    clave = await Seg.derivar(pinNuevo, sal);
    await putRaw('meta', { sal: Seg.aB64(sal), verificador: await Seg.cifrar(clave, 'bp-ok'), creada: new Date().toISOString() });
    for (const k of lista) await guardar(k, datos[k]);
  }

  async function exportar() {
    const out = { formato: 'bitacora-plantel-respaldo-cifrado', fecha: new Date().toISOString(), datos: {} };
    for (const k of await claves()) if (k !== 'llavero') out.datos[k] = await getRaw(k);
    return out;
  }

  async function eliminar() {
    if (db) db.close();
    db = null; clave = null;
    await new Promise(res => { const r = indexedDB.deleteDatabase(nombreDb); r.onsuccess = r.onerror = r.onblocked = () => res(); });
  }

  function bloquear() { clave = null; }
  const abierta = () => !!clave;

  /* Llavero del equipo: guarda el permiso de "equipo de confianza" y, si se activó la huella,
   * la contraseña. Se cifra con una llave del navegador que no se puede extraer ni copiar a otro equipo. */
  async function llaveroLeer() {
    if (!db) return null;
    const ll = await getRaw('llavero');
    if (!ll) return null;
    try { return await Seg.descifrar(ll.kdev, ll.paq); } catch (e) { return null; }
  }
  async function llaveroGuardar(datos) {
    const ll = await getRaw('llavero');
    const kdev = (ll && ll.kdev) || await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await putRaw('llavero', { kdev, paq: await Seg.cifrar(kdev, datos) });
  }

  return { cuentas, recordarCuenta, olvidarCuenta, existe, crear, desbloquear, leer, guardar, borrar, cambiarPin, exportar, eliminar, bloquear, abierta, llaveroLeer, llaveroGuardar };
})();

/* Huella o rostro del celular (WebAuthn, autenticador del propio equipo) */
const Huella = {
  async disponible() {
    try {
      return !!(window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable &&
        await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable());
    } catch (e) { return false; }
  },
  async registrar(usuario, nombre) {
    const cred = await navigator.credentials.create({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      rp: { name: 'Bitácora del plantel' },
      user: { id: crypto.getRandomValues(new Uint8Array(16)), name: usuario, displayName: nombre || usuario },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      attestation: 'none', timeout: 60000
    } });
    return Seg.aB64(cred.rawId);
  },
  async verificar(credId) {
    await navigator.credentials.get({ publicKey: {
      challenge: crypto.getRandomValues(new Uint8Array(32)),
      allowCredentials: [{ type: 'public-key', id: Seg.deB64(credId), transports: ['internal'] }],
      userVerification: 'required', timeout: 60000
    } });
    return true;
  }
};
