'use strict';
const $ = (id) => document.getElementById(id);
const D = JSON.parse($('study-data').textContent);
const layers = D.layers && { verbal: D.links, ...D.layers };
let links = D.links,
  layer = 'verbal';
