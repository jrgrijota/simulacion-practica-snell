/*
 * Material de la práctica de la ley de Snell (boceto aprobado el 2026-12-13).
 * Misma vista de tres cuartos que el banco óptico v2 (kit-optica-base.js = kit-optica2.js
 * con S 1,6 y otro origen): cámara delante y a la derecha, luz arriba a la izquierda.
 * El disco de Hartl está de pie, en el plano z = 0, así que su cara se ve casi de frente
 * (solo se estrecha cos 25° en horizontal): se dibuja en un grupo con
 *   matrix(S·c, 0, 0, S, sx centro, sy centro)
 * y coordenadas locales en mm (u a la derecha, v hacia abajo).
 * Ángulos «de pantalla» (α): en grados, sentido antihorario, 0 = hacia la derecha.
 */
(function () {
  'use strict';
  var K = window.KIT, el = K.el, txt = K.txt, g = K.g, O = window.OPT;
  var P = O.P, S = O.S, c = O.c, s = O.s, e = O.e, d = O.d, poly = O.poly;
  var SN = window.SNELL = {};
  var RD = SN.RD = 130;            // radio del disco (mm), Ø 260
  var RS = SN.RS = 50;             // radio del semicilindro (mm)
  var GR = SN.GR = 15;             // grosor del semicilindro (mm)
  var XC = SN.XC = 250, YC = SN.YC = 200;   // centro del disco
  var N = SN.N = 1.49;             // metacrilato a 650 nm
  var rad = Math.PI / 180;
  function f(n) { return Math.round(n * 100) / 100; }
  function v(a, r) { return [r * Math.cos(a * rad), -r * Math.sin(a * rad)]; }   // punto local a α grados y r mm
  SN.v = v;
  // desplazamiento local de la cara delantera del semicilindro (z = GR)
  var OFF = SN.OFF = [-GR * s / c, GR * e];

  SN.optica = function (th, n) {
    n = n || N;
    var si = Math.sin(th * rad) / n, r = Math.asin(si) / rad;
    var ci = Math.cos(th * rad), ct = Math.cos(r * rad);
    var rs = (ci - n * ct) / (ci + n * ct), rp = (n * ci - ct) / (n * ci + ct);
    return { r: r, R: (rs * rs + rp * rp) / 2 };
  };
  SN.salida = function (th, n) {   // de dentro (n) al aire
    n = n || N;
    var st = n * Math.sin(th * rad);
    if (Math.abs(st) >= 1) return { total: true, R: 1 };
    var t = Math.asin(st) / rad, ci = Math.cos(th * rad), ct = Math.cos(t * rad);
    var rs = (n * ci - ct) / (n * ci + ct), rp = (ci - n * ct) / (ci + n * ct);
    return { t: t, R: (rs * rs + rp * rp) / 2 };
  };

  SN.defs = function (svg) {
    var D = svg.querySelector('defs');
    D.insertAdjacentHTML('beforeend',
      '<radialGradient id="sCara" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#f3f2ee"/><stop offset="1" stop-color="#dcdad3"/></radialGradient>' +
      '<radialGradient id="sCaraO" cx=".36" cy=".3" r=".85"><stop offset="0" stop-color="#f4f6f7"/><stop offset="1" stop-color="#c9ced2"/></radialGradient>' +
      '<linearGradient id="sPmmaCara" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".55"/><stop offset=".35" stop-color="#e8f6f6" stop-opacity=".16"/><stop offset=".7" stop-color="#cfe9ea" stop-opacity=".1"/><stop offset="1" stop-color="#9fcfd2" stop-opacity=".3"/></linearGradient>' +
      '<linearGradient id="sPmmaCanto" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7fb9bd" stop-opacity=".55"/><stop offset=".45" stop-color="#e9fbfb" stop-opacity=".35"/><stop offset="1" stop-color="#6aa7ab" stop-opacity=".6"/></linearGradient>' +
      '<radialGradient id="sChispa"><stop offset="0" stop-color="#fff6f0"/><stop offset=".25" stop-color="#ff9a84" stop-opacity=".9"/><stop offset=".6" stop-color="#ff3a22" stop-opacity=".35"/><stop offset="1" stop-color="#ff2a10" stop-opacity="0"/></radialGradient>' +
      '<filter id="sB1" filterUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800"><feGaussianBlur stdDeviation=".9"/></filter>' +
      '<filter id="sB3" filterUnits="userSpaceOnUse" x="-400" y="-400" width="800" height="800"><feGaussianBlur stdDeviation="2.6"/></filter>' +
      '<filter id="sMota" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 .9  0 0 0 0 .85  0 0 0 1.2 -.55"/><feComposite in2="SourceGraphic" operator="in"/></filter>');
  };

  // grupo local del disco: mm, v hacia abajo
  SN.grupo = function (p, o) {
    o = o || {};
    if (o.matriz) return g(p, { transform: 'matrix(' + o.matriz.join(',') + ')' });
    var q = P(XC, YC, 0);
    return g(p, { transform: 'matrix(' + f(S * c) + ',0,0,' + S + ',' + f(q[0]) + ',' + f(q[1]) + ')' });
  };
  // de local a pantalla (solo para el grupo principal)
  SN.pant = function (u, w) { var q = P(XC, YC, 0); return [q[0] + S * c * u, q[1] + S * w]; };

  // ───────── Soporte del disco: pie de fundición martelé y columna ─────────
  SN.soporte = function (p) {
    var gg = g(p);
    O.sombraSuelo(gg, XC - 104, XC + 96, -72, 52, .34);
    var b = { x0: XC - 100, x1: XC + 100, y0: 0, y1: 17, z0: -70, z1: 50 };
    O.caja(gg, b, { frente: 'url(#mFrente)', tapa: 'url(#mTapa)', lado: 'url(#mLado)', tex: 'tMartele', texOp: .9 });
    // tacos de goma
    [[XC - 88, 42], [XC + 88, 42]].forEach(function (q) { var a = P(q[0], 0, q[1]); el('ellipse', { cx: a[0], cy: a[1] + 1, rx: 9, ry: 2.2, fill: '#111' }, gg); });
    // brida y columna (detrás del disco)
    O.cilY(gg, XC, -30, 22, 17, 22, { fill: 'url(#nCil)', tapaFill: '#3b4249' });
    O.cilY(gg, XC, -30, 9, 22, YC, { fill: 'url(#cVar)', tapaFill: false });
    // tornillo de apriete de la columna
    O.cilZ(gg, XC + 14, 11, 50, 58, 5, { fill: 'url(#nCilV)', tapaFill: '#2a3036' });
    return gg;
  };

  // ───────── Canto del disco (aluminio) ─────────
  SN.canto = function (p) {
    var A = O.circ('z', XC, YC, 0, RD, 120), B = O.circ('z', XC, YC, -6, RD, 120);
    var gg = g(p);
    // sombra del disco en la pared/encimera no: el disco está lejos de la pared
    var all = A.concat(B), pts = all.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    // envolvente sencilla: los dos círculos rellenos
    poly(gg, B, { fill: '#8d969e' });
    el('path', { d: d(B), fill: 'none', stroke: '#5d666e', 'stroke-width': 1 }, gg);
    return gg;
  };

  // ───────── Cara del disco: escala de 1° y líneas 0-0 y 90-90 ─────────
  SN.cara = function (L, th, o) {
    o = o || {};
    var gr = g(L, { transform: 'rotate(' + f(-th) + ')' });
    // borde biselado de aluminio a la vista
    el('circle', { cx: 0, cy: 0, r: RD, fill: '#b9c1c7' }, gr);
    el('circle', { cx: 0, cy: 0, r: RD - 1.2, fill: o.oscuro ? 'url(#sCaraO)' : 'url(#sCara)' }, gr);
    el('circle', { cx: 0, cy: 0, r: RD - .6, fill: 'none', stroke: '#ffffff', 'stroke-width': .5, opacity: .8 }, gr);
    var id = 'sc' + Math.random().toString(36).slice(2, 7);
    el('clipPath', { id: id }, gr).appendChild(el('circle', { cx: 0, cy: 0, r: RD - 1.2 }));
    el('rect', { x: -RD, y: -RD, width: 2 * RD, height: 2 * RD, fill: '#fff', filter: 'url(#tSatin)', 'clip-path': 'url(#' + id + ')', opacity: .55 }, gr);
    var tinta = '#1d2226', R0 = RD - 13;
    el('circle', { cx: 0, cy: 0, r: R0, fill: 'none', stroke: tinta, 'stroke-width': .45 }, gr);
    el('circle', { cx: 0, cy: 0, r: RD - 3.5, fill: 'none', stroke: tinta, 'stroke-width': .3, opacity: .7 }, gr);
    for (var k = 0; k < 360; k++) {
      var L5 = k % 10 === 0 ? 9.5 : k % 5 === 0 ? 7 : 4.6, a = k * rad;
      el('line', { x1: f(R0 * Math.cos(a)), y1: f(-R0 * Math.sin(a)), x2: f((R0 + L5) * Math.cos(a)), y2: f(-(R0 + L5) * Math.sin(a)), stroke: tinta, 'stroke-width': k % 10 === 0 ? .55 : .32 }, gr);
      if (k % 10 === 0) {
        var val = k <= 90 ? k : k <= 180 ? 180 - k : k <= 270 ? k - 180 : 360 - k;
        var rn = R0 - 6.5, x = rn * Math.cos(a), y = -rn * Math.sin(a);
        txt(gr, f(x), f(y), String(val), { 'font-size': 7.2, 'font-weight': val === 0 || val === 90 ? 750 : 560, fill: val === 0 ? '#b3141a' : tinta, 'text-anchor': 'middle', 'dominant-baseline': 'central', transform: 'rotate(' + f(90 - k) + ' ' + f(x) + ' ' + f(y) + ')' });
      }
    }
    // líneas impresas: 0-0 (normal), roja fina; 90-90 negra
    el('line', { x1: -R0, y1: 0, x2: R0, y2: 0, stroke: '#b3141a', 'stroke-width': .5 }, gr);
    el('line', { x1: 0, y1: -R0, x2: 0, y2: R0, stroke: tinta, 'stroke-width': .45 }, gr);
    // huella del semicilindro (dos semicírculos finos)
    el('circle', { cx: 0, cy: 0, r: RS, fill: 'none', stroke: tinta, 'stroke-width': .3, 'stroke-dasharray': '1.6 1.4', opacity: .65 }, gr);
    // centro
    el('circle', { cx: 0, cy: 0, r: 1.2, fill: tinta }, gr);
    // rótulo del fabricante genérico
    txt(gr, 0, 72, i18n.t('DISCO ÓPTICO · Ø 260 mm'), { 'font-size': 4.2, 'letter-spacing': .8, fill: '#6b737a', 'text-anchor': 'middle' });
    return gr;
  };

  // asa para girar el disco (pomo moleteado en el borde)
  SN.asa = function (p, th) {
    // pestaña de aluminio atornillada al canto y pomo moleteado por fuera de la escala
    var A = (th + 72), a = A * rad, gg = g(p);
    var at = function (r, z) { return P(XC + r * Math.cos(a), YC + r * Math.sin(a), z); };
    var tg = [-Math.sin(a), Math.cos(a)], w = 9, pts = [];
    [[RD - 4, -w], [RD + 14, -w], [RD + 14, w], [RD - 4, w]].forEach(function (q) { pts.push(P(XC + q[0] * Math.cos(a) + q[1] * tg[0], YC + q[0] * Math.sin(a) + q[1] * tg[1], 1)); });
    poly(gg, pts, { fill: '#c3cad0', stroke: '#6f7a83', 'stroke-width': .6 });
    var t1 = at(RD + 1, 1.2); el('circle', { cx: t1[0], cy: t1[1], r: 2, fill: '#dfe5e9', stroke: '#59636c', 'stroke-width': .5 }, gg);
    var x = XC + (RD + 8) * Math.cos(a), y = YC + (RD + 8) * Math.sin(a);
    var sb = P(x + 3, y - 4, 0); el('ellipse', { cx: sb[0] + 5, cy: sb[1] + 4, rx: 9, ry: 8, fill: '#1c2b38', opacity: .25, filter: 'url(#oBlur3)' }, gg);
    O.cilZ(gg, x, y, 1, 4, 7.5, { fill: '#2a3036', tapaFill: '#3b4249' });
    O.cilZ(gg, x, y, 4, 22, 6, { fill: 'url(#moleteado)', tapaFill: '#30363c' });
    var q = P(x, y, 22); el('circle', { cx: q[0] - 2, cy: q[1] - 2.5, r: 2.2, fill: '#fff', opacity: .25 }, gg);
    return gg;
  };

  // ───────── Semicilindro de metacrilato ─────────
  // vuelta: false = cara curva a la derecha de la normal (la luz entra por la cara plana)
  function medio(th, vuelta, r, n) {
    var pts = [], a0 = vuelta ? 90 : -90;
    for (var i = 0; i <= (n || 60); i++) { var a = (a0 + 180 * i / (n || 60) + th); pts.push(v(a, r)); }
    return pts;
  }
  function hull(pts) {
    pts = pts.slice().sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    var cr = function (o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }, lo = [], up = [], i;
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    up.pop(); lo.pop(); return lo.concat(up);
  }
  function mas(pts, o) { return pts.map(function (q) { return [q[0] + o[0], q[1] + o[1]]; }); }
  SN.medio = medio;

  SN.semicilindro = function (L, th, o) {
    o = o || {};
    var gg = g(L), atras = medio(th, o.vuelta, RS), del = mas(atras, OFF);
    var tinte = o.tinte || '#d9efef';
    // sombra de contacto sobre el disco (luz arriba-izquierda → abajo-derecha)
    poly(gg, mas(atras, [2.2, 2.4]), { fill: '#24323b', opacity: o.oscuro ? .05 : .16, filter: 'url(#sB3)' });
    // cuerpo (lo que se ve a través del grosor)
    poly(gg, hull(atras.concat(del)), { fill: tinte, opacity: .2 });
    // cara plana pulida (rectángulo entre los dos diámetros)
    var a1 = atras[0], a2 = atras[atras.length - 1], b1 = del[0], b2 = del[del.length - 1];
    poly(gg, [a1, a2, b2, b1], { fill: 'url(#sPmmaCanto)', opacity: .9 });
    // canto curvo: bandas de luz que dan volumen
    el('path', { d: d(atras, false), fill: 'none', stroke: o.canto || '#6fa9ad', 'stroke-width': .7, opacity: .55 }, gg);
    // cara de delante
    poly(gg, del, { fill: 'url(#sPmmaCara)' });
    el('path', { d: d(del, false), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.1, opacity: .9 }, gg);
    el('path', { d: d(del, false), fill: 'none', stroke: o.canto || '#5f979b', 'stroke-width': .35, opacity: .8, transform: 'translate(.5,.6)' }, gg);
    el('path', { d: d([b1, b2], false), fill: 'none', stroke: '#ffffff', 'stroke-width': 1, opacity: .95 }, gg);
    el('path', { d: d([a1, b1], false) + ' ' + d([a2, b2], false), fill: 'none', stroke: '#ffffff', 'stroke-width': .6, opacity: .8 }, gg);
    // reflejo de la ventana: una franja clara en la parte de arriba a la izquierda del canto curvo
    var k0 = Math.round(atras.length * (o.vuelta ? .1 : .55)), arco = del.slice(k0, k0 + 14);
    el('path', { d: d(arco, false), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.4, opacity: .55, 'stroke-linecap': 'round' }, gg);
    // pinzas de sujeción en los extremos de la cara plana
    [[a1, b1], [a2, b2]].forEach(function (q, i) {
      var nx = Math.cos((th + (i ? 90 : -90)) * rad), ny = -Math.sin((th + (i ? 90 : -90)) * rad);
      var cx = q[0][0] + nx * 3.2, cy = q[0][1] + ny * 3.2;
      el('rect', { x: f(cx - 3.2), y: f(cy - 3.2), width: 6.4, height: 6.4, rx: 1.2, fill: '#22272c', transform: 'rotate(' + f(-th) + ' ' + f(cx) + ' ' + f(cy) + ')' }, gg);
      el('rect', { x: f(cx - 3.2 + OFF[0] * .5), y: f(cy - 3.2 + OFF[1] * .5), width: 6.4, height: 6.4, rx: 1.2, fill: '#3b4249', transform: 'rotate(' + f(-th) + ' ' + f(cx) + ' ' + f(cy) + ')' }, gg);
    });
    return { atras: atras, del: del };
  };

  // ───────── Rayos de láser sobre el disco ─────────
  // devuelve los tramos [[x1,y1,x2,y2,intensidad,dentro]] en coordenadas locales (α de pantalla)
  SN.tramos = function (th, vuelta, n) {
    n = n || N; var T = [], z = [0, 0];
    if (!vuelta) {
      var op = SN.optica(th, n);
      T.push({ a: v(180, RD - 1.5), b: z, I: 1, id: 'ent' });
      T.push({ a: z, b: v(th - op.r, RS), I: 1 - op.R, dentro: true });
      T.push({ a: v(th - op.r, RS), b: v(th - op.r, RD - 1.5), I: 1 - op.R, id: 'sal' });
      T.push({ a: z, b: v(180 + 2 * th, RD - 1.5), I: op.R, id: 'refl' });
      return { T: T, r: op.r, R: op.R, ang: { ent: 180, sal: th - op.r, refl: 180 + 2 * th } };
    }
    var sa = SN.salida(th, n);
    T.push({ a: v(180, RD - 1.5), b: v(180, RS), I: 1, id: 'ent' });
    T.push({ a: v(180, RS), b: z, I: 1, dentro: true });
    if (!sa.total) T.push({ a: z, b: v(th - sa.t, RD - 1.5), I: 1 - sa.R, id: 'sal' });
    T.push({ a: z, b: v(180 + 2 * th, RS), I: sa.R, dentro: true });
    T.push({ a: v(180 + 2 * th, RS), b: v(180 + 2 * th, RD - 1.5), I: sa.R, id: 'refl' });
    var ang = { ent: 180, refl: 180 + 2 * th }; if (!sa.total) ang.sal = th - sa.t;
    return { T: T, t: sa.t, total: sa.total, R: sa.R, ang: ang };
  };

  SN.rayos = function (L, th, o) {
    o = o || {};
    var tr = SN.tramos(th, o.vuelta, o.n), gg = g(L, o.oscuro ? { style: 'mix-blend-mode:screen' } : {});
    var ini = o.oscuro ? { glow: '#ff2d16', mid: '#ff4b33', core: '#ffd9cf' } : { glow: '#ff3b26', mid: '#f0261a', core: '#ff7a66' };
    tr.T.forEach(function (t) {
      var vis = Math.min(1, .12 + .88 * Math.sqrt(t.I)), D = 'M' + f(t.a[0]) + ' ' + f(t.a[1]) + ' L' + f(t.b[0]) + ' ' + f(t.b[1]);
      el('path', { d: D, stroke: ini.glow, 'stroke-width': o.oscuro ? 7 : 4.5, opacity: (o.oscuro ? .3 : .16) * vis, filter: 'url(#sB3)', 'stroke-linecap': 'round' }, gg);
      if (t.dentro) el('path', { d: D, stroke: ini.glow, 'stroke-width': 10, opacity: (o.oscuro ? .35 : .18) * vis, filter: 'url(#sB3)' }, gg);
      el('path', { d: D, stroke: ini.mid, 'stroke-width': 1.5, opacity: .85 * vis, filter: 'url(#sB1)', 'stroke-linecap': 'round' }, gg);
      el('path', { d: D, stroke: ini.core, 'stroke-width': .55, opacity: vis, 'stroke-linecap': 'round' }, gg);
    });
    // chispa en el centro de la cara plana y donde el haz toca el borde del disco
    el('circle', { cx: 0, cy: 0, r: o.oscuro ? 7 : 5, fill: 'url(#sChispa)', opacity: o.oscuro ? 1 : .8 }, gg);
    tr.T.forEach(function (t) {
      var r2 = Math.hypot(t.b[0], t.b[1]);
      if (r2 > RD - 3) el('circle', { cx: f(t.b[0]), cy: f(t.b[1]), r: 2 + 3 * Math.sqrt(t.I), fill: 'url(#sChispa)', opacity: .3 + .7 * Math.sqrt(t.I) }, gg);
      if (Math.abs(r2 - RS) < .5 && t.dentro !== true) el('circle', { cx: f(t.b[0]), cy: f(t.b[1]), r: 3, fill: 'url(#sChispa)', opacity: .6 * Math.sqrt(t.I) }, gg);
    });
    return tr;
  };

  // ───────── Láser de línea en su soporte ─────────
  SN.laser = function (p, o) {
    o = o || {}; var gg = g(p), xr = 30, zr = -40, x0 = -14, x1 = 92, y = YC, z = 2;
    // pie redondo y varilla con nuez
    O.sombraSuelo(gg, xr - 40, xr + 40, zr - 30, zr + 34, .3);
    O.cilY(gg, xr, zr, 38, 0, 13, { fill: 'url(#nCil)', tapaFill: 'url(#nTapa)' });
    O.cilY(gg, xr, zr, 6, 13, y + 70, { fill: 'url(#cVar)', tapaFill: '#dfe5e9' });
    var nz = { x0: xr - 12, x1: xr + 12, y0: y - 13, y1: y + 13, z0: zr - 12, z1: zr + 12 };
    O.caja(gg, nz, { frente: 'url(#nFrente)', tapa: 'url(#nTapa)', lado: 'url(#nLado)' });
    O.cilZ(gg, xr, y + 3, zr + 12, zr + 26, 4, { fill: 'url(#cVar)', tapaFill: '#b8c1c8' });
    // brazo hasta el láser
    O.cilZ(gg, xr, y, zr - 4, z - 8, 4.5, { fill: 'url(#cVar)', tapaFill: '#b8c1c8' });
    // abrazadera
    O.caja(gg, { x0: xr - 9, x1: xr + 9, y0: y - 12, y1: y + 12, z0: z - 12, z1: z + 12 }, { frente: 'url(#nFrente)', tapa: 'url(#nTapa)', lado: 'url(#nLado)' });
    // cuerpo del módulo láser (Ø 18), cabeza con lente cilíndrica
    O.cilX(gg, x0, x1 - 14, y, z, 9, { fill: 'url(#nCilV)', tapaFill: '#22272c' });
    O.cilX(gg, x1 - 14, x1, y, z, 7.5, { fill: 'url(#cVarH)', tapaFill: '#c9d0d6' });
    O.cilX(gg, x1, x1 + 1.5, y, z, 5, { fill: '#1d2226', tapaFill: '#0d1012' });
    var ap = P(x1 + 1.6, y, z);
    el('ellipse', { cx: ap[0], cy: ap[1], rx: 1.7, ry: 4, fill: '#ff3b26', opacity: o.encendido ? 1 : .25 }, gg);
    if (o.encendido) el('ellipse', { cx: ap[0], cy: ap[1], rx: 6, ry: 9, fill: 'url(#sChispa)', opacity: .8 }, gg);
    // moleteado de enfoque
    for (var i = 0; i < 8; i++) { var xa = x1 - 13 + i * 1.5, a = P(xa, y + 7.4, z + 1), b = P(xa, y - 7.4, z + 1); el('line', { x1: f(a[0]), y1: f(a[1]), x2: f(b[0]), y2: f(b[1]), stroke: '#6c7680', 'stroke-width': .5 }, gg); }
    // brillo del cuerpo
    el('path', { d: d([P(x0 + 2, y + 6.2, z + 5), P(x1 - 16, y + 6.2, z + 5)], false), stroke: '#fff', 'stroke-width': 1.4, opacity: .28, fill: 'none' }, gg);
    // etiqueta amarilla de aviso
    var e1 = P(x0 + 30, y + 8.6, z + 2), e2 = P(x0 + 64, y + 8.6, z + 2), e3 = P(x0 + 64, y - 8.6, z + 2), e4 = P(x0 + 30, y - 8.6, z + 2);
    poly(gg, [e1, e2, e3, e4], { fill: '#f2c400' });
    poly(gg, [e1, e2, e3, e4], { fill: '#000', opacity: .18, transform: 'translate(0,' + 6 + ')', 'clip-path': '' });
    var tc = P(x0 + 41, y + 1, z + 2); txt(gg, f(tc[0]), f(tc[1] + 1), '⚠', { 'font-size': 9, fill: '#111', 'text-anchor': 'middle' });
    var tt = P(x0 + 56, y + 3, z + 2); txt(gg, f(tt[0]), f(tt[1] - 1), i18n.t('CLASE 2'), { 'font-size': 4.6, 'font-weight': 800, fill: '#111', 'text-anchor': 'middle' });
    var t2 = P(x0 + 56, y - 3, z + 2); txt(gg, f(t2[0]), f(t2[1] + 2), '650 nm', { 'font-size': 4.6, 'font-weight': 600, fill: '#111', 'text-anchor': 'middle' });
    // cable trasero hasta la caja de pilas
    var c0 = P(x0 - 1, y, z), c1 = P(x0 - 40, y - 60, z + 30), c2 = P(0, 10, 90), c3 = P(40, 14, 92);
    K.el('path', { d: 'M' + f(c0[0]) + ' ' + f(c0[1]) + ' C' + f(c1[0]) + ' ' + f(c1[1]) + ' ' + f(c2[0]) + ' ' + f(c2[1]) + ' ' + f(c3[0]) + ' ' + f(c3[1]), stroke: '#15181b', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }, gg);
    K.el('path', { d: 'M' + f(c0[0]) + ' ' + f(c0[1] - 1) + ' C' + f(c1[0]) + ' ' + f(c1[1] - 1) + ' ' + f(c2[0]) + ' ' + f(c2[1] - 1) + ' ' + f(c3[0]) + ' ' + f(c3[1] - 1), stroke: '#5d666e', 'stroke-width': .7, fill: 'none', opacity: .7 }, gg);
    // caja de pilas con interruptor
    var bx = { x0: 40, x1: 108, y0: 0, y1: 26, z0: 70, z1: 110 };
    O.sombraSuelo(gg, bx.x0, bx.x1, bx.z0, bx.z1, .3);
    O.caja(gg, bx, { frente: 'url(#nFrente)', tapa: 'url(#nTapa)', lado: 'url(#nLado)', tex: 'tSatin', texOp: .5 });
    var sw = { x0: 60, x1: 76, y0: 26, y1: 30, z0: 82, z1: 98 };
    O.caja(gg, sw, { frente: '#1a1d20', tapa: o.encendido ? '#c22a1c' : '#5b1a14', lado: '#111' });
    var lt = P(92, 26, 90); el('circle', { cx: lt[0], cy: lt[1], r: 2.3, fill: o.encendido ? '#ff5038' : '#3d1612' }, gg);
    if (o.encendido) el('circle', { cx: lt[0], cy: lt[1], r: 6, fill: 'url(#sChispa)', opacity: .7 }, gg);
    var tl = P(74, 12, 110); txt(gg, f(tl[0]), f(tl[1]), '2 × ' + i18n.num(1.5, 1) + ' V', { 'font-size': 8.5, 'font-weight': 600, fill: '#c9d0d6', 'text-anchor': 'middle' });
    return gg;
  };

  // ───────── Taco de haya con dos ranuras (A delante, B detrás) ─────────
  // o.ranuras: [{ letra, pieza: { tinte, canto } | null }]: A a la izquierda, B a la derecha. Devuelve un grupo por pieza.
  var TX0 = SN.TX0 = 378, TX1 = SN.TX1 = 622, TCX = SN.TCX = { A: 440, B: 560 };
  SN.taco = function (p, o) {
    var gg = g(p), x0 = TX0, x1 = TX1, z0 = 0, z1 = 44, out = {};
    O.sombraSuelo(gg, x0, x1, z0, z1, .3);
    O.caja(gg, { x0: x0, x1: x1, y0: 0, y1: 16, z0: z0, z1: z1 }, { frente: 'url(#haya)', tapa: 'url(#hayaTapa)', lado: 'url(#hayaLado)', tex: 'tGrano', texOp: .8 });
    // chaflán claro en la arista de delante
    el('path', { d: d([P(x0, 16, z1), P(x1, 16, z1)], false), stroke: '#f6e3c4', 'stroke-width': 1.2, opacity: .8, fill: 'none' }, gg);
    o.ranuras.forEach(function (rn) {
      var zc = 22, sg = g(gg), cx = TCX[rn.letra], x0 = cx - 58, x1 = cx + 58;
      // ranura fresada: fondo oscuro y labio de luz delante
      poly(sg, [P(x0 + 8, 16.05, zc + 8.5), P(x1 - 8, 16.05, zc + 8.5), P(x1 - 8, 16.05, zc - 8.5), P(x0 + 8, 16.05, zc - 8.5)], { fill: '#5a3d22', opacity: .85 });
      el('path', { d: d([P(x0 + 8, 16.1, zc + 8.5), P(x1 - 8, 16.1, zc + 8.5)], false), stroke: '#f3d9b0', 'stroke-width': .8, opacity: .7, fill: 'none' }, sg);
      // letra grabada a la izquierda de la ranura
      var lq = P(cx, 16.1, zc + 15); txt(sg, f(lq[0]), f(lq[1] + 3), rn.letra, { 'font-size': 11, 'font-weight': 800, fill: '#4b3119', opacity: .8, 'text-anchor': 'middle' });
      if (rn.pieza) {
        var pz = rn.pieza, atras = [], del = [], rr = RS, hh = GR / 2;
        for (var i = 0; i <= 48; i++) { var a = Math.PI * i / 48; atras.push(P(cx + rr * Math.cos(a), 13 + rr * Math.sin(a), zc - hh)); del.push(P(cx + rr * Math.cos(a), 13 + rr * Math.sin(a), zc + hh)); }
        var ph = g(sg, { class: 'pieza' });
        // sombra que la pieza deja sobre la madera, detrás
        poly(ph, [P(cx - rr, 16.2, zc - hh), P(cx + rr, 16.2, zc - hh), P(cx + rr + 14, 16.2, zc - hh - 10), P(cx - rr + 14, 16.2, zc - hh - 10)], { fill: '#3a2612', opacity: .18, filter: 'url(#sB3)' });
        poly(ph, hull(atras.concat(del)), { fill: pz.tinte, opacity: .4 });
        // canto curvo pulido: una banda entre las dos caras, más oscura en los bordes
        poly(ph, del.concat(atras.slice().reverse()), { fill: 'url(#sPmmaCanto)', opacity: .95 });
        el('path', { d: d(atras, false), fill: 'none', stroke: pz.canto, 'stroke-width': 1.1, opacity: .75 }, ph);
        // la cara plana de abajo se ve a través del bloque como una línea clara
        el('path', { d: d([atras[0], atras[48]], false), stroke: '#ffffff', 'stroke-width': .8, opacity: .5, fill: 'none' }, ph);
        poly(ph, del, { fill: 'url(#sPmmaCara)' });
        poly(ph, del, { fill: pz.tinte, opacity: .22 });
        el('path', { d: d(del, false), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.3, opacity: .92 }, ph);
        el('path', { d: d(del, false), fill: 'none', stroke: pz.canto, 'stroke-width': .45, opacity: .8, transform: 'translate(.6,.7)' }, ph);
        el('path', { d: d(del.slice(28, 44), false), fill: 'none', stroke: '#ffffff', 'stroke-width': 2.8, opacity: .6, 'stroke-linecap': 'round' }, ph);
        el('path', { d: d(del.slice(4, 10), false), fill: 'none', stroke: '#ffffff', 'stroke-width': 1.6, opacity: .45, 'stroke-linecap': 'round' }, ph);
        // la base dentro de la ranura
        var base = [P(x0 + 8, 16.2, zc + 8.5), P(x1 - 8, 16.2, zc + 8.5), P(x1 - 8, 19.5, zc + 8.5), P(x0 + 8, 19.5, zc + 8.5)];
        poly(ph, base, { fill: 'url(#haya)' }); O.textura(ph, base, 'tGrano', .8);
        el('path', { d: d([base[3], base[2]], false), stroke: '#f6e3c4', 'stroke-width': .9, opacity: .8, fill: 'none' }, ph);
        // zona para cogerla
        poly(ph, hull(atras.concat(del)), { fill: '#fff', opacity: 0 });
        out[rn.letra] = ph;
      }
    });
    // etiqueta de papel pegada al frente
    var lb = P(x0 + 14, 8, z1 + .3);
    el('rect', { x: f(lb[0] - 11), y: f(lb[1] - 8), width: 52, height: 14, rx: 1.5, fill: '#f6f2e6', stroke: '#bdb39b', 'stroke-width': .6 }, gg);
    txt(gg, f(lb[0] - 7), f(lb[1] + 2.5), o.rotulo || 'SEMICILINDROS', { 'font-size': 6.6, 'font-weight': 700, 'letter-spacing': .5, fill: '#3b3326' });
    return out;
  };
})();
