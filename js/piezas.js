'use strict';
// ============================================================
//  Semicilindros de la práctica. Índices de refracción a 650 nm.
//  En el nivel guiado: A, metacrilato (n = 1,49) y, para el reto,
//  B, vidrio (n = 1,52). En el nivel libre, además del metacrilato,
//  20 piezas numeradas de índice desconocido: la clave está aquí
//  (y en la guía docente) para que el profesor corrija.
// ============================================================

const METACRILATO = { id: 'M', nombre: 'Metacrilato', n: 1.49, tinte: '#d9efef', canto: '#6fa9ad' };
const VIDRIO_B = { id: 'B', nombre: 'Pieza B', n: 1.52, tinte: '#cfe9dc', canto: '#5f9784' };

// Clave del nivel libre: pieza → n (650 nm)
const CLAVE_LIBRE = [
    1.41, 1.44, 1.46, 1.47, 1.50, 1.51, 1.53, 1.54, 1.55, 1.56,
    1.57, 1.58, 1.59, 1.61, 1.62, 1.64, 1.65, 1.67, 1.69, 1.72,
];
const TINTES = [['#d9efef', '#6fa9ad'], ['#dbe9f2', '#6f93ad'], ['#e2efe0', '#7a9e74'], ['#eeeadb', '#a3966a'], ['#e4e4ee', '#8585a8']];
const PIEZAS_LIBRE = CLAVE_LIBRE.map((n, k) => ({ id: String(k + 1), nombre: 'Pieza ' + (k + 1), n, tinte: TINTES[k % 5][0], canto: TINTES[k % 5][1] }));

// Nombre de la pieza en el idioma activo («Pieza 7» no está como clave: se traduce «Pieza {n}»)
function nombrePieza(p) { return /^\d+$/.test(p.id) ? i18n.t('Pieza {n}', { n: p.id }) : i18n.t(p.nombre); }
