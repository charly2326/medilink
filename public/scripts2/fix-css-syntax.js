const fs = require('fs');

const cssPath = '../css/index-extracted.css';
const backupPath = '../css/index-extracted.css.bak';

console.log("🔧 Iniciando corrección automática de sintaxis CSS...\n");

// Leer el archivo
let css = fs.readFileSync(cssPath, 'utf8');

// Crear backup
fs.writeFileSync(backupPath, css);
console.log(`✅ Backup creado: ${backupPath}\n`);

// CONTADOR DE CORRECCIONES
let fixes = {
    boxShadow: 0,
    semicolonAfterComment: 0,
    duplicateSemicolon: 0,
    loneSemicolon: 0,
    malformedProperty: 0,
    duplicateDeclarations: 0
};

// 1. CORREGIR BOX-SHADOW MAL FORMADO (valores sueltos)
const boxShadowPattern = /(will-change|transform):\s*[^;]+;\s*\n\s+([0-9]+px\s+[0-9]+px\s+[0-9]+px\s+rgb)/g;
const matches = css.match(boxShadowPattern);
if (matches) {
    fixes.boxShadow = matches.length;
    css = css.replace(boxShadowPattern, (match, prop, shadow) => {
        return `${prop}: ${prop === 'will-change' ? 'transform' : 'translateZ(0)'};\n    box-shadow: ${shadow}`;
    });
}

// 2. UNIFICAR BOX-SHADOWS MÚLTIPLES (cuando hay varias líneas sueltas)
css = css.replace(/(box-shadow:\s*[^;]+;)\s*\n\s+([0-9]+px\s+[0-9]+px\s+[0-9]+px\s+rgb)/g, (match, first, second) => {
    fixes.boxShadow++;
    return first.replace(';', ',\n            ' + second);
});

// 3. CORREGIR BOX-SHADOW CON INSET
css = css.replace(/(box-shadow:\s*[^;]+;)\s*\n\s+(inset\s+[0-9]+px\s+[0-9]+px\s+[0-9]+px\s+rgb)/g, (match, first, second) => {
    fixes.boxShadow++;
    return first.replace(';', ',\n            ' + second);
});

// 4. CORREGIR PUNTOS Y COMAS DESPUÉS DE COMENTARIOS
const beforeComment = css.length;
css = css.replace(/\/\*.*?\*\/\s*;/g, (match) => {
    fixes.semicolonAfterComment++;
    return match.replace(/;\s*$/, '');
});
if (css.length !== beforeComment) console.log(`   • Comentarios con ; extra: ${fixes.semicolonAfterComment}`);

// 5. ELIMINAR PUNTOS Y COMAS DUPLICADOS
const beforeDuplicate = css.length;
css = css.replace(/;\s*;/g, (match) => {
    fixes.duplicateSemicolon++;
    return ';';
});
if (css.length !== beforeDuplicate) console.log(`   • Puntos y comas duplicados: ${fixes.duplicateSemicolon}`);

// 6. ELIMINAR LÍNEAS CON SOLO PUNTO Y COMA
const beforeLone = css.length;
css = css.replace(/^\s*;\s*$/gm, (match) => {
    fixes.loneSemicolon++;
    return '';
});
if (css.length !== beforeLone) console.log(`   • Líneas con solo ;: ${fixes.loneSemicolon}`);

// 7. CORREGIR PROPIEDADES MAL FORMADAS (valor sin propiedad)
const malformedPattern = /^\s+([0-9]+px\s+[0-9]+px\s+[0-9]+px\s+rgb)/gm;
const malformedMatches = css.match(malformedPattern);
if (malformedMatches) {
    fixes.malformedProperty = malformedMatches.length;
    css = css.replace(malformedPattern, (match) => {
        return `    box-shadow: ${match.trim()}`;
    });
    console.log(`   • Valores sueltos corregidos: ${fixes.malformedProperty}`);
}

// 8. ELIMINAR DECLARACIONES DUPLICADAS (misma propiedad en mismo selector)
const lines = css.split('\n');
let cleanedLines = [];
let inRule = false;
let currentSelector = '';
let currentProps = new Set();

for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    
    // Detectar inicio de regla
    if (line.match(/^[.#][a-zA-Z0-9_-]+/)) {
        if (inRule) {
            currentProps.clear();
        }
        currentSelector = line;
        inRule = true;
        cleanedLines.push(line);
    }
    // Detectar propiedades
    else if (inRule && line.match(/^\s+[a-z-]+:/)) {
        const propMatch = line.match(/^\s+([a-z-]+):/);
        if (propMatch) {
            const prop = propMatch[1];
            if (!currentProps.has(prop)) {
                currentProps.add(prop);
                cleanedLines.push(line);
            } else {
                fixes.duplicateDeclarations++;
                // Saltar línea duplicada
            }
        } else {
            cleanedLines.push(line);
        }
    }
    // Detectar fin de regla
    else if (line === '}') {
        inRule = false;
        currentProps.clear();
        cleanedLines.push(line);
    }
    else {
        cleanedLines.push(line);
    }
}

if (fixes.duplicateDeclarations > 0) {
    console.log(`   • Declaraciones duplicadas eliminadas: ${fixes.duplicateDeclarations}`);
    css = cleanedLines.join('\n');
}

// 9. CORREGIR VALORES CON PUNTO Y COMA DENTRO
css = css.replace(/([a-z-]+):\s*([^;]+);\s*\/\*/g, '$1: $2; /*');

// 10. ASEGURAR QUE CADA REGLA TERMINE CON }
css = css.replace(/\}\s*\n\s*([^}\n])/g, '}\n\n$1');

// 11. CORREGIR PROPIEDADES DE TRANSFORM DUPLICADAS
css = css.replace(/transform:\s*([^;]+);\s*\n\s*transform:\s*([^;]+);/g, 'transform: $1, $2;');

// 12. ELIMINAR COMENTARIOS VACIOS
css = css.replace(/\/\*\s*\*\//g, '');

// GUARDAR ARCHIVO CORREGIDO
fs.writeFileSync(cssPath, css);

console.log("\n" + "=".repeat(60));
console.log("📊 RESUMEN DE CORRECCIONES:");
console.log("=".repeat(60));
console.log(`   🔧 Box-shadow corregidos: ${fixes.boxShadow}`);
console.log(`   🔧 ; después de comentarios: ${fixes.semicolonAfterComment}`);
console.log(`   🔧 ; duplicados: ${fixes.duplicateSemicolon}`);
console.log(`   🔧 Líneas con solo ;: ${fixes.loneSemicolon}`);
console.log(`   🔧 Valores sueltos: ${fixes.malformedProperty}`);
console.log(`   🔧 Declaraciones duplicadas: ${fixes.duplicateDeclarations}`);
console.log("=".repeat(60));

// VALIDACIÓN FINAL
console.log("\n🔍 Validando sintaxis corregida...");

try {
    const postcss = require('postcss');
    postcss.parse(css);
    console.log("✅ ¡SINTAXIS CORRECTA! El archivo CSS ahora es válido.\n");
    
    // Mostrar líneas problemáticas originales
    console.log("📝 Archivo original respaldado en: " + backupPath);
    console.log("📝 Archivo corregido guardado en: " + cssPath);
    
} catch (error) {
    console.log("⚠️ Aún hay errores en la línea: " + error.line);
    console.log("   Revisa manualmente el área alrededor de esa línea\n");
    
    // Mostrar el área problemática
    const lines = css.split('\n');
    const start = Math.max(0, error.line - 5);
    const end = Math.min(lines.length, error.line + 5);
    
    console.log("   Contexto:");
    for (let i = start; i < end; i++) {
        const prefix = i + 1 === error.line ? "→ " : "  ";
        console.log(`   ${prefix}Línea ${i + 1}: ${lines[i]}`);
    }
}

console.log("\n✅ Script completado. Ahora puedes ejecutar el analizador.");
