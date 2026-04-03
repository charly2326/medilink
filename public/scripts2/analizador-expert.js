const fs = require('fs');
const postcss = require('postcss');

const cssPath = '../css/index-extracted.css';
const htmlPath = '../index.html';
let css = fs.readFileSync(cssPath, 'utf8');
let html = fs.readFileSync(htmlPath, 'utf8');

console.log("🔍 Analizando problemas de STICKY HEADER (scroll)...\n");

// Limpiar errores comunes CSS
css = css.replace(/\/\*.*?\*\/\s*;/g, '*/');
css = css.replace(/^\s*;\s*$/gm, '');
css = css.replace(/;\s*;/g, ';');

const issues = {
    headerSticky: [],
    headerTransforms: [],
    overflowHidden: [],
    htmlInline: [],
    cssRules: []
};

try {
    // ==================== ANÁLISIS CSS ====================
    const root = postcss.parse(css);
    let headerFound = false;
    let headerCount = 0;
    
    root.walkRules(rule => {
        const selector = rule.selector;
        
        // 1. Detectar TODAS las reglas que afectan header
        if (selector === 'header') {
            headerCount++;
            headerFound = true;
            let hasSticky = false;
            let hasTop = false;
            let hasTransform = false;
            let hasWillChange = false;
            let transformValue = '';
            let positionValue = '';
            
            rule.walkDecls(decl => {
                if (decl.prop === 'position') {
                    positionValue = decl.value;
                    if (decl.value === 'sticky') hasSticky = true;
                }
                if (decl.prop === 'top') {
                    if (decl.value === '0') hasTop = true;
                }
                if (decl.prop === 'transform') {
                    hasTransform = true;
                    transformValue = decl.value;
                }
                if (decl.prop === 'will-change') {
                    hasWillChange = true;
                }
            });
            
            // Solo reportar si la regla está activa (no comentada)
            if (rule.source && rule.source.start) {
                const ruleContent = rule.toString();
                if (!ruleContent.includes('/*') || !ruleContent.includes('*/')) {
                    if (!hasSticky && positionValue !== 'sticky') {
                        issues.headerSticky.push({
                            type: 'no_sticky',
                            line: rule.source.start.line,
                            problem: `❌ header (línea ${rule.source.start.line}) no tiene position: sticky`,
                            solution: 'Agregar position: sticky; top: 0;'
                        });
                    }
                    if (hasSticky && !hasTop) {
                        issues.headerSticky.push({
                            type: 'no_top',
                            line: rule.source.start.line,
                            problem: `⚠️ header (línea ${rule.source.start.line}) tiene sticky pero falta top: 0`,
                            solution: 'Agregar top: 0'
                        });
                    }
                    if (hasTransform && transformValue !== 'none') {
                        issues.headerTransforms.push({
                            type: 'transform',
                            line: rule.source.start.line,
                            value: transformValue,
                            problem: `❌ header (línea ${rule.source.start.line}) tiene transform: ${transformValue} - ROMPE sticky`,
                            solution: 'Eliminar transform o cambiarlo a transform: none'
                        });
                    }
                    if (hasWillChange) {
                        issues.headerTransforms.push({
                            type: 'will-change',
                            line: rule.source.start.line,
                            problem: `⚠️ header (línea ${rule.source.start.line}) tiene will-change - Puede romper sticky`,
                            solution: 'Eliminar will-change del header'
                        });
                    }
                }
            }
        }
        
        // 2. Detectar reglas que sobrescriben header con !important
        if (selector === 'header' || selector.includes('header')) {
            rule.walkDecls(decl => {
                if (decl.important && (decl.prop === 'position' || decl.prop === 'top')) {
                    issues.cssRules.push({
                        type: 'important_override',
                        selector: selector,
                        line: decl.source.start.line,
                        problem: `⚠️ ${selector} tiene ${decl.prop}: ${decl.value} !important - Puede sobrescribir sticky`
                    });
                }
            });
        }
        
        // 3. Detectar overflow: hidden en padres directos
        if (selector === 'body' || selector === 'html' || selector === '.container') {
            rule.walkDecls(decl => {
                if (decl.prop === 'overflow' && decl.value === 'hidden') {
                    issues.overflowHidden.push({
                        selector: selector,
                        line: decl.source.start.line,
                        problem: `❌ ${selector} tiene overflow: hidden - Corta el header sticky`,
                        solution: `Cambiar a overflow: visible o overflow-x: hidden`
                    });
                }
            });
        }
    });
    
    if (!headerFound) {
        issues.headerSticky.push({
            type: 'no_header',
            problem: '❌ No se encontró ninguna regla CSS para header',
            solution: 'Agregar regla header { position: sticky; top: 0; }'
        });
    }
    
    if (headerCount > 1) {
        issues.cssRules.push({
            type: 'multiple_rules',
            problem: `⚠️ Hay ${headerCount} reglas CSS para header - La última sobrescribe a las anteriores`,
            solution: 'Unificar en una sola regla header'
        });
    }
    
    // ==================== ANÁLISIS HTML ====================
    console.log("📄 Analizando index.html...\n");
    
    // Buscar header en HTML
    const headerInHtml = html.match(/<header[^>]*>/gi);
    if (headerInHtml) {
        headerInHtml.forEach(headerTag => {
            if (headerTag.includes('style=')) {
                issues.htmlInline.push({
                    element: 'header',
                    content: headerTag,
                    problem: '⚠️ Estilo inline en etiqueta header - Sobrescribe CSS',
                    solution: 'Mover estilos al archivo CSS'
                });
            }
            if (headerTag.includes('class=')) {
                const classes = headerTag.match(/class=["']([^"']*)["']/);
                if (classes && classes[1].includes('sticky')) {
                    // Esto es bueno
                }
            }
        });
    }
    
    // Buscar JavaScript que modifica header
    const jsBlocks = html.match(/<script[^>]*>([\s\S]*?)<\/script>/gi);
    if (jsBlocks) {
        jsBlocks.forEach(script => {
            const scriptContent = script.toLowerCase();
            if (scriptContent.includes('header') && 
                (scriptContent.includes('classlist') || 
                 scriptContent.includes('.style') || 
                 scriptContent.includes('scroll'))) {
                
                // Extraer líneas específicas
                const lines = script.split('\n');
                lines.forEach(line => {
                    if (line.includes('header') && 
                        (line.includes('classList') || line.includes('.style') || line.includes('scroll'))) {
                        issues.htmlInline.push({
                            type: 'js_modification',
                            problem: '⚠️ JavaScript modifica header al hacer scroll',
                            code: line.trim(),
                            solution: 'Comentar o eliminar estas líneas'
                        });
                    }
                });
            }
        });
    }
    
    // Buscar eventos scroll
    const scrollEvents = html.match(/addEventListener\(['"]scroll['"]/gi);
    if (scrollEvents) {
        issues.htmlInline.push({
            type: 'scroll_event',
            problem: `⚠️ Eventos scroll detectados (${scrollEvents.length}) - Pueden afectar sticky`,
            solution: 'Revisar si modifican position/transform del header'
        });
    }
    
    // Buscar clase is-scrolling
    const scrollingClass = html.match(/is-scrolling/gi);
    if (scrollingClass && scrollingClass.length > 0) {
        const uncommented = html.match(/[^\/]is-scrolling/gi);
        if (uncommented) {
            issues.htmlInline.push({
                type: 'scroll_class',
                problem: '❌ Clase "is-scrolling" ACTIVA - Puede ocultar el header',
                solution: 'Eliminar o comentar el código que agrega esta clase'
            });
        }
    }
    
    // ==================== MOSTRAR RESULTADOS ====================
    console.log("=".repeat(70));
    console.log("📊 DIAGNÓSTICO DEL HEADER STICKY");
    console.log("=".repeat(70) + "\n");
    
    // Problemas de sticky en CSS
    if (issues.headerSticky.length > 0) {
        console.log("🔴 PROBLEMAS DE STICKY EN CSS:");
        issues.headerSticky.forEach(issue => {
            console.log(`   ${issue.problem}`);
            if (issue.line) console.log(`      📍 Línea ${issue.line}`);
            console.log(`      🔧 ${issue.solution}\n`);
        });
    }
    
    // Múltiples reglas
    if (issues.cssRules.length > 0) {
        console.log("📝 PROBLEMAS DE ESTRUCTURA CSS:");
        issues.cssRules.forEach(issue => {
            console.log(`   ${issue.problem}`);
            if (issue.line) console.log(`      📍 Línea ${issue.line}`);
            if (issue.solution) console.log(`      🔧 ${issue.solution}\n`);
        });
    }
    
    // Problemas de transform/will-change
    if (issues.headerTransforms.length > 0) {
        console.log("🟠 TRANSFORM / WILL-CHANGE (Rompen sticky):");
        issues.headerTransforms.forEach(issue => {
            console.log(`   ${issue.problem}`);
            if (issue.line) console.log(`      📍 Línea ${issue.line}`);
            console.log(`      🔧 ${issue.solution}\n`);
        });
    }
    
    // Problemas de overflow hidden
    if (issues.overflowHidden.length > 0) {
        console.log("📦 OVERFLOW HIDDEN EN PADRES:");
        issues.overflowHidden.forEach(issue => {
            console.log(`   📍 Línea ${issue.line}: ${issue.selector}`);
            console.log(`      ${issue.problem}`);
            console.log(`      🔧 ${issue.solution}\n`);
        });
    }
    
    // Problemas en HTML/JS
    if (issues.htmlInline.length > 0) {
        console.log("🌐 PROBLEMAS EN HTML / JAVASCRIPT:");
        issues.htmlInline.forEach(issue => {
            console.log(`   ${issue.problem}`);
            if (issue.solution) console.log(`      🔧 ${issue.solution}`);
            if (issue.code) console.log(`      📝 ${issue.code.substring(0, 100)}`);
            console.log();
        });
    }
    
    // ==================== SOLUCIÓN FINAL ====================
    console.log("=".repeat(70));
    console.log("🔧 SOLUCIÓN COMPLETA PARA HEADER STICKY");
    console.log("=".repeat(70) + "\n");
    
    console.log("1. CSS DEFINITIVO PARA HEADER:");
    console.log("   header {");
    console.log("       position: sticky !important;");
    console.log("       top: 0 !important;");
    console.log("       transform: none !important;");
    console.log("       will-change: auto !important;");
    console.log("       z-index: 1000;");
    console.log("   }\n");
    
    if (issues.htmlInline.some(i => i.type === 'scroll_event' || i.type === 'js_modification')) {
        console.log("2. DESACTIVAR JAVASCRIPT QUE MODIFICA HEADER:");
        console.log("   • Busca en index.html: addEventListener('scroll'...)");
        console.log("   • Comenta o elimina esas líneas\n");
    }
    
    if (issues.htmlInline.some(i => i.type === 'scroll_class')) {
        console.log("3. ELIMINAR CLASE is-scrolling:");
        console.log("   sed -i 's/is-scrolling//g' ../index.html\n");
    }
    
    console.log("✅ Análisis completado");
    
} catch (error) {
    console.error("\n❌ Error:", error.message);
    console.error(`   Línea: ${error.line || 'desconocida'}`);
}
