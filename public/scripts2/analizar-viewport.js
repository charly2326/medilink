const fs = require('fs');

// Leer index.html desde la carpeta public
const html = fs.readFileSync('../index.html', 'utf8');

console.log('\n=== DIAGNÓSTICO VIEWPORT ===\n');

// Buscar meta viewport
const viewportMatch = html.match(/<meta\s+name=["']viewport["'][^>]*>/i);
if (viewportMatch) {
    console.log('✓ Viewport encontrado:', viewportMatch[0]);
} else {
    console.log('❌ NO hay meta viewport!');
    console.log('✅ Agregar: <meta name="viewport" content="width=device-width, initial-scale=1.0">');
}

// Buscar en CSS
console.log('\n=== ANALIZANDO CSS ===\n');
const css = fs.readFileSync('../css/index-extracted.css', 'utf8');

const overflowHidden = (css.match(/overflow-x:\s*hidden/g) || []).length;
const width100vw = (css.match(/width:\s*100vw/g) || []).length;
const minWidthPx = css.match(/min-width:\s*\d+px/g);

console.log(`overflow-x: hidden → ${overflowHidden} veces`);
console.log(`width: 100vw → ${width100vw} veces`);
if (minWidthPx) {
    console.log(`⚠️ min-width fijos: ${minWidthPx.slice(0, 3).join(', ')}`);
}

console.log('\n=== SOLUCIÓN ===');
console.log('Agregar al <head> del index.html:');
console.log('<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">');
