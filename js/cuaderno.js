'use strict';
// ============================================================
//  Guion de la práctica y cuaderno de laboratorio (nivel guiado)
//  El alumno escribe cada valor y la práctica lo comprueba como
//  lo haría un técnico que ha estado mirando: a cuántos grados
//  está el disco, qué pieza hay y hacia dónde mira, y qué ángulo
//  marca de verdad cada rayo en la escala.
// ============================================================

const FILAS_I = [10, 20, 30, 40, 50, 60, 70];
const PASOS = [
    ['Colocar el semicilindro', 'Arrastra el semicilindro A del taco hasta el disco: queda con la cara plana sobre la línea 90-90 y centrado.'],
    ['Disco a 0°: ¿se desvía la luz?', 'Enciende el láser con el interruptor de la caja de pilas, pon el disco a 0° y mira por dónde sale.'],
    ['Girar el disco y leer el ángulo de refracción', 'De 10 en 10° hasta 70°: gira el disco desde el pomo hasta que el rayo que entra marque el ángulo y lee en la vista ampliada dónde sale. Los dos ángulos se cuentan desde la línea roja del 0 (la normal), no desde la cara plana.'],
    ['Comparar tus medidas', '¿Qué se mantiene igual de una fila a otra?'],
    ['Mirar la luz que vuelve', 'Busca el rayo que se refleja en la cara plana: lleva hasta él el recuadro de la vista ampliada y apunta su ángulo.'],
    ['Encender «Lo que no se ve»', 'Mira qué le pasa a la onda de luz al entrar en el metacrilato.'],
    ['Calcular el índice de refracción', 'n es la media de tus cocientes sen i / sen r.'],
    ['Dar la vuelta al semicilindro', 'Ahora la luz entra por la cara curva. Sube el ángulo hasta que deje de salir luz por la cara plana: ese es el ángulo límite, L.'],
    ['Calcular n con el ángulo límite', 'n = 1 / sen L. ¿Sale lo mismo que en el paso 7?'],
    ['Reto: la pieza B', 'Pon en el disco la pieza B del taco y mide su índice de refracción. El método lo eliges tú.'],
];
const PASO7_BACH = ['Representar sen i frente a sen r', 'Los puntos tienen que quedar en una recta que pasa por el origen: su pendiente es n.'];
const N_PASOS = PASOS.length;

let CU = { tocado: {} };
function cuadernoNuevo() {
    CU = { txt: {}, val: {}, ok: {}, tec: null, resp: { cero: null, cociente: null, ondas: null, total: null }, respOk: {},
        recta: { k: 1.3 }, rectaOk: false, tecGraf: null, guionAbierto: false, tocado: {} };
    cerrarGrafica();
}

function pasoActual() {
    if (E.nivel !== 'guiada') return 0;
    const o = CU.ok, r = CU.respOk;
    if (!CU.tocado.colocada) return 1;
    if (!r.cero) return 2;
    if (!FILAS_I.every(i => o['r' + i])) return 3;
    if (!r.cociente) return 4;
    if (!o.refl) return 5;
    if (!r.ondas) return 6;
    if (!o.n1) return 7;
    if (!(o.L && r.total)) return 8;
    if (!o.n2) return 9;
    if (!o.nB) return 10;
    return 11;
}
const paso7 = () => (E.curso === 'bach' ? PASO7_BACH : PASOS[6]);

// ── Guion ──────────────────────────────────────────────────
function renderGuion() {
    if (E.nivel !== 'guiada') return;
    const a = pasoActual() - 1, completo = a >= N_PASOS, P = i => (i === 6 ? paso7() : PASOS[i]);
    const li = i => `<li class="ahora" aria-current="step"><i>${i + 1}</i><div><b>${i18n.t(P(i)[0])}</b><span>${i18n.t(P(i)[1])}</span></div></li>`;
    document.getElementById('lista-pasos').innerHTML = PASOS.map((p, i) => i < a
        ? `<li class="hecho"><i aria-hidden="true">✓</i><span class="sr-only">${i18n.t('Hecho:')} </span>${i18n.t(P(i)[0])}</li>`
        : i === a ? li(i) : `<li><i>${i + 1}</i>${i18n.t(P(i)[0])}</li>`).join('');
    const nota = document.getElementById('guion-paso');
    nota.textContent = completo ? '✓ ' + i18n.t('{n} de {n}', { n: N_PASOS }) : i18n.t('Paso {a} de {n}', { a: a + 1, n: N_PASOS });
    nota.classList.toggle('completo', completo);
    document.getElementById('guion-cab').setAttribute('aria-expanded', String(CU.guionAbierto));
    document.getElementById('guion-cuerpo').hidden = !CU.guionAbierto;
    const plegado = document.getElementById('guion-plegado');
    plegado.hidden = CU.guionAbierto || completo;
    plegado.innerHTML = completo ? '' : li(a);
}

// ── Leer lo que escribe el alumno ──────────────────────────
function leerNumero(texto) {
    // admite lo que escriben de verdad: «19,5º», «19'5», «r = 19,5», «19,5 grados»
    const limpio = String(texto || '').trim().toLowerCase().replace(/[−–—]/g, '-').replace(/\s+/g, '')
        .replace(/^[a-z]{1,2}\d?=/, '').replace(/(\d)'(\d)/, '$1,$2').replace(/[º˚]/g, '°')
        .replace(/°?(grados?|graus?|gradu(ak)?|degrees?|deg|gr)\.?$/, '°');
    const m = /^(-?\d+(?:[.,]\d+)?)°?$/.exec(limpio);
    if (!m) return null;
    const num = m[1].replace(',', '.');
    return { x: parseFloat(num), dec: num.includes('.') ? num.split('.')[1].length : 0 };
}
const n1 = v => i18n.num(v, 1), n2 = v => i18n.num(v, 2), n3 = v => i18n.num(v, 3);
const sen = g => Math.sin(g * RAD);
// Lo que marca de verdad la escala para cada haz (en grados, desde la normal)
const rReal = () => Math.abs(SN.optica(Math.abs(E.th), nActual()).r);
const lReal = n => Math.asin(1 / n) / RAD;
function cocientes() {
    return FILAS_I.filter(i => CU.ok['r' + i]).map(i => ({ i, r: CU.val['r' + i], ir: i / CU.val['r' + i], ss: sen(i) / sen(CU.val['r' + i]) }));
}
const media = a => a.reduce((s, x) => s + x, 0) / a.length;

let pintando = false;
function comprobar(id) {
    const texto = (CU.txt[id] || '').trim();
    if (pintando || !texto || CU.ok[id]) return;
    const T = (s, v) => i18n.t(s, v);
    const bien = msg => { CU.ok[id] = true; CU.tec = { tipo: 'bien', msg }; };
    const revisa = msg => { CU.ok[id] = false; CU.tec = { tipo: 'revisa', msg }; };
    const hecho = () => { renderGuion(); renderCuaderno(true); if (CU.tec) anunciar((CU.tec.tipo === 'bien' ? '' : T('Revisa:') + ' ') + CU.tec.msg); };
    const e = leerNumero(texto);
    if (!e) { revisa(T('Escribe solo el número, por ejemplo {ej}.', { ej: id.startsWith('n') ? n2(1.5) : n1(19.5) })); return hecho(); }
    const x = e.x, th = Math.abs(E.th);
    const montaje = (vuelta) => {
        if (E.enDisco !== 'A') return T(E.enDisco === 'B' ? 'En el disco está la pieza B. Esta parte se hace con el semicilindro A.' : 'No hay ningún semicilindro en el disco.');
        if (!E.laser) return T('Enciende antes el láser.');
        if (!!E.vuelta !== vuelta) return T(vuelta ? 'Primero da la vuelta al semicilindro: botón «Dar la vuelta al semicilindro».' : 'El semicilindro está dado la vuelta. Vuelve a ponerlo como al principio, con la cara plana hacia el láser.');
        return '';
    };

    if (/^r\d+$/.test(id)) {
        const i = +id.slice(1), r = rReal(), pega = montaje(false);
        const m = Math.round(r / 10) * 10;
        if (pega) revisa(pega);
        else if (Math.abs(th - i) > .25) revisa(T('El rayo que entra marca {a}° en el disco: gíralo hasta el {i}.', { a: n1(th), i }));
        else if (e.dec > 1) revisa(T('Sobran cifras: con una escala de 1° se aprecia como mucho el medio grado.'));
        else if (Math.abs(x - r) <= .55) { CU.val[id] = x; bien(T('Bien leído: r = {r}°.', { r: i18n.num(x, e.dec) }) + (i === 10 ? ' ' + T('El cuaderno calcula los cocientes de cada fila.') : '')); }
        else if (Math.abs(x - (90 - r)) <= 1) revisa(T('Cuenta desde la línea roja del 0 (la normal), no desde la cara plana: lo que has leído es el ángulo del rayo con la cara.'));
        else if (Math.abs(x - i) <= .6) revisa(T('Ese es el ángulo del rayo que entra. Lee dónde toca la escala el rayo que sale, al otro lado del centro.'));
        else if (Math.abs(x - (2 * m - r)) <= .3 && Math.abs(x - r) > .55) revisa(T('Mira hacia qué lado crecen los números de la escala: cuenta las rayas desde el {m} hacia el número siguiente.', { m: m > r ? m - 10 : m }));
        else if (Math.abs(x - r) <= 1.6) revisa(T('Casi: afina con la vista ampliada. La escala marca grados; estima el medio grado.'));
        else revisa(T('No coincide. Lee en la vista ampliada dónde corta el centro de la raya roja la escala.'));
    } else if (id === 'refl') {
        const r = rReal(), pega = montaje(false);
        if (pega) revisa(pega);
        else if (th < 5) revisa(T('Gira el disco: a 0° el reflejado vuelve por el mismo camino que el que entra y no se distingue.'));
        else if (Math.abs(x - th) <= .55) { CU.val.refl = x; CU.val.reflTh = th; const R = SN.optica(th, nActual()).R; bien(T('Igual que el de incidencia ({i}°): sale al otro lado de la normal con el mismo ángulo. Y mira lo débil que es: a {i}° se refleja solo un {R} % de la luz; el resto entra.', { i: n1(th), R: i18n.num(R * 100, 1) })); }
        else if (Math.abs(x - r) <= .6) revisa(T('Ese es el rayo que entra en el metacrilato. El reflejado vuelve hacia el lado del láser.'));
        else if (Math.abs(x - (90 - th)) <= 1) revisa(T('Cuenta desde la línea roja del 0, no desde la cara plana.'));
        else if (Math.abs(x - 2 * th) <= 1) revisa(T('Ese es el ángulo entre el rayo que entra y el reflejado. Cuenta solo desde la línea roja del 0.'));
        else revisa(T('No coincide. Lleva el recuadro de la vista ampliada hasta el reflejado: es el rayo débil que vuelve hacia la izquierda.'));
    } else if (id === 'n1') {
        const c = cocientes(), m = media(c.map(q => q.ss)), mir = media(c.map(q => q.ir));
        if (E.curso === 'bach') {
            const k = CU.val.k;
            if (Math.abs(x - 1 / k) < .02) revisa(T('Al revés: en la gráfica, sen i está en el eje vertical. n = pendiente.'));
            else if (Math.abs(x - k) > .006) revisa(T('n es la pendiente de tu recta: {k}.', { k: n3(k) }));
            else if (e.dec < 2) revisa(T('Escribe n con dos o tres decimales.'));
            else { CU.val.n1 = x; bien(T('n = {n}: en el metacrilato la luz va {n} veces más despacio que en el aire.', { n: i18n.num(x, e.dec) })); }
        } else if (Math.abs(x - mir) < .012 && Math.abs(mir - m) > .02) revisa(T('Esa es la media de i / r, pero i / r crece de fila en fila: no es un número fijo del material. Usa la otra columna.'));
        else if (e.dec < 2) revisa(T('Escribe n con dos decimales, como tus cocientes.'));
        else if (Math.abs(x - m) > .012) revisa(T('Repasa la media: suma los siete cocientes sen i / sen r y divide entre 7.'));
        else { CU.val.n1 = x; bien(T('n = {n}: en el metacrilato la luz va {n} veces más despacio que en el aire.', { n: i18n.num(x, e.dec) })); }
    } else if (id === 'L') {
        const L = lReal(piezaDe('A').n), pega = montaje(true);
        if (pega) revisa(pega);
        else if (!CU.tocado.total) revisa(T('Sube el ángulo hasta que deje de salir luz por la cara plana y apunta dónde pasa.'));
        else if (e.dec > 1) revisa(T('Sobran cifras: con una escala de 1° se aprecia como mucho el medio grado.'));
        else if (Math.abs(x - L) <= .6) { CU.val.L = x; bien(T('L = {L}°: a partir de ahí, por la cara plana no sale nada.', { L: i18n.num(x, e.dec) })); }
        else if (Math.abs(x - (90 - L)) <= 1) revisa(T('Cuenta desde la línea roja del 0, no desde la cara plana.'));
        else if (x > L) revisa(T('A {x}° ya no sale luz, pero empezó antes. Baja despacio, de medio grado en medio grado, y busca el ángulo justo en que se apaga.', { x: i18n.num(x, e.dec) }));
        else revisa(T('A {x}° todavía sale luz por la cara plana, casi rasante. Sube un poco más.', { x: i18n.num(x, e.dec) }));
    } else if (id === 'n2') {
        const L = CU.val.L, n = 1 / sen(L);
        if (Math.abs(x - sen(L)) < .01) revisa(T('Eso es sen L. n = 1 / sen L.'));
        else if (Math.abs(x - n) > .008) revisa(T('Repasa la cuenta: n = 1 / sen {L}°.', { L: n1(L) }));
        else if (e.dec < 2) revisa(T('Escribe n con dos decimales.'));
        else { CU.val.n2 = x; const d = Math.abs(x - CU.val.n1) / CU.val.n1 * 100; bien(T('n = {a} con el ángulo límite y {b} con la ley de Snell: se diferencian un {p} %. Dos caminos distintos llevan al mismo número.', { a: i18n.num(x, e.dec), b: n2(CU.val.n1), p: n1(d) })); }
    } else if (id === 'nB') {
        const nB = VIDRIO_B.n;
        if (!CU.tocado.B && !CU.tocado.Btotal) revisa(T('Pon antes la pieza B en el disco (tócala en el taco) y mide con ella.'));
        else if (Math.abs(x - piezaDe('A').n) < .006 && Math.abs(nB - piezaDe('A').n) > .02) revisa(T('Ese es el del metacrilato. Mide con la pieza B.'));
        else if (Math.abs(x - nB) <= .02) { CU.val.nB = x; bien(T('¡Bien medido! La pieza B es vidrio: n = 1,52. Frena la luz un poco más que el metacrilato.')); }
        else revisa(T('No coincide. Mide con la pieza B como hiciste con el metacrilato: un ángulo, su r y n = sen i / sen r; o el ángulo límite y n = 1 / sen L.'));
    }
    return hecho();
}

// ── Preguntas ──────────────────────────────────────────────
function opcionesCero() {
    const T = s => i18n.t(s);
    return [
        { txt: T('Sigue recta: no se desvía.'), ok: true, exp: T('Sale por el 0 del otro lado. Si la luz llega por la normal, perpendicular a la cara, no se desvía: la desviación depende del ángulo, y a 0° es cero.') },
        { txt: T('Se desvía un poco, como siempre que la luz cambia de medio.'), exp: T('Mira la escala del otro lado: sale por el 0. Cambiar de medio no basta; hace falta llegar inclinada.') },
        { txt: T('No entra: se refleja entera.'), exp: T('Mira la cara curva: la luz atraviesa el metacrilato y sale por el 0 del otro lado.') },
    ];
}
function opcionesCociente() {
    const T = (s, v) => i18n.t(s, v), c = cocientes(), ir = c.map(q => q.ir), ss = c.map(q => q.ss), dif = c.map(q => q.i - q.r);
    const m = media(ss), d = Math.max(...ss.map(x => Math.abs(x - m)));
    return [
        { txt: T('i / r'), exp: T('i / r pasa de {a} a {b}: crece con el ángulo. El ángulo refractado no es proporcional al incidente.', { a: n2(ir[0]), b: n2(ir[ir.length - 1]) }) },
        { txt: T('La diferencia i − r'), exp: T('La diferencia pasa de {a}° a {b}°: cuanto más inclinada llega la luz, más se desvía.', { a: n1(dif[0]), b: n1(dif[dif.length - 1]) }) },
        { txt: T('sen i / sen r'), ok: true, exp: T('sen i / sen r se queda en {m} en todas las filas (± {d}). Es la ley de Snell: sen i = n · sen r, y ese número, n, es el índice de refracción del metacrilato.', { m: n2(m), d: n2(d) }) },
    ];
}
function opcionesOndas() {
    const T = s => i18n.t(s);
    return [
        { txt: T('Va más despacio y sus crestas se juntan.'), ok: true, exp: T('Dentro, la luz va 1,49 veces más despacio. Cada vaivén dura lo mismo, así que en ese tiempo avanza menos y las crestas quedan más juntas (de 650 a 436 nm). Como la onda llega inclinada, un lado frena antes que el otro y la onda gira: por eso se desvía.') },
        { txt: T('Va más deprisa, porque el material es más denso.'), exp: T('Eso le pasa al sonido en los sólidos, no a la luz. Mira las crestas: dentro están más juntas, así que avanza menos en cada vaivén. Va más despacio.') },
        { txt: T('Cambia de color.'), exp: T('El color lo da cuántas crestas pasan cada segundo, y esas no cambian: dentro pasan las mismas. Lo que cambia es la distancia entre crestas.') },
    ];
}
function opcionesTotal() {
    const T = s => i18n.t(s);
    return [
        { txt: T('Se queda atrapada dentro del metacrilato.'), exp: T('La luz no puede quedarse quieta dentro. Mira la cara curva: la luz sale por ella, por el otro lado de la normal.') },
        { txt: T('Se refleja entera en la cara plana y sale por la cara curva.'), ok: true, exp: T('Por eso se llama reflexión total: el reflejado, que antes era débil, se lleva toda la luz. Así viaja la luz por una fibra óptica.') },
        { txt: T('Sigue saliendo, pero tan débil que no se ve.'), exp: T('Apaga la luz de la sala y míralo: por la cara plana no sale nada, y el reflejado brilla tanto como el rayo que entra.') },
    ];
}
const OPCIONES = { cero: opcionesCero, cociente: opcionesCociente, ondas: opcionesOndas, total: opcionesTotal };
function elegirRespuesta(cual, k) {
    if (CU.respOk[cual]) return;
    CU.resp[cual] = k;
    const o = OPCIONES[cual]()[k];
    if (o.ok) CU.respOk[cual] = true;
    CU.tec = null;
    renderGuion(); renderCuaderno(true);
    anunciar(o.exp);
}

// ── Gráfica sen i – sen r (Bachillerato) ───────────────────
const GR = { w: 796, h: 446, x0: 78, x1: 770, y0: 392, y1: 26 };
const EJE = { xmax: .7, ymax: 1, dx: .1, dy: .2, xrot: 'sen r', yrot: 'sen i' };
function puntos() { return cocientes().map(q => ({ x: sen(q.r), y: sen(q.i) })); }
function pendienteOrigen(ps) { let a = 0, b = 0; ps.forEach(p => { a += p.x * p.y; b += p.x * p.x; }); return a / b; }
function dibujarEjes(s, R, grande) {
    const X = v => R.x0 + (R.x1 - R.x0) * v / EJE.xmax, Y = v => R.y0 - (R.y0 - R.y1) * v / EJE.ymax, fs = grande ? 15 : 11;
    K.el('rect', { x: R.x0, y: R.y1, width: R.x1 - R.x0, height: R.y0 - R.y1, fill: '#fffefb', stroke: '#8796a3', 'stroke-width': 1 }, s);
    for (let v = 0; v <= EJE.xmax + 1e-9; v += .05) K.el('line', { x1: X(v), y1: R.y1, x2: X(v), y2: R.y0, stroke: '#c9a27a', 'stroke-width': Math.round(v * 100) % 10 ? .5 : .9, opacity: .55 }, s);
    for (let v = 0; v <= EJE.ymax + 1e-9; v += .1) K.el('line', { x1: R.x0, y1: Y(v), x2: R.x1, y2: Y(v), stroke: '#c9a27a', 'stroke-width': Math.round(v * 10) % 2 ? .5 : .9, opacity: .55 }, s);
    for (let v = 0; v <= EJE.xmax + 1e-9; v += EJE.dx) K.txt(s, X(v), R.y0 + fs + 4, i18n.num(v, 1), { 'font-size': fs, 'text-anchor': 'middle', fill: '#3a4855' });
    for (let v = 0; v <= EJE.ymax + 1e-9; v += EJE.dy) K.txt(s, R.x0 - 6, Y(v) + 4, i18n.num(v, 1), { 'font-size': fs, 'text-anchor': 'end', fill: '#3a4855' });
    if (grande) {
        K.txt(s, (R.x0 + R.x1) / 2, R.h - 6, i18n.t(EJE.xrot), { 'font-size': 15, 'text-anchor': 'middle', 'font-weight': 650, fill: '#14202b' });
        K.txt(s, 20, (R.y0 + R.y1) / 2, i18n.t(EJE.yrot), { 'font-size': 15, 'text-anchor': 'middle', 'font-weight': 650, fill: '#14202b', transform: `rotate(-90 20 ${(R.y0 + R.y1) / 2})` });
    } else K.txt(s, R.x0 + 6, R.y1 + 13, i18n.t('sen i'), { 'font-size': 12, 'font-weight': 650, fill: '#3a4855' });
    return { X, Y };
}
function cruz(s, x, y, r, color) { K.el('path', { d: `M${x - r} ${y - r} L${x + r} ${y + r} M${x - r} ${y + r} L${x + r} ${y - r}`, stroke: color || '#14305c', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, s); }
function dibujarMini(s) {
    vaciar(s);
    const R = { w: 360, h: 124, x0: 34, x1: 348, y0: 104, y1: 6 }, A = dibujarEjes(s, R, false);
    if (CU.rectaOk) { const xm = Math.min(EJE.xmax, EJE.ymax / CU.val.k); K.el('line', { x1: A.X(0), y1: A.Y(0), x2: A.X(xm), y2: A.Y(CU.val.k * xm), stroke: '#005a80', 'stroke-width': 2 }, s); }
    puntos().forEach(p => cruz(s, A.X(p.x), A.Y(p.y), 4));
    K.txt(s, R.x1 - 4, R.y0 - 6, i18n.t('sen r'), { 'font-size': 12, 'font-weight': 650, fill: '#3a4855', 'text-anchor': 'end' });
    s.setAttribute('aria-label', i18n.t('Gráfica de sen i frente a sen r con {n} puntos', { n: puntos().length }));
}
let grafG = null;
function abrirGrafica() {
    if (E.nivel !== 'guiada') return;
    E.bloqueado = true;
    document.getElementById('velo').hidden = false; document.getElementById('sobre').hidden = false;
    dibujarGrafica();
    document.getElementById('sobre-cerrar').focus();
}
function cerrarGrafica() {
    const s = document.getElementById('sobre'); if (!s || s.hidden) { E.bloqueado = false; return; }
    s.hidden = true; document.getElementById('velo').hidden = true; E.bloqueado = false;
    renderGuion(); renderCuaderno();
}
function dibujarGrafica() {
    const s = document.getElementById('graf'), T = (t, v) => i18n.t(t, v), ps = puntos();
    vaciar(s);
    const A = dibujarEjes(s, GR, true);
    grafG = { A };
    const fijar = document.getElementById('graf-fijar'), pie = document.getElementById('graf-texto');
    const k = CU.rectaOk ? CU.val.k : CU.recta.k, xf = Math.min(EJE.xmax * .98, EJE.ymax * .98 / k);
    K.el('line', { x1: A.X(0), y1: A.Y(0), x2: A.X(xf), y2: A.Y(k * xf), stroke: '#005a80', 'stroke-width': 2.6, 'stroke-linecap': 'round' }, s);
    if (!CU.rectaOk) {   // asa para girar la regla alrededor del origen
        const g = K.g(s, { class: 'coger', tabindex: 0, role: 'slider', 'aria-label': T('Regla: girarla alrededor del origen. Flechas arriba y abajo.'), 'aria-valuetext': T('Pendiente {k}', { k: n3(k) }) });
        const hx = A.X(xf), hy = A.Y(k * xf);
        K.el('circle', { cx: hx, cy: hy, r: 22, fill: '#fff', opacity: 0 }, g);
        K.el('circle', { cx: hx, cy: hy, r: 11, fill: '#fff', stroke: '#005a80', 'stroke-width': 3 }, g);
        K.el('path', { d: `M${hx - 16} ${hy - 4} l-5 4 l5 4 M${hx + 16} ${hy - 4} l5 4 l-5 4`, fill: 'none', stroke: '#005a80', 'stroke-width': 2.2, 'stroke-linecap': 'round', transform: `rotate(-45 ${hx} ${hy})` }, g);
        K.el('circle', { class: 'foco', cx: hx, cy: hy, r: 17, fill: 'none', stroke: '#005a80', 'stroke-width': 2, 'stroke-dasharray': '5 3' }, g);
        grafG.asa = g;
        g.addEventListener('keydown', ev => { if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return; CU.recta.k = clamp(CU.recta.k + (ev.key === 'ArrowUp' ? 1 : -1) * (ev.shiftKey ? .05 : .005), 1, 2); CU.tecGraf = null; dibujarGrafica(); grafG.asa.focus(); ev.preventDefault(); });
    }
    ps.forEach(p => cruz(s, A.X(p.x), A.Y(p.y), 6));
    fijar.hidden = CU.rectaOk;
    if (CU.rectaOk) pie.innerHTML = T('Recta fijada: pendiente = <b>{k}</b>. Como sen i = n · sen r, la pendiente es el índice de refracción.', { k: n3(CU.val.k) });
    else pie.innerHTML = CU.tecGraf ? `<span class="pega">${CU.tecGraf}</span>` : T('Los puntos se alinean. Gira la regla desde el círculo hasta que pase lo más cerca posible de todos. Pendiente: <b>{k}</b>.', { k: n3(k) });
}
function fijarRecta() {
    if (CU.rectaOk) return;
    const k0 = pendienteOrigen(puntos()), k = CU.recta.k;
    if (Math.abs(k - k0) / k0 > .015) { CU.tecGraf = i18n.t(k > k0 ? 'La regla deja casi todos los puntos por debajo: inclínala un poco menos.' : 'La regla deja casi todos los puntos por encima: inclínala un poco más.'); dibujarGrafica(); anunciar(CU.tecGraf); return; }
    CU.val.k = Math.round(k * 1000) / 1000; CU.rectaOk = true;
    CU.tecGraf = null; CU.tec = { tipo: 'bien', msg: i18n.t('Recta trazada: pendiente = {k}. Cierra la gráfica y escribe n.', { k: n3(CU.val.k) }) };
    dibujarGrafica(); anunciar(CU.tec.msg);
}
function prepararGrafica() {
    const s = document.getElementById('graf');
    let coge = false;
    const mover = e => {
        const r = s.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * GR.w, y = (e.clientY - r.top) / r.height * GR.h;
        const sx = (x - GR.x0) / (GR.x1 - GR.x0) * EJE.xmax, sy = (GR.y0 - y) / (GR.y0 - GR.y1) * EJE.ymax;
        if (sx > .08) { CU.recta.k = clamp(Math.round(sy / sx * 1000) / 1000, 1, 2); CU.tecGraf = null; dibujarGrafica(); }
    };
    s.addEventListener('pointerdown', e => { if (grafG && grafG.asa && grafG.asa.contains(e.target)) { coge = true; try { s.setPointerCapture(e.pointerId); } catch (err) { /* */ } e.preventDefault(); } });
    s.addEventListener('pointermove', e => { if (coge) mover(e); });
    const fin = () => { coge = false; };
    s.addEventListener('pointerup', fin); s.addEventListener('pointercancel', fin);
    s.addEventListener('touchstart', e => { if (e.target.closest && e.target.closest('.coger')) e.preventDefault(); }, { passive: false });
    s.addEventListener('touchmove', e => { if (coge) e.preventDefault(); }, { passive: false });
    document.getElementById('sobre-cerrar').addEventListener('click', cerrarGrafica);
    document.getElementById('velo').addEventListener('click', cerrarGrafica);
    document.getElementById('graf-fijar').addEventListener('click', fijarRecta);
}

// ── Lo que diría el técnico al final ───────────────────────
function informe() {
    const T = (s, v) => i18n.t(s, v), c = cocientes(), out = [];
    const e10 = .5 / c[0].r * 100, e70 = .5 / c[c.length - 1].r * 100;
    out.push(T('Cada lectura de r tiene ± 0,5°: a 10° es un {a} % de r, y a 70°, un {b} %. Por eso los cocientes de las primeras filas bailan más que los de las últimas.', { a: i18n.num(e10, 0), b: i18n.num(e70, 1) }));
    const d = Math.abs(CU.val.n2 - CU.val.n1) / CU.val.n1 * 100;
    out.push(T(d < 2 ? 'Con la ley de Snell te salió n = {a}, y con el ángulo límite, n = {b}: están de acuerdo.' : 'Con la ley de Snell te salió n = {a}, y con el ángulo límite, n = {b}: se diferencian un {p} %, más de lo que da la escala. Repasa la fila que más se aparta.', { a: n2(CU.val.n1), b: n2(CU.val.n2), p: n1(d) }));
    return out;
}

// ── Cuaderno ───────────────────────────────────────────────
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function abierto(id, paso) {
    if (CU.ok[id]) return false;
    if (/^r\d+$/.test(id)) { const i = +id.slice(1), k = FILAS_I.indexOf(i); return paso === 3 && (k === 0 || !!CU.ok['r' + FILAS_I[k - 1]]); }
    if (id === 'refl') return paso === 5;
    if (id === 'n1') return paso === 7 && (E.curso !== 'bach' || CU.rectaOk);
    if (id === 'L') return paso === 8;
    if (id === 'n2') return paso === 9;
    if (id === 'nB') return paso === 10;
    return false;
}
function renderCuaderno(mantenerFoco) {
    if (E.nivel !== 'guiada' || pintando) return;
    pintando = true;
    try { pintarCuaderno(mantenerFoco); } finally { pintando = false; }
}
function pintarCuaderno(mantenerFoco) {
    const cuerpo = document.getElementById('cuaderno-cuerpo'), pie = document.getElementById('cuaderno-pie');
    const activo = document.activeElement, idFoco = activo && cuerpo.contains(activo) ? activo.id : null;
    const paso = pasoActual(), bach = E.curso === 'bach', T = (s, v) => i18n.t(s, v);
    let primera = true;
    const caja = (id, rot) => {
        const ok = !!CU.ok[id], ab = abierto(id, paso), act = ab && primera;
        if (ab) primera = false;
        return `<input id="dato-${id}" class="caja${ok ? ' hecha' : act ? ' activa' : ''}" type="text" inputmode="decimal" autocomplete="off" aria-label="${esc(Array.isArray(rot) ? T(rot[0], rot[1]) : T(rot))}" value="${esc(CU.txt[id] || '')}" ${ok ? 'readonly' : ab ? '' : 'disabled'}>`;
    };
    const auto = v => `<span class="auto">${v}</span>`;
    const tecHtml = () => (CU.tec ? `<p class="tecnico${CU.tec.tipo === 'revisa' ? ' revisa' : ''}" id="tecnico">${CU.tec.tipo === 'revisa' ? '<span class="sr-only">' + T('Revisa:') + ' </span>' : ''}${esc(CU.tec.msg)}</p>` : '');
    const pista = s => `<p class="tecnico pista" id="tecnico">${s}</p>`;
    const pregunta = (cual, titulo) => {
        const r = CU.resp[cual], ops = OPCIONES[cual]();
        if (CU.respOk[cual] && pasoActual() > { cero: 2, cociente: 4, ondas: 6, total: 8 }[cual]) {
            const o = ops.find(q => q.ok);
            return `<div class="bloque hecho"><h3>${titulo}</h3><p class="tecnico" id="tec-${cual}">${cual === 'cociente' ? '' : `<b>${esc(o.txt)}</b> `}${esc(o.exp)}</p></div>`;
        }
        let h = `<div class="bloque"><h3>${titulo}</h3><div class="opciones" role="group" aria-label="${esc(titulo)}">` + ops.map((o, k) =>
            `<button type="button" class="opcion${r === k ? (o.ok ? ' acierto' : ' fallo') : ''}" data-resp="${cual}:${k}" ${CU.respOk[cual] ? 'disabled' : ''}>${esc(o.txt)}</button>`).join('') + '</div>';
        if (r !== null) h += `<p class="tecnico${ops[r].ok ? '' : ' revisa'}" id="tec-${cual}">${esc(ops[r].exp)}</p>`;
        return h + '</div>';
    };
    let html = '';

    if (paso === 1) html += pista(T('Arrastra el semicilindro A del taco hasta el disco. En el disco, la marca del centro lo deja en su sitio.'));
    // 2 · a 0°
    if (paso === 2) {
        const listo = E.laser && E.enDisco === 'A' && !E.vuelta && E.th === 0;
        if (listo || CU.resp.cero !== null) html += pregunta('cero', T('Con el disco a 0°, la luz…'));
        else html += pista(T(!E.laser ? 'Enciende el láser: toca la caja de pilas.' : E.enDisco !== 'A' ? 'Pon el semicilindro A en el disco.' : 'Pon el disco a 0°: gíralo desde el pomo hasta que el rayo que entra quede sobre la línea roja.'));
    }
    // 3-4 · tabla
    if (paso >= 3) {
        html += `<table class="t3 sn"><thead><tr><th scope="col"><i>i</i><br>(°)</th><th scope="col"><i>r</i><br>(°)</th><th scope="col"><i>i</i> / <i>r</i></th><th scope="col">${T('sen')} <i>i</i> /<br>${T('sen')} <i>r</i></th></tr></thead><tbody>`;
        html += `<tr><td>${auto('0')}</td><td>${auto('0')}</td><td>${auto('—')}</td><td>${auto('—')}</td></tr>`;
        FILAS_I.forEach(i => {
            const id = 'r' + i, ok = CU.ok[id], r = CU.val[id];
            html += `<tr${abierto(id, paso) ? ' class="act"' : ''}><td>${auto(i)}</td><td>${caja(id, ['Ángulo de refracción con i = {i}°', { i }])}</td><td>${auto(ok ? n2(i / r) : '')}</td><td>${auto(ok ? n2(sen(i) / sen(r)) : '')}</td></tr>`;
        });
        html += '</tbody></table>';
        if (bach && paso <= 4) html += `<p class="nota-tabla">${T('Escala del disco: 1°. Se estima el medio grado: ± 0,5°.')}</p>`;
        if (paso === 3) html += tecHtml() || pista(T('Gira el disco hasta que el rayo que entra marque {i}° y lee r en la vista ampliada.', { i: FILAS_I.find(i => !CU.ok['r' + i]) }));
    }
    if (paso >= 4) html += pregunta('cociente', T('¿Qué se mantiene igual de una fila a otra?'));
    // 5 · reflejado
    if (paso >= 5) {
        html += `<table class="t3 cal"><tbody><tr${abierto('refl', paso) ? ' class="act"' : ''}><th scope="row">${T('Ángulo del rayo reflejado')} (°)<small>${T('con el disco a {i}°', { i: n1(CU.ok.refl ? CU.val.reflTh : Math.abs(E.th)) })}</small></th><td>${caja('refl', 'Ángulo del rayo reflejado, en grados')}</td></tr></tbody></table>`;
        if (paso === 5) html += tecHtml();
    }
    // 6 · ondas
    if (paso > 6) html += pregunta('ondas', T('Dentro del metacrilato, la luz…'));
    if (paso === 6) {
        if (CU.tocado.ondas) html += pregunta('ondas', T('Dentro del metacrilato, la luz…'));
        else html += pista(T('Pulsa «Lo que no se ve», debajo del banco.'));
    }
    // 7 · n (ESO: media; Bach: gráfica)
    if (paso >= 7) {
        if (bach) html += `<div class="mini"><div class="mini-cab"><span>${T('sen <i>i</i> frente a sen <i>r</i>')}</span><button type="button" class="bot${CU.rectaOk ? '' : ' bot-lleno'}" id="btn-grafica">⤢ ${T(CU.rectaOk ? 'Ampliar' : 'Abrir la gráfica')}</button></div><svg id="mini-svg" viewBox="0 0 360 124" role="img"></svg></div>`;
        if (!bach || CU.rectaOk) html += `<table class="t3 cal calc"><tbody><tr${abierto('n1', paso) ? ' class="act"' : ''}><th scope="row">${T('Índice de refracción')}, <i>n</i><small>${bach ? T('pendiente de la recta') : T('media de sen i / sen r')}</small></th><td>${caja('n1', 'Índice de refracción del metacrilato')}</td></tr></tbody></table>`;
        if (paso === 7) html += tecHtml();
    }
    // 8 · ángulo límite
    if (paso >= 8) {
        html += `<table class="t3 cal"><tbody><tr${abierto('L', paso) ? ' class="act"' : ''}><th scope="row">${T('Ángulo límite')}, <i>L</i> (°)<small>${T('deja de salir luz por la cara plana')}</small></th><td>${caja('L', 'Ángulo límite, en grados')}</td></tr></tbody></table>`;
        if (paso === 8 && !CU.ok.L) html += tecHtml() || pista(T(E.vuelta ? 'Sube el ángulo despacio y mira la luz que sale por la cara plana.' : 'Pulsa «Dar la vuelta al semicilindro», debajo del banco.'));
        if (paso === 8 && CU.ok.L) html += tecHtml();
        if (CU.ok.L) html += pregunta('total', T('Pasado el ángulo límite, ¿dónde está la luz que antes salía por la cara plana?'));
    }
    // 9 · n con L
    if (paso >= 9) {
        html += `<table class="t3 cal calc"><tbody><tr${abierto('n2', paso) ? ' class="act"' : ''}><th scope="row"><i>n</i> = 1 / ${T('sen')} <i>L</i><small>1 / ${T('sen')} ${n1(CU.val.L)}°</small></th><td>${caja('n2', 'Índice de refracción con el ángulo límite')}</td></tr></tbody></table>`;
        if (paso === 9) html += tecHtml();
    }
    // 10 · reto
    if (paso >= 10) {
        html += `<div class="fia"><b>${T('¿Cuánto te fías?')}</b> ${informe().map(esc).join(' ')}</div>`;
        html += `<table class="t3 cal calc reto"><tbody><tr${abierto('nB', paso) ? ' class="act"' : ''}><th scope="row">${T('Índice de la pieza B')}, <i>n</i><small>${T('el método lo eliges tú')}</small></th><td>${caja('nB', 'Índice de refracción de la pieza B')}</td></tr></tbody></table>`;
        html += tecHtml();
        if (CU.ok.nB) html += `<div class="otro"><span class="clavado" aria-hidden="true">${T('¡Bien medido!')}</span><p class="nota">${T('Práctica terminada. En el nivel libre hay 20 piezas más para medir.')}</p></div>`;
    }
    cuerpo.innerHTML = html;
    pie.innerHTML = `<span class="nota">${T('Láser rojo de 650 nm')}</span><button type="button" class="bot" id="btn-csv">⤓ ${T('Exportar CSV')}</button>`;

    cuerpo.querySelectorAll('input.caja').forEach(inp => {
        const id = inp.id.slice(5);
        inp.addEventListener('input', () => { CU.txt[id] = inp.value; });
        const probar = () => { if (pintando || !(CU.txt[id] || '').trim()) return; comprobar(id); };
        inp.addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); probar(); } });
        inp.addEventListener('change', probar);
    });
    cuerpo.querySelectorAll('[data-resp]').forEach(b => b.addEventListener('click', () => { const q = b.dataset.resp.split(':'); elegirRespuesta(q[0], +q[1]); }));
    const msv = document.getElementById('mini-svg');
    if (msv) { dibujarMini(msv); document.getElementById('btn-grafica').addEventListener('click', () => abrirGrafica()); }
    document.getElementById('btn-csv').addEventListener('click', exportarCSV);

    // se ve lo último que hay que mirar, y el foco sigue en el cuaderno
    const ultimo = cuerpo.querySelector('.otro') || cuerpo.querySelector('[id^="tec-"]') || cuerpo.querySelector('#tecnico') || cuerpo.querySelector('.caja.activa');
    if (ultimo && ultimo.scrollIntoView && cuerpo.scrollHeight > cuerpo.clientHeight) ultimo.scrollIntoView({ block: 'nearest' });
    if (idFoco || mantenerFoco) {
        let destino = idFoco && document.getElementById(idFoco);
        if (!destino || destino.readOnly || destino.disabled) destino = cuerpo.querySelector('.caja.activa');
        if (destino && activo !== document.body) destino.focus({ preventScroll: true });
    }
}

// ── CSV para corregir ──────────────────────────────────────
function exportarCSV() {
    const sep = i18n.lang === 'en' ? ',' : ';', T = s => i18n.t(s);
    const filas = [[T('Pieza'), E.pieza.id === 'M' ? T('Metacrilato') : E.pieza.id, T('Curso'), E.curso === 'bach' ? T('Bachillerato') : 'ESO'], []];
    filas.push(['i (°)', 'r (°)', 'i / r', i18n.t('sen i / sen r')]);
    cocientes().forEach(q => filas.push([q.i, n1(q.r), n2(q.ir), n3(q.ss)]));
    filas.push([]);
    if (CU.ok.refl) filas.push([T('Ángulo del reflejado') + ' (°)', String(CU.txt.refl)]);
    if (CU.rectaOk) filas.push([T('Pendiente'), n3(CU.val.k)]);
    if (CU.ok.n1) filas.push(['n (Snell)', String(CU.txt.n1)]);
    if (CU.ok.L) filas.push(['L (°)', String(CU.txt.L)]);
    if (CU.ok.n2) filas.push(['n = 1 / sen L', String(CU.txt.n2)]);
    if (CU.ok.nB) filas.push([T('Pieza B') + ': n', String(CU.txt.nB)]);
    const texto = '﻿' + filas.map(f => f.map(c => `"${String(c).replace(/"/g, '""')}"`).join(sep)).join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([texto], { type: 'text/csv;charset=utf-8' }));
    a.download = `snell-${E.pieza.id === 'M' ? 'metacrilato' : 'pieza-' + E.pieza.id}-${E.curso}.csv`;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function prepararCuaderno() {
    document.getElementById('guion-cab').addEventListener('click', () => { CU.guionAbierto = !CU.guionAbierto; renderGuion(); });
    prepararGrafica();
}
