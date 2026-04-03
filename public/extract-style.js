import fs from 'fs';
import path from 'path';

const htmlPath = path.join('.', 'index.html');
const cssDir = path.join('.', 'css');
const cssFile = path.join(cssDir, 'index-extracted.css');

// Leer el index.html
const htmlContent = fs.readFileSync(htmlPath, 'utf-8');

// Buscar contenido entre <style>...</style> (ignora mayúsculas/minúsculas)
const styleRegex = /<style[^>]*>([\s\S]*?)<\/style>/gi;
let matches = [];
let match;

while ((match = styleRegex.exec(htmlContent)) !== null) {
    matches.push(match[1].trim());
}

// Si se encontró contenido
if (matches.length > 0) {
    // Unir todo el contenido de <style> en un solo CSS
    const cssContent = matches.join('\n\n');

    // Crear carpeta css si no existe
    if (!fs.existsSync(cssDir)) fs.mkdirSync(cssDir, { recursive: true });

    // Guardar en css/index-extracted.css
    fs.writeFileSync(cssFile, cssContent, 'utf-8');
    console.log(`✅ CSS extraído a ${cssFile}`);
} else {
    console.log('⚠️ No se encontraron bloques <style> en index.html');
}

