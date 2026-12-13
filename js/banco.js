'use strict';
// ============================================================
//  Ley de Snell · banco de laboratorio (SVG)
//  Vista de tres cuartos (kit-optica-base.js): cámara delante y a
//  la derecha, luz arriba a la izquierda. El disco de Hartl está de
//  pie en el plano z = 0; su cara se dibuja en mm dentro de un grupo
//  matrix(S·c, 0, 0, S, …) (kit-snell.js). Los ángulos «de pantalla»
//  van en grados, en sentido antihorario y con 0 hacia la derecha.
// ============================================================

const K = window.KIT, O = window.OPT, SN = window.SNELL;
const W = 946, H = 692;
const LUPA = { x: 788, y: 206, r: 118, z: 7.5 };
const RAD = Math.PI / 180;
const MANDOS_Y = 646;

let svg = null;
const capa = {};
const vaciar = g => { while (g.firstChild) g.removeChild(g.firstChild); };
const angN = a => ((a % 360) + 540) % 360 - 180;          // a en (−180, 180]
const difAng = (a, b) => Math.abs(angN(a - b));

function interactivo(g, rotulo, rol) {
    g.setAttribute('class', 'coger');
    g.setAttribute('tabindex', '0');
    g.setAttribute('role', rol || 'button');
    g.setAttribute('aria-label', rotulo);
}

// ── Coordenadas del disco ──────────────────────────────────
const CENTRO = SN.pant(0, 0);
function local(x, y) { return [(x - CENTRO[0]) / (O.S * O.c), (y - CENTRO[1]) / O.S]; }
function angDe(x, y) { const q = local(x, y); return Math.atan2(-q[1], q[0]) / RAD; }
function enDisco(x, y, r) { const q = local(x, y); return Math.hypot(q[0], q[1]) <= (r || SN.RD + 2); }

// Pieza que hay en el disco y la que hay en cada ranura del taco
function piezaDe(id) { return id === 'B' ? VIDRIO_B : E.pieza; }
function nActual() { return E.enDisco ? piezaDe(E.enDisco).n : 1; }

// Haces sobre el disco: tramos en coordenadas locales y ángulos donde tocan la escala
function haces() {
    const th = E.th, v = SN.v;
    if (!E.laser) return { T: [], ang: {} };
    if (!E.enDisco) return { T: [{ a: v(180, SN.RD - 1.5), b: v(0, SN.RD - 1.5), I: 1, id: 'ent' }], ang: { ent: 180, sal: 0 }, sin: true };
    return SN.tramos(th, E.vuelta, nActual());
}

// ── Lienzo ─────────────────────────────────────────────────
function crearLienzo() {
    const cont = document.getElementById('lienzo');
    cont.innerHTML = '';
    svg = K.el('svg', { id: 'svg', viewBox: `0 0 ${W} ${H}`, width: W, height: H, role: 'group', 'aria-label': i18n.t('Banco de laboratorio') }, cont);
    K.defs(svg); O.defs(svg); SN.defs(svg);
    svg.querySelector('defs').insertAdjacentHTML('beforeend',
        '<filter id="oPared" filterUnits="userSpaceOnUse" x="0" y="0" width="946" height="692"><feDropShadow dx="30" dy="16" stdDeviation="13" flood-color="#1c2b38" flood-opacity=".17"/></filter>' +
        '<radialGradient id="sHaloSala" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3a22" stop-opacity=".22"/><stop offset="1" stop-color="#ff3a22" stop-opacity="0"/></radialGradient>');
    capa.fondo = K.g(svg);
    capa.estatico = K.g(svg, { filter: 'url(#oPared)' });
    capa.laser = K.g(svg, { filter: 'url(#oPared)' });
    capa.tacoG = K.g(svg, { filter: 'url(#oPared)' });
    capa.discoG = K.g(svg);                 // cara, haces y pieza: lo que gira
    capa.asa = K.g(svg);
    capa.oscuro = K.g(svg);
    capa.rotulos = K.g(svg);
    capa.lupa = K.g(svg);
    capa.lupaMano = K.g(svg);
    capa.arrastre = K.g(svg);
    capa.pulso = K.g(svg, { class: 'pulso' });
}

// ── Lo que no cambia ───────────────────────────────────────
function dibujarBanco() {
    crearLienzo();
    window.LAB.fondoDisolucion(capa.fondo, {});
    // la barra de escala del fondo: 10 cm a esta escala
    [].forEach.call(capa.fondo.querySelectorAll('text'), t => {
        if (t.textContent === '4 cm') { t.textContent = '10 cm'; t.setAttribute('x', 106); if (t.previousSibling && t.previousSibling.setAttribute) t.previousSibling.setAttribute('d', 'M34 652 L34 658 L179 658 L179 652'); }
    });
    O.encimera(capa.fondo);
    SN.soporte(capa.estatico);
    SN.canto(capa.estatico);

    // el disco: la cara se dibuja una vez y se gira; haces y pieza se rehacen
    capa.disco = SN.grupo(capa.discoG);
    capa.cara = SN.cara(capa.disco, 0, {});
    capa.haces = K.g(capa.disco);
    capa.pieza = K.g(capa.disco);
    capa.dentro = K.g(capa.disco);
    interactivo(capa.discoG, i18n.t('Disco óptico. Flechas: girarlo medio grado; con mayúsculas, 5 grados.'), 'slider');
    capa.discoG.setAttribute('aria-valuemin', -89); capa.discoG.setAttribute('aria-valuemax', 89);
    K.el('ellipse', { class: 'foco', cx: CENTRO[0], cy: CENTRO[1], rx: SN.RD * O.S * O.c + 8, ry: SN.RD * O.S + 8, fill: 'none', stroke: '#0078aa', 'stroke-width': 3, 'stroke-dasharray': '8 5' }, capa.discoG);

    capa.lupaMano.setAttribute('aria-hidden', 'false');
    interactivo(capa.lupaMano, i18n.t('Recuadro de la vista ampliada. Flechas: moverlo por el borde del disco.'), 'slider');

    renderLaser(); renderTaco(); renderDisco(); renderLupa();
}

// ── Láser y caja de pilas ──────────────────────────────────
function renderLaser() {
    vaciar(capa.laser);
    SN.laser(capa.laser, { encendido: E.laser });
    // zona del interruptor: toda la caja de pilas
    const a = O.P(36, 34, 114), b = O.P(112, -2, 66);
    capa.interruptor = K.g(capa.laser);
    interactivo(capa.interruptor, i18n.t(E.laser ? 'Interruptor del láser: encendido. Intro: apagarlo.' : 'Interruptor del láser: apagado. Intro: encenderlo.'));
    capa.interruptor.setAttribute('aria-pressed', String(E.laser));
    K.el('rect', { x: a[0], y: a[1] - 18, width: b[0] - a[0], height: b[1] - a[1] + 26, fill: '#fff', opacity: 0 }, capa.interruptor);
    K.el('rect', { class: 'foco', x: a[0] - 4, y: a[1] - 22, width: b[0] - a[0] + 8, height: b[1] - a[1] + 34, rx: 8, fill: 'none', stroke: '#005a80', 'stroke-width': 3, 'stroke-dasharray': '7 4' }, capa.interruptor);
    capa.interruptor.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { alternarLaser(); e.preventDefault(); e.stopPropagation(); } };
}

// ── Taco con las piezas que no están en el disco ───────────
function renderTaco() {
    vaciar(capa.tacoG);
    const T = s => i18n.t(s), pz = (id) => (E.enDisco === id || (E.cogida && E.cogida.id === id)) ? null : piezaDe(id);
    capa.enTaco = SN.taco(capa.tacoG, {
        rotulo: E.nivel === 'libre' && E.pieza.id !== 'M' ? T('PIEZA') + ' ' + E.pieza.id : T('SEMICILINDROS'),
        ranuras: [{ letra: 'A', pieza: pz('A') }, { letra: 'B', pieza: pz('B') }],
    });
    Object.keys(capa.enTaco).forEach(id => {
        const g = capa.enTaco[id], p = piezaDe(id);
        interactivo(g, i18n.t('{p} en el taco. Intro: ponerla en el disco.', { p: nombrePieza(p) }));
        const c = O.P(SN.TCX[id], 40, 22);
        K.el('ellipse', { class: 'foco', cx: c[0], cy: c[1], rx: 92, ry: 56, fill: 'none', stroke: '#0078aa', 'stroke-width': 3, 'stroke-dasharray': '7 4' }, g);
        g.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { ponerPieza(id); e.preventDefault(); } };
    });
}

// ── Disco: giro, pieza y haces ─────────────────────────────
function renderDisco() {
    const th = E.th;
    capa.cara.setAttribute('transform', `rotate(${(-th).toFixed(2)})`);
    capa.discoG.setAttribute('aria-valuenow', th);
    capa.discoG.setAttribute('aria-valuetext', i18n.t('Disco a {a}°', { a: i18n.num(Math.abs(th), 1) }));
    vaciar(capa.haces); vaciar(capa.pieza); vaciar(capa.dentro);
    const p = E.enDisco ? piezaDe(E.enDisco) : null;
    if (!E.luz) { renderAsa(); renderOscuro(); return; }
    if (E.laser) dibujarHaces(capa.haces, false);
    if (p) {
        SN.semicilindro(capa.pieza, th, { vuelta: E.vuelta, tinte: p.tinte, canto: p.canto });
        if (E.laser) dibujarDentro(capa.dentro, false);
    }
    renderAsa(); renderOscuro();
}
// Haces sobre la cara del disco (solo se ve la luz que roza el disco, no la del aire)
function dibujarHaces(L, oscuro) {
    const tr = haces(), f = n => n.toFixed(2);
    const col = oscuro ? { glow: '#ff2d16', mid: '#ff4b33', core: '#ffd9cf' } : { glow: '#ff3b26', mid: '#f0261a', core: '#ff7a66' };
    const gg = K.g(L, oscuro ? { style: 'mix-blend-mode:screen' } : {});
    tr.T.forEach(t => {
        const vis = Math.min(1, .1 + .9 * Math.sqrt(t.I)), D = `M${f(t.a[0])} ${f(t.a[1])} L${f(t.b[0])} ${f(t.b[1])}`;
        K.el('path', { d: D, stroke: col.glow, 'stroke-width': oscuro ? 7 : 4.5, opacity: (oscuro ? .3 : .16) * vis, filter: 'url(#sB3)', 'stroke-linecap': 'round' }, gg);
        if (t.dentro) K.el('path', { d: D, stroke: col.glow, 'stroke-width': 10, opacity: (oscuro ? .35 : .18) * vis, filter: 'url(#sB3)' }, gg);
        K.el('path', { d: D, stroke: col.mid, 'stroke-width': 1.5, opacity: .85 * vis, filter: 'url(#sB1)', 'stroke-linecap': 'round' }, gg);
        K.el('path', { d: D, stroke: col.core, 'stroke-width': .55, opacity: vis, 'stroke-linecap': 'round' }, gg);
    });
    if (!tr.T.length) return tr;
    if (!tr.sin) K.el('circle', { cx: 0, cy: 0, r: oscuro ? 7 : 5, fill: 'url(#sChispa)', opacity: oscuro ? 1 : .8 }, gg);
    tr.T.forEach(t => {
        const r2 = Math.hypot(t.b[0], t.b[1]);
        if (r2 > SN.RD - 3) K.el('circle', { cx: f(t.b[0]), cy: f(t.b[1]), r: 2 + 3 * Math.sqrt(t.I), fill: 'url(#sChispa)', opacity: .3 + .7 * Math.sqrt(t.I) }, gg);
        if (Math.abs(r2 - SN.RS) < .5 && !t.dentro) K.el('circle', { cx: f(t.b[0]), cy: f(t.b[1]), r: 3, fill: 'url(#sChispa)', opacity: .6 * Math.sqrt(t.I) }, gg);
    });
    // la entrada en el disco por la izquierda: un punto rojo en el canto
    const e = SN.v(180, SN.RD - 1.5);
    K.el('circle', { cx: f(e[0]), cy: f(e[1]), r: oscuro ? 6 : 4.5, fill: 'url(#sChispa)', opacity: .9 }, gg);
    return tr;
}
// Dentro de la pieza la luz se esparce un poco: se ve el haz a través del metacrilato
function dibujarDentro(L, oscuro) {
    const tr = haces(), f = n => n.toFixed(2);
    tr.T.filter(t => t.dentro).forEach(t => {
        const vis = Math.min(1, .1 + .9 * Math.sqrt(t.I)), D = `M${f(t.a[0])} ${f(t.a[1])} L${f(t.b[0])} ${f(t.b[1])}`;
        K.el('path', { d: D, stroke: '#ff3b26', 'stroke-width': 3.2, opacity: (oscuro ? .45 : .22) * vis, filter: 'url(#sB1)' }, L);
        K.el('path', { d: D, stroke: oscuro ? '#ffd9cf' : '#ff8a76', 'stroke-width': .5, opacity: .8 * vis }, L);
    });
}
function renderAsa() {
    vaciar(capa.asa);
    SN.asa(capa.asa, E.th);
}

// ── Luz de la sala apagada ─────────────────────────────────
function renderOscuro() {
    vaciar(capa.oscuro); vaciar(capa.rotulos);
    if (E.luz) { renderRotulos(); return; }
    K.el('rect', { x: 0, y: 0, width: W, height: H, fill: '#05080c', opacity: .72 }, capa.oscuro);
    const L = SN.grupo(capa.oscuro), p = E.enDisco ? piezaDe(E.enDisco) : null;
    // el disco y la pieza apenas se intuyen
    if (p) {
        const Lp = SN.grupo(capa.oscuro, {});
        Lp.setAttribute('opacity', .28);
        SN.semicilindro(Lp, E.th, { vuelta: E.vuelta, tinte: p.tinte, canto: p.canto, oscuro: true });
    }
    if (E.laser) { dibujarHaces(L, true); if (p) dibujarDentro(L, true); }
    if (E.laser) {
        const ap = O.P(93.6, SN.YC, 2);
        K.el('ellipse', { cx: ap[0], cy: ap[1], rx: 7, ry: 10, fill: 'url(#sChispa)' }, capa.oscuro);
        const lt = O.P(92, 26, 90);
        K.el('circle', { cx: lt[0], cy: lt[1], r: 6, fill: 'url(#sChispa)', opacity: .8 }, capa.oscuro);
    }
    renderRotulos();
}
// Rótulos sobre la escena en la reflexión total (solo guiado, paso 8)
function renderRotulos() {
    vaciar(capa.rotulos);
    if (!(E.nivel === 'guiada' && E.laser && E.enDisco && E.vuelta && pasoGuion() === 8)) return;
    const tr = haces();
    if (!tr.total) return;
    const col = E.luz ? '#7a1a10' : '#ffd9cf', halo = E.luz ? '#fff' : '#05080c';
    const pR = SN.pant.apply(null, SN.v(180 + 2 * E.th, 100)), pS = SN.pant.apply(null, SN.v(E.th - 30, 78));
    const et = (x, y, s) => K.txt(capa.rotulos, x, y, s, { 'font-size': 15, 'font-weight': 700, fill: col, 'paint-order': 'stroke', stroke: halo, 'stroke-width': 4 });
    et(pR[0] + 14, pR[1] + 4, i18n.t('se refleja toda'));
    et(pS[0] + 4, pS[1] - 18, i18n.t('por aquí ya no'));
    et(pS[0] + 4, pS[1], i18n.t('sale nada'));
}

// ── Vista ampliada: escala y haces donde mira el recuadro ──
function rimPant(a) { return SN.pant.apply(null, SN.v(a, SN.RD - 8)); }
function renderLupa() {
    vaciar(capa.lupa); vaciar(capa.lupaMano);
    if (E.ondas) return renderOndas();
    const fi = E.lupa.fi, th = E.th, Z = LUPA.z, R = LUPA.r, hp = rimPant(fi);
    K.guia(capa.lupa, hp[0] - 15, hp[1] - 15, 30, 30, LUPA.x, LUPA.y, R);
    const tr = haces(), oscuro = !E.luz;
    K.lupa(capa.lupa, { x: LUPA.x, y: LUPA.y, r: R, titulo: i18n.t('VISTA AMPLIADA ×5'), fondo: '#f1f0eb', contenido: cg => {
        const RD = SN.RD, R0 = RD - 13, hx = (RD - 8) * Math.cos(fi * RAD), hy = -(RD - 8) * Math.sin(fi * RAD);
        const P2 = (rr, a) => [(rr * Math.cos(a * RAD) - hx) * Z, (-rr * Math.sin(a * RAD) - hy) * Z];
        const dd = pts => 'M' + pts.map(q => q[0].toFixed(1) + ' ' + q[1].toFixed(1)).join(' L');
        K.el('rect', { x: -R, y: -R, width: 2 * R, height: 2 * R, fill: '#f3f2ee' }, cg);
        // canto de aluminio por fuera del disco
        const arc = [], arc2 = [], c1 = [], c2 = [];
        for (let a = fi - 14; a <= fi + 14; a += .5) { arc.push(P2(RD, a)); arc2.unshift(P2(RD + 22, a)); c1.push(P2(R0, a)); c2.push(P2(RD - 3.5, a)); }
        K.el('path', { d: dd(arc.concat(arc2)) + ' Z', fill: '#b9c1c7' }, cg);
        K.el('path', { d: dd(arc), stroke: '#fff', 'stroke-width': 2, fill: 'none' }, cg);
        K.el('path', { d: dd(c1), stroke: '#1d2226', 'stroke-width': 2.2, fill: 'none' }, cg);
        K.el('path', { d: dd(c2), stroke: '#1d2226', 'stroke-width': 1.4, fill: 'none', opacity: .7 }, cg);
        // rayas de la escala (cada grado de la cara, girada th)
        const k0 = Math.floor(fi - th - 9), k1 = Math.ceil(fi - th + 9);
        for (let kk = k0; kk <= k1; kk++) {
            const kn = ((kk % 360) + 360) % 360, a = kk + th, Lk = kn % 10 === 0 ? 9.5 : kn % 5 === 0 ? 7 : 4.6, q1 = P2(R0, a), q2 = P2(R0 + Lk, a);
            K.el('line', { x1: q1[0], y1: q1[1], x2: q2[0], y2: q2[1], stroke: '#1d2226', 'stroke-width': kn % 10 === 0 ? 3.2 : 2 }, cg);
            if (kn % 10 === 0) {
                const val = kn <= 90 ? kn : kn <= 180 ? 180 - kn : kn <= 270 ? kn - 180 : 360 - kn, qn = P2(R0 - 6.5, a);
                K.txt(cg, qn[0], qn[1], String(val), { 'font-size': 36, 'font-weight': val === 0 || val === 90 ? 750 : 600, fill: val === 0 ? '#b3141a' : '#1d2226', 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: `rotate(${(90 - a).toFixed(2)} ${qn[0].toFixed(1)} ${qn[1].toFixed(1)})` });
            }
            if (kn % 90 === 0) {   // líneas impresas 0-0 (roja) y 90-90 (negra) hacia el centro
                const qa = P2(R0 - 30, a), qb = P2(R0, a);
                K.el('line', { x1: qa[0], y1: qa[1], x2: qb[0], y2: qb[1], stroke: kn % 180 === 0 ? '#b3141a' : '#1d2226', 'stroke-width': 3.4 }, cg);
            }
        }
        K.el('rect', { x: -R, y: -R, width: 2 * R, height: 2 * R, fill: '#fff', filter: 'url(#tSatin)', opacity: .35 }, cg);
        if (oscuro) K.el('rect', { x: -R, y: -R, width: 2 * R, height: 2 * R, fill: '#05080c', opacity: .62 }, cg);
        // haces que tocan la escala dentro de la vista
        tr.T.forEach(t => {
            [t.a, t.b].forEach(q => {
                if (Math.hypot(q[0], q[1]) < SN.RD - 3) return;
                const a = Math.atan2(-q[1], q[0]) / RAD;
                if (difAng(a, fi) > 10) return;
                const vis = Math.min(1, .1 + .9 * Math.sqrt(t.I)), b1 = P2(SN.RD - 42, a), b2 = P2(SN.RD, a), D = dd([b1, b2]);
                const sc = K.g(cg, oscuro ? { style: 'mix-blend-mode:screen' } : {});
                K.el('path', { d: D, stroke: '#ff3b26', 'stroke-width': 34, opacity: .16 * vis, filter: 'url(#sB3)' }, sc);
                K.el('path', { d: D, stroke: '#f0261a', 'stroke-width': 9, opacity: .75 * vis, filter: 'url(#sB1)' }, sc);
                K.el('path', { d: D, stroke: oscuro ? '#ffd9cf' : '#ff8a76', 'stroke-width': 3, opacity: vis }, sc);
                K.el('circle', { cx: b2[0], cy: b2[1], r: 6 + 9 * Math.sqrt(t.I), fill: 'url(#sChispa)', opacity: .4 + .6 * vis }, sc);
            });
        });
    } });
    // el recuadro se arrastra por el borde del disco
    const g = capa.lupaMano;
    K.el('rect', { x: hp[0] - 24, y: hp[1] - 24, width: 48, height: 48, fill: '#fff', opacity: 0 }, g);
    K.el('rect', { x: hp[0] - 15, y: hp[1] - 15, width: 30, height: 30, rx: 3, fill: 'none', stroke: E.luz ? '#14202b' : '#e9eef2', 'stroke-width': 1.6 }, g);
    K.el('path', { d: `M${hp[0] - 15} ${hp[1] - 15} l7 0 M${hp[0] - 15} ${hp[1] - 15} l0 7 M${hp[0] + 15} ${hp[1] + 15} l-7 0 M${hp[0] + 15} ${hp[1] + 15} l0 -7`, stroke: E.luz ? '#14202b' : '#e9eef2', 'stroke-width': 3, fill: 'none' }, g);
    K.el('rect', { class: 'foco', x: hp[0] - 22, y: hp[1] - 22, width: 44, height: 44, rx: 6, fill: 'none', stroke: '#0078aa', 'stroke-width': 3, 'stroke-dasharray': '6 4' }, g);
    g.setAttribute('aria-valuenow', Math.round(fi));
    g.setAttribute('aria-valuetext', i18n.t('Vista ampliada sobre el borde del disco'));
}

// ── «Lo que no se ve»: la onda de luz al cruzar la cara plana ──
function renderOndas() {
    const th = E.th, R = LUPA.r + 4, cx = LUPA.x - 22, cy = LUPA.y - 4, pc = SN.pant(0, 0), T = (s, v) => i18n.t(s, v);
    const p = E.enDisco ? piezaDe(E.enDisco) : null;
    capa.crestas = [];
    K.guia(capa.lupa, pc[0] - 12, pc[1] - 12, 24, 24, cx, cy, R);
    K.lupa(capa.lupa, { x: cx, y: cy, r: R, titulo: T('LO QUE NO SE VE (MUY AMPLIADO)'), fondo: '#0e1519', contenido: cg => {
        if (!p || !E.laser) {
            K.txt(cg, 0, -8, T(!E.laser ? 'El láser está apagado.' : 'No hay ninguna pieza en el disco.'), { 'font-size': 15, 'font-weight': 650, fill: '#e9eef2', 'text-anchor': 'middle' });
            return;
        }
        const n = [Math.cos(th * RAD), -Math.sin(th * RAD)], tg = [-n[1], n[0]], BIG = 420, l0 = 30, np = p.n;
        const op = E.vuelta ? SN.salida(th, np) : SN.optica(th, np), ref = E.vuelta ? op.R : op.R;
        const ang2 = E.vuelta ? (op.total ? null : th - op.t) : th - op.r;
        const dIn = [1, 0], dRe = [Math.cos((180 + 2 * th) * RAD), -Math.sin((180 + 2 * th) * RAD)];
        const dTr = ang2 == null ? null : [Math.cos(ang2 * RAD), -Math.sin(ang2 * RAD)];
        const lIn = E.vuelta ? l0 / np : l0, lTr = E.vuelta ? l0 : l0 / np;
        const mitad = sig => { const a = [tg[0] * BIG, tg[1] * BIG], b = [-tg[0] * BIG, -tg[1] * BIG]; return O.d([a, b, [b[0] + sig * n[0] * BIG, b[1] + sig * n[1] * BIG], [a[0] + sig * n[0] * BIG, a[1] + sig * n[1] * BIG]]); };
        const ida = 'sa' + Math.random().toString(36).slice(2, 7), idb = 'sb' + Math.random().toString(36).slice(2, 7);
        K.el('clipPath', { id: ida }, cg).appendChild(K.el('path', { d: mitad(-1) }));
        K.el('clipPath', { id: idb }, cg).appendChild(K.el('path', { d: mitad(1) }));
        // el material: tono verdoso del metacrilato en su mitad
        K.el('path', { d: mitad(E.vuelta ? -1 : 1), fill: '#17323a' }, cg);
        const ga = K.g(cg, { 'clip-path': `url(#${ida})` }), gb = K.g(cg, { 'clip-path': `url(#${idb})` });
        const crestas = (gp, dir, lam, op1) => {
            const pr = [-dir[1], dir[0]], gg = K.g(gp);
            for (let k = -16; k <= 16; k++) {
                const c0 = [dir[0] * k * lam, dir[1] * k * lam], a = [c0[0] + pr[0] * BIG, c0[1] + pr[1] * BIG], b = [c0[0] - pr[0] * BIG, c0[1] - pr[1] * BIG];
                const D = `M${a[0].toFixed(1)} ${a[1].toFixed(1)} L${b[0].toFixed(1)} ${b[1].toFixed(1)}`;
                K.el('path', { d: D, stroke: '#ff3b26', 'stroke-width': lam * .46, opacity: .42 * op1 }, gg);
                K.el('path', { d: D, stroke: '#ffb3a3', 'stroke-width': 1.6, opacity: .95 * op1 }, gg);
            }
            capa.crestas.push({ g: gg, dir, lam });
        };
        crestas(ga, dIn, lIn, 1);
        crestas(ga, dRe, lIn, Math.max(.16, Math.sqrt(ref)));
        if (dTr) crestas(gb, dTr, lTr, Math.sqrt(1 - ref));
        // la cara plana
        K.el('path', { d: `M${tg[0] * BIG} ${tg[1] * BIG} L${-tg[0] * BIG} ${-tg[1] * BIG}`, stroke: '#dff6f6', 'stroke-width': 2.2, opacity: .9 }, cg);
        const flecha = (x, y, dir) => { const a = Math.atan2(dir[1], dir[0]) / RAD; K.el('path', { d: 'M-20 0 L14 0 M6 -7 L16 0 L6 7', stroke: '#ffffff', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', transform: `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${a.toFixed(1)})` }, cg); };
        flecha(-n[0] * 60 + tg[0] * 45, -n[1] * 60 + tg[1] * 45, dIn);
        if (dTr) flecha(n[0] * 58 - tg[0] * 40, n[1] * 58 - tg[1] * 40, dTr);
        const et = (x, y, s, a) => K.txt(cg, x, y, s, Object.assign({ 'font-size': 15, 'font-weight': 700, fill: '#ffffff', 'text-anchor': 'middle', 'paint-order': 'stroke', stroke: '#0e1519', 'stroke-width': 4 }, a || {}));
        const pa = [-n[0] * 58 - tg[0] * 34, -n[1] * 58 - tg[1] * 34], pb = [n[0] * 60 + tg[0] * 30, n[1] * 60 + tg[1] * 30];
        const nomP = p.id === 'M' ? T('metacrilato') : p.id === 'B' ? T('vidrio') : T('pieza {n}', { n: p.id });
        const lamP = 'λ = ' + Math.round(650 / np) + ' nm';
        et(pa[0], pa[1], E.vuelta ? nomP : T('aire')); et(pa[0], pa[1] + 18, E.vuelta ? lamP : 'λ = 650 nm', { 'font-weight': 600 });
        et(pb[0], pb[1], E.vuelta ? T('aire') : nomP); et(pb[0], pb[1] + 18, E.vuelta ? (dTr ? 'λ = 650 nm' : T('no pasa')) : lamP, { 'font-weight': 600 });
    } });
    const lin = !p || !E.laser ? [] : [T('Cada raya clara es una cresta de la onda.'),
        T('Dentro, la luz va {n} veces más despacio:', { n: i18n.num(p.n, 2) }),
        T('las crestas se juntan y la onda gira.'), T('El color no cambia.')];
    lin.forEach((l, k) => K.txt(capa.lupa, cx, cy + R + 30 + 18 * k, l, { 'font-size': 15, 'font-weight': k ? 600 : 700, fill: E.luz ? '#14202b' : '#e9eef2', 'text-anchor': 'middle', 'paint-order': 'stroke', stroke: E.luz ? 'rgba(255,255,255,.7)' : '#05080c', 'stroke-width': 3 }));
    moverCrestas(performance.now());
}
function moverCrestas(t) {
    if (!capa.crestas || !capa.crestas.length) return;
    const fase = REDUCIDO ? .3 : (t / 1500) % 1;
    capa.crestas.forEach(c => c.g.setAttribute('transform', `translate(${(c.dir[0] * fase * c.lam).toFixed(2)} ${(c.dir[1] * fase * c.lam).toFixed(2)})`));
}

// ── Pieza que se lleva con el dedo ─────────────────────────
function renderArrastre() {
    vaciar(capa.arrastre);
    const c = E.cogida; if (!c) return;
    const p = piezaDe(c.id), q = local(c.x, c.y);
    const Lg = SN.grupo(capa.arrastre);
    const gg = K.g(Lg, { transform: `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})` });
    K.el('circle', { cx: 5, cy: 9, r: SN.RS, fill: '#1c2b38', opacity: .12, filter: 'url(#sB3)' }, gg);
    SN.semicilindro(gg, E.th, { vuelta: false, tinte: p.tinte, canto: p.canto });
    // ayuda para centrarla: la huella del disco se resalta
    if (enDisco(c.x, c.y, 40)) K.el('circle', { cx: -q[0], cy: -q[1], r: SN.RS + 1, fill: 'none', stroke: '#0078aa', 'stroke-width': .9, 'stroke-dasharray': '2 1.5' }, gg);
}

// ── Pulso que señala lo que toca manejar ───────────────────
function renderPulso(q) {
    vaciar(capa.pulso);
    if (!q) return;
    K.el('circle', { cx: q.x, cy: q.y, r: q.r || 22, fill: 'none', stroke: '#0078aa', 'stroke-width': 3 }, capa.pulso);
}
