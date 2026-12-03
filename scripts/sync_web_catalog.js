/**
 * sync_web_catalog.js
 * Extrae el catálogo oficial vivo desde js/data.js (tours, events, parks, guides, equips)
 * y actualiza backend/src/web_catalog.json como fuente única de verdad para MAX y Vercel.
 *
 * Uso: node scripts/sync_web_catalog.js
 */
import fs from 'fs';
import vm from 'vm';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const dataJsPath = path.join(rootDir, 'js', 'data.js');
const catalogPath = path.join(rootDir, 'backend', 'src', 'web_catalog.json');

const ctx = {
  window: {},
  console: { log: () => {}, warn: () => {}, error: () => {} }
};

vm.runInNewContext(fs.readFileSync(dataJsPath, 'utf8'), ctx);

const catalog = {
  tours: (ctx.window.tours || []).map(t => ({
    id: t.id,
    title: t.title,
    dept: t.dept,
    price: t.price,
    duration: t.duration,
    difficulty: t.difficulty,
    detail: t.detail || ''
  })),
  events: (ctx.window.events || []).map(e => ({
    id: e.id,
    title: e.title,
    dept: e.dept,
    date: e.date,
    month: e.month,
    cat: e.cat,
    price: e.price,
    detail: e.detail || ''
  })),
  parks: (ctx.window.parks || []).map(p => ({
    id: p.id,
    nombre_infraestructura: p.nombre_infraestructura,
    region: p.region,
    tipo: p.tipo,
    nivel_dificultad: p.nivel_dificultad,
    precio_estimado: p.precio_estimado,
    descripcion: p.descripcion || ''
  })),
  guides: (ctx.window.guides || []).map(g => ({
    id: g.id,
    name: g.name,
    region: g.region || '',
    specialty: g.specialty || '',
    languages: g.languages || [],
    exp: g.exp || '',
    cert: g.cert || '',
    desc: g.desc || ''
  })),
  equips: (ctx.window.equips || []).map(eq => ({
    name: eq.name,
    cat: eq.cat,
    price: eq.price,
    rentPrice: eq.rentPrice || null,
    destinos: eq.destinos || '',
    desc: eq.desc || ''
  }))
};

fs.writeFileSync(catalogPath, JSON.stringify(catalog, null, 2), 'utf8');
console.log('Synced web_catalog.json:', {
  tours: catalog.tours.length,
  events: catalog.events.length,
  parks: catalog.parks.length,
  guides: catalog.guides.length,
  equips: catalog.equips.length
});
