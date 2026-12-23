'use strict';
// ============================================================
//  Refracción: la ley de Snell · práctica de laboratorio
//  Estado y manejo del banco. El dibujo está en banco.js y el
//  guion y el cuaderno, en cuaderno.js.
//
//  Criterio: la física es la de verdad (Snell y Fresnel con el
//  índice de cada pieza a 650 nm) y no hay ruido inventado. Lo que
//  hace bailar las medidas es lo que pasa en un laboratorio: cómo
//  coloca el alumno el disco y cómo lee una escala de 1°.
// ============================================================

const REDUCIDO = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const CLAVE_TEMA = 'sim-practica-snell-tema';
const TH_MAX = 89;

// ── Estado ─────────────────────────────────────────────────
const E = {
    nivel: 'guiada', curso: 'eso', tema: 'claro', fijo: false, pieza: METACRILATO,
    th: 0, enDisco: null, vuelta: false, laser: false, luz: true, ondas: false,
    lupa: { fi: 0, pega: 'sal' }, cogida: null,
    aviso: null, bloqueado: false, panX: 0,
};
let ahora = 0;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const guiada = () => E.nivel === 'guiada';
const pasoGuion = () => (guiada() ? pasoActual() : 0);

// ── Parámetros del enlace ──────────────────────────────────
function listaPiezas() { return guiada() ? [METACRILATO] : [METACRILATO].concat(PIEZAS_LIBRE); }
function leerParametros() {
    const p = new URLSearchParams(location.search);
    if (p.get('nivel') === 'libre') E.nivel = 'libre';
    if (/^bach/i.test(p.get('curso') || '')) E.curso = 'bach';
    const pedida = listaPiezas().find(q => q.id === String(p.get('pieza') || '').toUpperCase() || (q.id === 'M' && /^m/i.test(p.get('pieza') || '')));
    E.pieza = pedida || METACRILATO;
    E.fijo = p.get('fijo') === '1' && !!pedida;
    let tema = p.get('tema');
    const valido = t => ['claro', 'oscuro', 'contraste'].includes(t);
    if (!valido(tema)) { try { tema = localStorage.getItem(CLAVE_TEMA); } catch (e) { tema = null; } }
    if (valido(tema)) E.tema = tema;
}
function rellenarPiezas() {
    const sel = document.getElementById('select-pieza');
    sel.innerHTML = '';
    listaPiezas().forEach(q => { const o = document.createElement('option'); o.value = q.id; o.textContent = q.id === 'M' ? i18n.t('Metacrilato') : i18n.t('Pieza {n}', { n: q.id }); sel.appendChild(o); });
    sel.value = E.pieza.id;
}
function enlaceClase() {
    const u = new URL(location.href), p = new URLSearchParams();
    if (i18n.lang !== 'es') p.set('lang', i18n.lang);
    p.set('nivel', E.nivel); p.set('curso', E.curso); p.set('pieza', E.pieza.id); p.set('fijo', 1);
    u.search = p.toString(); u.hash = '';
    return u.toString();
}

// ── Empezar ────────────────────────────────────────────────
function reiniciar() {
    Object.assign(E, { th: 0, enDisco: null, vuelta: false, laser: false, luz: true, ondas: false, cogida: null, aviso: null, bloqueado: false });
    E.lupa = { fi: 0, pega: 'sal' };
    arrastre = null;
    cuadernoNuevo();
    dibujarBanco();
    prepararTeclasBanco();
    Object.keys(visto).forEach(k => delete visto[k]);
    pasoAnterior = -1;
    actualizarMandos();
    actualizarInterfaz();
}
function elegirPieza(id) {
    E.pieza = listaPiezas().find(q => q.id === id) || E.pieza;
    document.getElementById('select-pieza').value = E.pieza.id;
    reiniciar();
}

// Borrar el cuaderno pide un segundo toque (y recargar, el aviso del navegador)
const hayTrabajo = () => guiada() && !!(CU.tocado.colocada || Object.keys(CU.ok).some(k => CU.ok[k]) || Object.keys(CU.respOk).length);
let armado = null;
function conConfirmacion(boton, accion) {
    if (!hayTrabajo() || (armado && armado.boton === boton && ahora - armado.t < 5000)) {
        if (armado) armado.boton.classList.remove('confirma');
        armado = null; accion(); return;
    }
    if (armado) armado.boton.classList.remove('confirma');
    armado = { boton, t: ahora };
    boton.classList.add('confirma');
    aviso(i18n.t('Se borrará todo el cuaderno. Vuelve a pulsar para confirmarlo.'));
    setTimeout(() => { if (armado && armado.boton === boton && ahora - armado.t >= 4900) { boton.classList.remove('confirma'); armado = null; } }, 5100);
}
window.addEventListener('beforeunload', e => { if (hayTrabajo()) { e.preventDefault(); e.returnValue = ''; } });

// ── Avisos ─────────────────────────────────────────────────
function aviso(texto, tipo) { E.aviso = { txt: texto, t: ahora, tipo: tipo || 'aviso' }; anunciar(texto); }
let ultimoAnuncio = '';
function anunciar(texto) {
    const a = document.getElementById('anuncio');
    a.textContent = texto === ultimoAnuncio ? texto + ' ' : texto;
    ultimoAnuncio = a.textContent;
}
let chipAnterior = '';
function renderChip() {
    const chip = document.getElementById('chip');
    if (E.aviso && ahora - E.aviso.t > 5200) E.aviso = null;
    const txt = E.aviso ? E.aviso.txt : '', cls = 'estado ' + (E.aviso ? E.aviso.tipo : '');
    if (txt + cls === chipAnterior) return;
    chipAnterior = txt + cls;
    chip.hidden = !txt; chip.className = cls; chip.textContent = txt;
}

// ── Acciones sobre el material ─────────────────────────────
function girarA(th) {
    const n = clamp(Math.round(th * 2) / 2, -TH_MAX, TH_MAX);
    if (n === E.th) return;
    E.th = n;
    notarTotal();
}
// El técnico necesita saber si el alumno ha llegado a ver la reflexión total
function notarTotal() {
    if (E.enDisco && E.vuelta && E.laser) {
        const s = SN.salida(E.th, nActual());
        if (s.total) { CU.tocado.total = true; if (E.enDisco === 'B') CU.tocado.Btotal = true; }
    }
    if (E.enDisco === 'B' && E.laser && Math.abs(E.th) > 5) CU.tocado.B = true;
}
function alternarLaser() {
    E.laser = !E.laser; notarTotal();
    anunciar(i18n.t(E.laser ? 'Láser encendido.' : 'Láser apagado.'));
    if (guiada()) actualizarInterfaz();
}
function ponerPieza(id) {
    if (E.enDisco === id) return;
    E.enDisco = id; E.vuelta = false; E.cogida = null;
    if (id === 'A' && E.nivel === 'guiada') CU.tocado.colocada = true;
    notarTotal();
    anunciar(i18n.t('{p} colocada en el disco: cara plana sobre la línea 90-90.', { p: nombrePieza(piezaDe(id)) }));
    if (guiada()) actualizarInterfaz();
}
function darVuelta() {
    if (!E.enDisco) { aviso(i18n.t('Primero pon un semicilindro en el disco.')); return; }
    E.vuelta = !E.vuelta; notarTotal();
    anunciar(i18n.t(E.vuelta ? 'Semicilindro dado la vuelta: la luz entra por la cara curva.' : 'Semicilindro como al principio: la luz entra por la cara plana.'));
    actualizarMandos();
    if (guiada()) actualizarInterfaz();
}
function alternarLuz() { E.luz = !E.luz; actualizarMandos(); }
function alternarOndas() {
    E.ondas = !E.ondas; actualizarMandos();
    if (E.ondas) { CU.tocado.ondas = true; if (guiada()) actualizarInterfaz(); }
}
// La vista ampliada se pega al haz que tenga más cerca
function moverLupaA(fi) {
    const ang = haces().ang;
    let pega = null, mejor = 4;
    Object.keys(ang).forEach(k => { const d = difAng(ang[k], fi); if (d < mejor) { mejor = d; pega = k; } });
    E.lupa = { fi: pega ? ang[pega] : angN(fi), pega };
}

function describirInstrumentos() {
    const T = (s, v) => i18n.t(s, v), tr = haces(), p = E.enDisco ? piezaDe(E.enDisco) : null;
    const lee = a => { const k = angN(a - E.th); const m = Math.abs(k) <= 90 ? Math.abs(k) : 180 - Math.abs(k); return i18n.num(Math.round(m * 2) / 2, 1); };
    const out = [T('El disco está a {a}°.', { a: i18n.num(Math.abs(E.th), 1) })];
    out.push(p ? T('En el disco: {p}, {c}.', { p: nombrePieza(p), c: T(E.vuelta ? 'la luz entra por la cara curva' : 'la luz entra por la cara plana') }) : T('No hay ninguna pieza en el disco.'));
    if (!E.laser) out.push(T('El láser está apagado.'));
    else {
        if (tr.ang.sal != null) out.push(T('El rayo que sale toca la escala en {r}°.', { r: lee(tr.ang.sal) }));
        else out.push(T('No sale luz por la cara plana.'));
        if (tr.ang.refl != null && p) out.push(T('El reflejado toca la escala en {r}°.', { r: lee(tr.ang.refl) }));
    }
    aviso(out.join(' '), 'info');
}

// ── Bucle ──────────────────────────────────────────────────
const visto = {};
function cambia(clave, valor) { if (visto[clave] === valor) return false; visto[clave] = valor; return true; }
let previo = 0, pasoAnterior = -1;
function tic(t) {
    ahora = t; previo = t;
    if (!E.bloqueado) {
        try {
            const paso = pasoActual();
            if (paso !== pasoAnterior) { pasoAnterior = paso; actualizarInterfaz(); }
        } catch (err) { console.error(err); }
        // la vista ampliada sigue al haz al que está pegada
        if (E.lupa.pega) { const a = haces().ang[E.lupa.pega]; if (a != null) E.lupa.fi = a; }
        const est = [E.th, E.vuelta, E.enDisco, E.laser, E.luz, pasoAnterior === 8 ? 8 : 0, E.pieza.id].join('|');
        if (cambia('laser', E.laser)) renderLaser();
        if (cambia('taco', [E.enDisco, E.cogida ? E.cogida.id : '', E.pieza.id].join('|'))) renderTaco();
        if (cambia('disco', est)) { renderDisco(); document.getElementById('giro-lectura').textContent = i18n.num(Math.abs(E.th), 1) + '°'; }
        if (cambia('lupa', est + '|' + E.ondas + '|' + E.lupa.fi.toFixed(2))) renderLupa();
        if (cambia('arrastre', E.cogida ? E.cogida.x.toFixed(0) + ',' + E.cogida.y.toFixed(0) : '')) renderArrastre();
        if (cambia('pulso', objetoDelPaso())) renderPulso(posPulso(objetoDelPaso()));
        if (cambia('mandoPaso', botonDelPaso())) actualizarMandos();
    }
    if (E.ondas) moverCrestas(t);
    renderChip();
    requestAnimationFrame(tic);
}
// Objeto del banco que toca manejar en el paso guiado
function objetoDelPaso() {
    if (!guiada() || arrastre || E.bloqueado) return '';
    const paso = pasoActual();
    if (paso === 1) return 'piezaA';
    if (paso === 2 && !E.laser) return 'laser';
    if (paso === 2 && E.th !== 0) return 'pomo';
    if (paso === 3 && E.th === 0 && !CU.tocado.giro) return 'pomo';
    if (paso === 5 && E.lupa.pega !== 'refl' && !CU.tocado.lupa) return 'lupa';
    return '';
}
function botonDelPaso() {
    if (!guiada()) return '';
    const paso = pasoActual();
    if (paso === 6 && !E.ondas && !CU.tocado.ondas) return 'ondas';
    if (paso === 8 && !E.vuelta) return 'vuelta';
    return '';
}
function posPulso(q) {
    if (q === 'piezaA') { const p = O.P(SN.TCX.A, 40, 22); return { x: p[0], y: p[1], r: 52 }; }
    if (q === 'laser') { const p = O.P(74, 26, 90); return { x: p[0], y: p[1] - 4, r: 30 }; }
    if (q === 'pomo') { const a = (E.th + 72) * RAD, p = O.P(SN.XC + (SN.RD + 8) * Math.cos(a), SN.YC + (SN.RD + 8) * Math.sin(a), 22); return { x: p[0], y: p[1], r: 24 }; }
    if (q === 'lupa') { const p = rimPant(E.lupa.fi); return { x: p[0], y: p[1], r: 26 }; }
    return null;
}

// ── Ratón, dedo y teclado ──────────────────────────────────
let arrastre = null;
function puntoBanco(e) {
    const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY;
    return p.matrixTransform(svg.getScreenCTM().inverse());
}
function objetoEn(e) {
    const en = g => g && g.contains(e.target);
    if (en(capa.lupaMano)) return 'lupa';
    if (en(capa.interruptor)) return 'laser';
    const t = Object.keys(capa.enTaco || {}).find(id => en(capa.enTaco[id]));
    if (t) return 'taco:' + t;
    if (en(capa.asa)) return 'disco';
    const q = puntoBanco(e);
    if (enDisco(q.x, q.y)) return 'disco';
    return '';
}
function prepararPuntero() {
    const cont = document.getElementById('lienzo');
    cont.addEventListener('pointerdown', e => {
        if (E.bloqueado || e.button > 0 || arrastre) return;
        const q = puntoBanco(e), que = objetoEn(e);
        if (que === 'laser') { alternarLaser(); e.preventDefault(); return; }
        if (que === 'lupa') { arrastre = { que }; CU.tocado.lupa = true; }
        else if (que === 'disco') { arrastre = { que, a0: angDe(q.x, q.y), th0: E.th }; }
        else if (que.startsWith('taco:')) { const id = que.slice(5); arrastre = { que, id, x0: q.x, y0: q.y, movido: false }; }
        else return;
        arrastre.id2 = e.pointerId;
        try { cont.setPointerCapture(e.pointerId); } catch (err) { /* sin captura */ }
        cont.classList.add('cogiendo');
        e.preventDefault();
    });
    cont.addEventListener('pointermove', e => {
        const a = arrastre; if (!a || e.pointerId !== a.id2) return;
        const q = puntoBanco(e);
        if (a.que === 'lupa') moverLupaA(angDe(q.x, q.y));
        else if (a.que === 'disco') {
            let d = angN(angDe(q.x, q.y) - a.a0);
            girarA(a.th0 + d);
            if (Math.abs(E.th - a.th0) >= 1) CU.tocado.giro = true;
        } else if (a.que.startsWith('taco:')) {
            if (!a.movido && Math.hypot(q.x - a.x0, q.y - a.y0) < 5) return;
            a.movido = true; E.cogida = { id: a.id, x: q.x, y: q.y };
        }
    });
    const fin = e => {
        const a = arrastre; if (!a || (e.pointerId != null && e.pointerId !== a.id2)) return;
        arrastre = null; cont.classList.remove('cogiendo');
        if (a.que.startsWith('taco:')) {
            const c = E.cogida;
            E.cogida = null;
            if (!a.movido || (c && enDisco(c.x, c.y, SN.RD))) ponerPieza(a.id);
            else if (c) aviso(i18n.t('Suéltala sobre el disco: la marca del centro la deja centrada.'));
        }
        if (guiada()) actualizarInterfaz();
    };
    cont.addEventListener('pointerup', fin);
    cont.addEventListener('pointercancel', fin);
    // en el móvil, touch-action no basta dentro de un SVG: sin esto la página se desplaza y el gesto se cancela
    cont.addEventListener('touchstart', e => { const q = e.target.closest && e.target.closest('.coger'); if (q) e.preventDefault(); }, { passive: false });
    cont.addEventListener('touchmove', e => { if (arrastre) e.preventDefault(); }, { passive: false });
}
// Teclado, con el foco en cada objeto (se vuelve a preparar cada vez que se redibuja el banco)
function prepararTeclasBanco() {
    const lr = e => e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
    capa.discoG.onkeydown = e => {
        const d = lr(e); if (!d) return;
        girarA(E.th + d * (e.shiftKey ? 5 : .5)); CU.tocado.giro = true;
        anunciar(i18n.t('Disco a {a}°', { a: i18n.num(Math.abs(E.th), 1) }));
        if (guiada()) actualizarInterfaz();
        e.preventDefault();
    };
    capa.lupaMano.onkeydown = e => {
        const d = lr(e); if (!d) return;
        CU.tocado.lupa = true;
        // con el teclado salta de haz en haz; si no hay más, se mueve 2°
        const ang = haces().ang, orden = Object.keys(ang).map(k => ({ k, a: ang[k] })).sort((x, y) => angN(x.a - E.lupa.fi) - angN(y.a - E.lupa.fi));
        const sig = d > 0 ? orden.find(o => angN(o.a - E.lupa.fi) > 1) : orden.slice().reverse().find(o => angN(o.a - E.lupa.fi) < -1);
        if (sig && !e.shiftKey) E.lupa = { fi: sig.a, pega: sig.k };
        else E.lupa = { fi: angN(E.lupa.fi + d * 2), pega: null };
        anunciar(i18n.t({ ent: 'Vista ampliada sobre el rayo que entra.', sal: 'Vista ampliada sobre el rayo que sale.', refl: 'Vista ampliada sobre el rayo reflejado.' }[E.lupa.pega] || 'Vista ampliada sobre la escala.'));
        e.preventDefault();
    };
}

// ── Botones y cabecera ─────────────────────────────────────
function actualizarMandos() {
    document.querySelectorAll('button[data-parte]').forEach(b => b.setAttribute('aria-pressed', (b.dataset.parte === 'der') === (E.panX > 100)));
    const llama = botonDelPaso();
    document.querySelectorAll('[data-mando]').forEach(b => {
        const m = b.dataset.mando;
        b.setAttribute('aria-pressed', String(m === 'luz' ? E.luz : m === 'ondas' ? E.ondas : E.vuelta));
        b.classList.toggle('llama', m === llama);
    });
}
function setNivel(n) {
    E.nivel = n;
    document.body.classList.toggle('nivel-guiada', n === 'guiada');
    document.body.classList.toggle('nivel-libre', n === 'libre');
    document.getElementById('nivel-guiada').setAttribute('aria-pressed', n === 'guiada');
    document.getElementById('nivel-libre').setAttribute('aria-pressed', n === 'libre');
}
function setCurso(c) {
    E.curso = c;
    document.body.classList.toggle('curso-eso', c === 'eso');
    document.body.classList.toggle('curso-bach', c === 'bach');
    document.getElementById('curso-eso').setAttribute('aria-pressed', c === 'eso');
    document.getElementById('curso-bach').setAttribute('aria-pressed', c === 'bach');
}
function setTema(tema, guardar) {
    E.tema = tema;
    document.body.dataset.tema = tema;
    document.querySelectorAll('.menu-temas button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tema === tema));
    if (guardar) { try { localStorage.setItem(CLAVE_TEMA, tema); } catch (e) { /* sin almacenamiento */ } }
}
function actualizarInterfaz() {
    renderGuion();
    renderCuaderno();
    document.getElementById('libre-pieza').textContent = E.pieza.id === 'M' ? i18n.t('Metacrilato') : i18n.t('Pieza n.º {n}', { n: E.pieza.id });
}
function prepararControles() {
    const sel = document.getElementById('select-pieza');
    rellenarPiezas();
    sel.addEventListener('change', () => elegirPieza(sel.value));
    sel.disabled = E.fijo;
    document.body.classList.toggle('fijo', E.fijo);
    const cambiarNivel = n => {
        if (E.nivel === n) return;
        setNivel(n);
        const lista = listaPiezas();
        E.pieza = guiada() ? METACRILATO : lista[1 + Math.floor(Math.random() * (lista.length - 1))];
        rellenarPiezas(); reiniciar();
    };
    document.getElementById('nivel-guiada').addEventListener('click', () => cambiarNivel('guiada'));
    const bLibre = document.getElementById('nivel-libre');
    bLibre.addEventListener('click', () => { if (E.nivel !== 'libre') conConfirmacion(bLibre, () => cambiarNivel('libre')); });
    const cambiarCurso = c => { if (E.curso === c) return; setCurso(c); if (!CU.ok.n1) { CU.rectaOk = false; } actualizarInterfaz(); };
    document.getElementById('curso-eso').addEventListener('click', () => cambiarCurso('eso'));
    document.getElementById('curso-bach').addEventListener('click', () => cambiarCurso('bach'));
    const bRe = document.getElementById('btn-reiniciar');
    bRe.addEventListener('click', () => conConfirmacion(bRe, reiniciar));
    document.querySelectorAll('[data-girar]').forEach(b => b.addEventListener('click', () => {
        girarA(E.th + (+b.dataset.girar) * .5); CU.tocado.giro = true;
        anunciar(i18n.t('Disco a {a}°', { a: i18n.num(Math.abs(E.th), 1) }));
        if (guiada()) actualizarInterfaz();
    }));
    document.querySelectorAll('button[data-parte]').forEach(b => b.addEventListener('click', () => { E.panX = b.dataset.parte === 'der' ? 206 : 0; ajustar(); actualizarMandos(); }));
    document.querySelectorAll('[data-mando]').forEach(b => b.addEventListener('click', () => {
        const m = b.dataset.mando;
        if (m === 'luz') alternarLuz(); else if (m === 'ondas') alternarOndas(); else darVuelta();
    }));

    // menú de ajustes
    const menu = document.getElementById('menu-ajustes'), bAj = document.getElementById('btn-ajustes');
    const cerrar = () => { menu.hidden = true; bAj.setAttribute('aria-expanded', 'false'); };
    bAj.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; bAj.setAttribute('aria-expanded', String(!menu.hidden)); });
    document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) cerrar(); });
    document.addEventListener('keydown', e => {
        if (e.key !== 'Escape') return;
        if (!menu.hidden) { cerrar(); bAj.focus(); } else cerrarGrafica();
    });
    menu.querySelectorAll('.menu-temas button').forEach(b => b.addEventListener('click', () => setTema(b.dataset.tema, true)));
    document.getElementById('btn-azar').addEventListener('click', () => {
        if (guiada()) { cerrar(); return; }
        const l = PIEZAS_LIBRE.filter(m => m !== E.pieza); elegirPieza(l[Math.floor(Math.random() * l.length)].id); cerrar();
    });
    document.getElementById('btn-describir').addEventListener('click', () => { describirInstrumentos(); cerrar(); });
    document.getElementById('btn-enlace').addEventListener('click', () => {
        const url = enlaceClase(), nota = document.getElementById('nota-enlace');
        const hecho = () => { nota.textContent = i18n.t('Enlace copiado.'); anunciar(i18n.t('Enlace copiado.')); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(hecho, () => { nota.textContent = url; });
        else nota.textContent = url;
    });
    document.getElementById('btn-pantalla').addEventListener('click', () => {
        if (document.fullscreenElement) document.exitFullscreen();
        else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    });
    const sello = document.getElementById('sello');
    if (['en', 'ca', 'eu', 'gl', 'va', 'pt'].includes(i18n.lang)) sello.href = 'https://simulaciencia.es/' + i18n.lang + '/';

    // pestañas del móvil
    const pest = p => {
        document.body.dataset.pestana = p;
        document.getElementById('tab-guion').setAttribute('aria-selected', p === 'guion');
        document.getElementById('tab-cuaderno').setAttribute('aria-selected', p === 'cuaderno');
    };
    document.getElementById('tab-guion').addEventListener('click', () => pest('guion'));
    document.getElementById('tab-cuaderno').addEventListener('click', () => pest('cuaderno'));
    pest('cuaderno');
}

// ── Tamaño: el diseño de 1366 × 768 se escala entero ───────
function ajustar(sinTransicion) {
    const raiz = document.documentElement;
    const vw = Math.min(window.innerWidth, raiz.clientWidth || window.innerWidth), vh = Math.min(window.innerHeight, raiz.clientHeight || window.innerHeight), b = document.body;
    const app = document.getElementById('app'), banco = document.getElementById('banco'), esc = document.getElementById('escenario');
    // Móvil girado (apaisado y con poco alto): el banco entero a la izquierda, a todo el alto,
    // y el guion y el cuaderno a la derecha con su propio desplazamiento
    const apaisado = vw >= 700 && vh <= 560 && vw > vh;
    const modo = apaisado ? 'apaisado' : vw < 700 ? 'movil' : vw < 1000 ? 'apilado' : 'escritorio';
    b.classList.toggle('escritorio', modo === 'escritorio');
    b.classList.toggle('apilado', modo === 'apilado' || modo === 'movil');
    b.classList.toggle('apaisado', modo === 'apaisado');
    banco.style.width = '';
    b.classList.toggle('movil', modo === 'movil');
    esc.style.transition = sinTransicion === true ? 'none' : '';
    if (modo === 'apaisado') {
        app.style.height = ''; app.style.transform = '';
        const cab = app.querySelector('.cabecera');
        const ew = esc.offsetWidth || 946, eh = esc.offsetHeight || 692;
        const s = Math.max(0.2, Math.min((vh - (cab ? cab.offsetHeight : 44) - 14) / eh, vw * 0.62 / ew));
        esc.style.transform = `scale(${s})`;
        banco.style.width = (ew * s) + 'px';
        banco.style.height = (eh * s) + 'px';
        return;
    }
    if (modo === 'escritorio') {
        const s = Math.min(vw / 1366, vh / 768);
        app.style.height = (vh / s) + 'px';
        app.style.transform = `translate(${Math.max(0, (vw - 1366 * s) / 2)}px, 0) scale(${s})`;
        esc.style.transform = ''; banco.style.height = '';
    } else {
        app.style.height = ''; app.style.transform = '';
        const bw = banco.clientWidth;
        if (modo === 'movil') {
            // El banco se ve por partes (740 de sus 946 unidades de ancho)
            const s = bw / 740;
            esc.style.transform = `scale(${s}) translate(${-E.panX}px, 0)`;
            banco.style.height = 640 * s + 'px';
        } else {
            const s = bw / W;
            esc.style.transform = `scale(${s})`;
            banco.style.height = (H * s) + 'px';
        }
    }
}

// ── Arranque ───────────────────────────────────────────────
function arrancar() {
    leerParametros();
    setNivel(E.nivel);
    setCurso(E.curso);
    setTema(E.tema, false);
    cuadernoNuevo();
    prepararControles();
    prepararCuaderno();
    ajustar();
    reiniciar();
    prepararPuntero();
    window.addEventListener('resize', () => ajustar());
    previo = performance.now();
    requestAnimationFrame(tic);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar);
else arrancar();
