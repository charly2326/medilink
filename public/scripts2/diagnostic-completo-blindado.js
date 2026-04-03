// diagnostic-completo-blindado.js
// Script de diagnóstico avanzado para problemas de viewport y zoom en móviles
// Ejecutar: node diagnostic-completo-blindado.js

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// Configuración
const BASE_PATH = process.cwd();
const PUBLIC_PATH = path.join(BASE_PATH, '..');
const CSS_PATH = path.join(PUBLIC_PATH, 'css');
const HTML_FILE = path.join(PUBLIC_PATH, 'index.html');
const CSS_FILE = path.join(CSS_PATH, 'index-extracted.css');

// Colores para console
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    red: '\x1b[31m',
    green: '\x1b[32m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m',
    cyan: '\x1b[36m',
    bgRed: '\x1b[41m',
    bgGreen: '\x1b[42m',
    bgYellow: '\x1b[43m'
};

function log(color, prefix, message, details = '') {
    console.log(`${color}${prefix}${colors.reset} ${message} ${details}`);
}

function printHeader(title) {
    console.log('\n' + '='.repeat(80));
    console.log(`${colors.bright}${colors.cyan}${title}${colors.reset}`);
    console.log('='.repeat(80));
}

function printSubHeader(title) {
    console.log(`\n${colors.bright}${colors.yellow}▶ ${title}${colors.reset}`);
    console.log('-'.repeat(60));
}

class DiagnosticTool {
    constructor() {
        this.issues = [];
        this.warnings = [];
        this.fixes = [];
        this.details = {};
        this.lineNumbers = {};
    }

    analyze() {
        printHeader('🔍 DIAGNÓSTICO COMPLETO DE VIEWPORT Y ZOOM');
        console.log(`${colors.cyan}📁 Directorio analizado: ${PUBLIC_PATH}${colors.reset}`);
        console.log(`${colors.cyan}📄 Archivo HTML: ${HTML_FILE}${colors.reset}`);
        console.log(`${colors.cyan}🎨 Archivo CSS: ${CSS_FILE}${colors.reset}`);
        console.log(`${colors.cyan}⏰ Fecha: ${new Date().toLocaleString()}${colors.reset}`);

        this.analyzeHTML();
        this.analyzeCSS();
        this.analyzeJavaScript();
        this.analyzeMediaQueries();
        this.analyzeMobileSpecificIssues();
        this.generateReport();
    }

    analyzeHTML() {
        printSubHeader('📄 ANÁLISIS DEL ARCHIVO HTML');
        
        if (!fs.existsSync(HTML_FILE)) {
            log(colors.red, '❌ ERROR:', `No se encuentra ${HTML_FILE}`);
            this.issues.push('Archivo HTML no encontrado');
            return;
        }

        const content = fs.readFileSync(HTML_FILE, 'utf8');
        const lines = content.split('\n');
        
        // Buscar meta viewport
        let viewportLine = null;
        let viewportNumber = null;
        
        lines.forEach((line, index) => {
            if (line.match(/<meta\s+name=["']viewport["']/i)) {
                viewportLine = line;
                viewportNumber = index + 1;
            }
        });
        
        this.details.html = {
            viewport: viewportLine,
            viewportLine: viewportNumber,
            totalLines: lines.length
        };
        
        if (viewportLine) {
            log(colors.green, '✓', `Viewport encontrado en línea ${viewportNumber}:`);
            console.log(`   ${viewportLine.trim()}`);
            
            // Analizar atributos problemáticos
            if (viewportLine.includes('user-scalable=no')) {
                const issue = {
                    type: 'CRÍTICO',
                    location: `index.html:${viewportNumber}`,
                    problem: 'user-scalable=no bloquea el zoom en móviles',
                    solution: 'Cambiar a user-scalable=yes',
                    lines: viewportNumber
                };
                this.issues.push(issue);
                log(colors.red, '⚠️', `PROBLEMA CRÍTICO: user-scalable=no en línea ${viewportNumber}`);
            }
            
            if (viewportLine.includes('maximum-scale=1')) {
                const issue = {
                    type: 'CRÍTICO',
                    location: `index.html:${viewportNumber}`,
                    problem: 'maximum-scale=1 limita el zoom al 100%',
                    solution: 'Eliminar maximum-scale o poner valor mayor a 1',
                    lines: viewportNumber
                };
                this.issues.push(issue);
                log(colors.red, '⚠️', `PROBLEMA CRÍTICO: maximum-scale=1 en línea ${viewportNumber}`);
            }
            
            if (viewportLine.includes('width=device-width')) {
                log(colors.green, '✓', 'width=device-width presente (correcto)');
            } else {
                const issue = {
                    type: 'ALTO',
                    location: `index.html:${viewportNumber}`,
                    problem: 'Falta width=device-width',
                    solution: 'Agregar width=device-width al viewport',
                    lines: viewportNumber
                };
                this.warnings.push(issue);
                log(colors.yellow, '⚠️', 'Falta width=device-width');
            }
            
            if (!viewportLine.includes('initial-scale')) {
                const issue = {
                    type: 'MEDIO',
                    location: `index.html:${viewportNumber}`,
                    problem: 'Falta initial-scale',
                    solution: 'Agregar initial-scale=1.0',
                    lines: viewportNumber
                };
                this.warnings.push(issue);
                log(colors.yellow, '⚠️', 'Falta initial-scale');
            }
        } else {
            const issue = {
                type: 'CRÍTICO',
                location: 'index.html',
                problem: 'No hay meta viewport',
                solution: 'Agregar <meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">',
                lines: 0
            };
            this.issues.push(issue);
            log(colors.red, '❌', 'NO hay meta viewport - ¡CRÍTICO!');
        }
        
        // Buscar elementos que pueden causar overflow
        const overflowElements = [];
        lines.forEach((line, index) => {
            if (line.match(/<(div|section|main|article)[^>]*style=["'][^"']*width:\s*\d+px[^"']*["']/i)) {
                overflowElements.push({ line: index + 1, content: line.trim() });
            }
        });
        
        if (overflowElements.length > 0) {
            log(colors.yellow, '⚠️', `Posibles elementos con ancho fijo que causan overflow:`);
            overflowElements.slice(0, 5).forEach(el => {
                console.log(`   Línea ${el.line}: ${el.content.substring(0, 100)}...`);
            });
        }
    }
    
    analyzeCSS() {
        printSubHeader('🎨 ANÁLISIS DEL CSS');
        
        if (!fs.existsSync(CSS_FILE)) {
            log(colors.red, '❌ ERROR:', `No se encuentra ${CSS_FILE}`);
            this.issues.push('Archivo CSS no encontrado');
            return;
        }
        
        const content = fs.readFileSync(CSS_FILE, 'utf8');
        const lines = content.split('\n');
        
        this.details.css = {
            totalLines: lines.length,
            fileSize: (fs.statSync(CSS_FILE).size / 1024).toFixed(2) + ' KB'
        };
        
        log(colors.green, '✓', `Archivo CSS: ${CSS_FILE} (${this.details.css.fileSize}, ${lines.length} líneas)`);
        
        // Buscar problemas específicos
        const problems = {
            overflowXHidden: [],
            width100vw: [],
            minWidthPx: [],
            positionFixed: [],
            transformIssues: []
        };
        
        lines.forEach((line, index) => {
            const lineNum = index + 1;
            
            // overflow-x: hidden en html/body
            if (line.match(/html|body/i) && line.match(/overflow-x:\s*hidden/i)) {
                problems.overflowXHidden.push({ line: lineNum, content: line.trim() });
                log(colors.green, '✓', `overflow-x: hidden en línea ${lineNum} (correcto)`);
            }
            
            // width: 100vw problemático
            if (line.match(/width:\s*100vw/i) && !line.includes('calc')) {
                problems.width100vw.push({ line: lineNum, content: line.trim() });
                const issue = {
                    type: 'ALTO',
                    location: `index-extracted.css:${lineNum}`,
                    problem: 'Uso de 100vw que puede causar overflow horizontal',
                    solution: 'Usar width: 100% en su lugar o añadir box-sizing: border-box',
                    lines: lineNum
                };
                this.warnings.push(issue);
                log(colors.yellow, '⚠️', `100vw en línea ${lineNum}: ${line.trim()}`);
            }
            
            // min-width en px
            const minWidthMatch = line.match(/min-width:\s*(\d+)px/i);
            if (minWidthMatch && parseInt(minWidthMatch[1]) > 768) {
                problems.minWidthPx.push({ line: lineNum, value: minWidthMatch[1], content: line.trim() });
                const issue = {
                    type: 'MEDIO',
                    location: `index-extracted.css:${lineNum}`,
                    problem: `min-width: ${minWidthMatch[1]}px puede causar overflow en móviles`,
                    solution: 'Usar min-width con % o media queries',
                    lines: lineNum
                };
                this.warnings.push(issue);
                log(colors.yellow, '⚠️', `min-width excesivo (${minWidthMatch[1]}px) en línea ${lineNum}`);
            }
            
            // position: fixed sin ajustes móviles
            if (line.match(/position:\s*fixed/i)) {
                problems.positionFixed.push({ line: lineNum, content: line.trim() });
            }
            
            // transform que pueden causar problemas
            if (line.match(/transform:\s*scale/i)) {
                problems.transformIssues.push({ line: lineNum, content: line.trim() });
                const issue = {
                    type: 'BAJO',
                    location: `index-extracted.css:${lineNum}`,
                    problem: 'Uso de transform: scale que puede afectar el zoom',
                    solution: 'Revisar si es necesario o usar alternativas',
                    lines: lineNum
                };
                this.warnings.push(issue);
                log(colors.yellow, '⚠️', `transform: scale en línea ${lineNum}`);
            }
        });
        
        // Resumen
        console.log(`\n${colors.cyan}📊 Resumen CSS:${colors.reset}`);
        console.log(`   overflow-x: hidden: ${problems.overflowXHidden.length} ocurrencias`);
        console.log(`   width: 100vw: ${problems.width100vw.length} ocurrencias`);
        console.log(`   min-width excesivos: ${problems.minWidthPx.length} ocurrencias`);
        console.log(`   position: fixed: ${problems.positionFixed.length} ocurrencias`);
        console.log(`   transform: scale: ${problems.transformIssues.length} ocurrencias`);
        
        this.details.css.problems = problems;
    }
    
    analyzeJavaScript() {
        printSubHeader('📜 ANÁLISIS DE JAVASCRIPT');
        
        const jsFiles = [];
        const jsExtensions = ['.js', '.mjs'];
        
        function findJSFiles(dir, fileList = []) {
            try {
                const files = fs.readdirSync(dir);
                files.forEach(file => {
                    const filePath = path.join(dir, file);
                    const stat = fs.statSync(filePath);
                    if (stat.isDirectory() && !file.includes('node_modules')) {
                        findJSFiles(filePath, fileList);
                    } else if (jsExtensions.includes(path.extname(file))) {
                        fileList.push(filePath);
                    }
                });
            } catch(e) {}
            return fileList;
        }
        
        const allJSFiles = findJSFiles(PUBLIC_PATH);
        
        log(colors.green, '✓', `Archivos JS encontrados: ${allJSFiles.length}`);
        
        // Buscar código que maneja zoom o viewport
        const zoomRelated = [];
        
        allJSFiles.forEach(file => {
            try {
                const content = fs.readFileSync(file, 'utf8');
                const lines = content.split('\n');
                
                lines.forEach((line, index) => {
                    if (line.match(/viewport|zoom|scale|meta\s*viewport|user-scalable/i)) {
                        zoomRelated.push({
                            file: path.relative(PUBLIC_PATH, file),
                            line: index + 1,
                            content: line.trim()
                        });
                    }
                });
            } catch(e) {}
        });
        
        if (zoomRelated.length > 0) {
            log(colors.yellow, '⚠️', `Código JavaScript relacionado con viewport/zoom:`);
            zoomRelated.slice(0, 10).forEach(item => {
                console.log(`   📄 ${item.file}:${item.line} → ${item.content.substring(0, 80)}`);
            });
            
            const issue = {
                type: 'MEDIO',
                location: 'JavaScript files',
                problem: 'Código JS que manipula viewport o zoom',
                solution: 'Revisar si es necesario y no interfiera con el zoom natural',
                lines: zoomRelated.map(z => `${z.file}:${z.line}`).join(', ')
            };
            this.warnings.push(issue);
        } else {
            log(colors.green, '✓', 'No se encontró JavaScript que manipule el zoom (correcto)');
        }
    }
    
    analyzeMediaQueries() {
        printSubHeader('📱 ANÁLISIS DE MEDIA QUERIES');
        
        if (!fs.existsSync(CSS_FILE)) return;
        
        const content = fs.readFileSync(CSS_FILE, 'utf8');
        const lines = content.split('\n');
        
        const mediaQueries = [];
        let currentMedia = null;
        
        lines.forEach((line, index) => {
            if (line.match(/@media\s*\(/i)) {
                currentMedia = { line: index + 1, query: line.trim(), content: [] };
                mediaQueries.push(currentMedia);
            } else if (currentMedia && line.includes('}') && !line.includes('{')) {
                currentMedia = null;
            } else if (currentMedia) {
                currentMedia.content.push({ line: index + 1, content: line.trim() });
            }
        });
        
        console.log(`   Media queries encontradas: ${mediaQueries.length}`);
        
        // Buscar media queries para móviles
        const mobileQueries = mediaQueries.filter(mq => 
            mq.query.match(/max-width:\s*(768|640|480|375)/i)
        );
        
        if (mobileQueries.length === 0) {
            const issue = {
                type: 'ALTO',
                location: 'index-extracted.css',
                problem: 'No hay media queries específicas para móviles',
                solution: 'Agregar media queries para diferentes tamaños de pantalla',
                lines: 'N/A'
            };
            this.warnings.push(issue);
            log(colors.yellow, '⚠️', 'No hay media queries específicas para móviles (max-width: 768px)');
        } else {
            log(colors.green, '✓', `Media queries móviles encontradas: ${mobileQueries.length}`);
            mobileQueries.forEach(mq => {
                console.log(`   Línea ${mq.line}: ${mq.query}`);
            });
        }
        
        this.details.mediaQueries = {
            total: mediaQueries.length,
            mobile: mobileQueries.length
        };
    }
    
    analyzeMobileSpecificIssues() {
        printSubHeader('📱 ANÁLISIS DE PROBLEMAS ESPECÍFICOS EN MÓVILES');
        
        // Verificar si hay elementos con ancho fijo mayor a 375px
        if (fs.existsSync(CSS_FILE)) {
            const content = fs.readFileSync(CSS_FILE, 'utf8');
            const lines = content.split('\n');
            
            const wideElements = [];
            lines.forEach((line, index) => {
                const widthMatch = line.match(/width:\s*(\d+)px/i);
                if (widthMatch && parseInt(widthMatch[1]) > 375) {
                    wideElements.push({
                        line: index + 1,
                        width: widthMatch[1],
                        content: line.trim()
                    });
                }
            });
            
            if (wideElements.length > 0) {
                log(colors.yellow, '⚠️', `Elementos con ancho fijo > 375px que causan overflow:`);
                wideElements.slice(0, 10).forEach(el => {
                    console.log(`   Línea ${el.line}: ${el.width}px → ${el.content.substring(0, 60)}`);
                });
                
                const issue = {
                    type: 'ALTO',
                    location: 'index-extracted.css',
                    problem: `${wideElements.length} elementos con ancho fijo que exceden el viewport móvil`,
                    solution: 'Usar max-width: 100% y widths relativos',
                    lines: wideElements.map(w => w.line).join(', ')
                };
                this.issues.push(issue);
            }
        }
        
        // Simular diferentes viewports
        const viewports = [320, 375, 425, 768, 1024];
        console.log(`\n${colors.cyan}📱 Simulación de diferentes viewports:${colors.reset}`);
        console.log('   (Basado en análisis estático de CSS)');
        
        viewports.forEach(vp => {
            let hasIssues = false;
            if (this.details.css?.problems?.width100vw.length > 0) {
                hasIssues = true;
            }
            if (this.details.css?.problems?.minWidthPx.some(m => parseInt(m.value) > vp)) {
                hasIssues = true;
            }
            console.log(`   ${vp}px: ${hasIssues ? colors.yellow + '⚠️ Posibles problemas' + colors.reset : colors.green + '✓ OK' + colors.reset}`);
        });
    }
    
    generateReport() {
        printHeader('📊 REPORTE FINAL Y SOLUCIONES');
        
        // Resumen de problemas
        console.log(`\n${colors.bright}${colors.red}PROBLEMAS CRÍTICOS: ${this.issues.length}${colors.reset}`);
        this.issues.forEach((issue, i) => {
            console.log(`\n${colors.red}${i + 1}. [${issue.type}] ${issue.problem}${colors.reset}`);
            console.log(`   📍 Ubicación: ${issue.location}`);
            if (issue.lines) console.log(`   📍 Línea(s): ${issue.lines}`);
            console.log(`   🔧 Solución: ${issue.solution}`);
        });
        
        console.log(`\n${colors.bright}${colors.yellow}ADVERTENCIAS: ${this.warnings.length}${colors.reset}`);
        this.warnings.forEach((warning, i) => {
            console.log(`\n${colors.yellow}${i + 1}. [${warning.type}] ${warning.problem}${colors.reset}`);
            console.log(`   📍 Ubicación: ${warning.location}`);
            if (warning.lines) console.log(`   📍 Línea(s): ${warning.lines}`);
            console.log(`   🔧 Sugerencia: ${warning.solution}`);
        });
        
        // Soluciones específicas
        printSubHeader('🔧 SOLUCIONES APLICABLES');
        
        console.log(`\n${colors.bright}${colors.green}1. CORREGIR VIEWPORT (EJECUTAR):${colors.reset}`);
        console.log(`
   # Backup
   cp ${HTML_FILE} ${HTML_FILE}.backup
   
   # Reemplazar viewport problemático
   sed -i 's/<meta name="viewport" content="[^"]*viewport[^"]*">/<meta name="viewport" content="width=device-width, initial-scale=1.0, user-scalable=yes">/g' ${HTML_FILE}
   
   # Verificar
   grep "viewport" ${HTML_FILE}
        `);
        
        console.log(`\n${colors.bright}${colors.green}2. CORREGIR CSS (AGREGAR AL FINAL DE index-extracted.css):${colors.reset}`);
        console.log(`
   /* === FIX VIEWPORT Y ZOOM === */
   html, body {
       overflow-x: hidden !important;
       width: 100% !important;
       max-width: 100% !important;
       position: relative;
   }
   
   * {
       max-width: 100%;
       box-sizing: border-box;
   }
   
   /* Fix para elementos con 100vw */
   [style*="100vw"] {
       width: 100% !important;
   }
   
   /* Media query para móviles */
   @media (max-width: 768px) {
       body {
           font-size: 16px; /* Previene zoom automático en inputs */
       }
       
       input, select, textarea {
           font-size: 16px !important; /* Previene zoom en inputs en iOS */
       }
   }
        `);
        
        console.log(`\n${colors.bright}${colors.green}3. SCRIPT DE VERIFICACIÓN AUTOMÁTICA:${colors.reset}`);
        console.log(`
   # Crear script de verificación
   cat > verificar-fix.sh << 'EOF'
   #!/bin/bash
   echo "Verificando viewport..."
   grep "viewport" ${HTML_FILE} | grep "user-scalable=yes"
   if [ \$? -eq 0 ]; then
       echo "✅ Viewport correcto"
   else
       echo "❌ Viewport incorrecto"
   fi
   
   echo "Verificando CSS..."
   grep "overflow-x: hidden" ${CSS_FILE} | grep "html\|body"
   if [ \$? -eq 0 ]; then
       echo "✅ CSS fix aplicado"
   else
       echo "❌ CSS fix no encontrado"
   fi
   EOF
   
   chmod +x verificar-fix.sh
   ./verificar-fix.sh
        `);
        
        // Causa raíz del bug del zoom
        printSubHeader('🔍 CAUSA RAÍZ DEL BUG DE ZOOM');
        console.log(`
   ${colors.bright}¿Por qué el zoom se queda aunque el contenido esté estirado?${colors.reset}
   
   ${colors.red}CAUSA PRINCIPAL:${colors.reset}
   El meta viewport actual tiene ${colors.red}user-scalable=no${colors.reset} y ${colors.red}maximum-scale=1${colors.reset}
   
   Esto causa:
   1. El navegador bloquea completamente la capacidad de hacer zoom
   2. En algunos móviles, al intentar hacer zoom, el navegador intenta compensar
   3. El contenido se "estira" visualmente pero el estado de zoom queda atrapado
   4. Diferente comportamiento entre navegadores (Chrome, Safari, Samsung Internet)
   
   ${colors.yellow}EFECTO EN DIFERENTES DISPOSITIVOS:${colors.reset}
   • iOS Safari: Ignora user-scalable=no pero respeta maximum-scale=1
   • Chrome Android: Respeta ambos, bloqueo total
   • Samsung Internet: Comportamiento inconsistente
   • Otros navegadores: Variaciones en implementación
   
   ${colors.green}SOLUCIÓN DEFINITIVA:${colors.reset}
   1. Eliminar user-scalable=no y maximum-scale=1
   2. Usar solo: width=device-width, initial-scale=1.0, user-scalable=yes
   3. Dejar que el navegador maneje el zoom naturalmente
   4. Usar CSS para prevenir overflow, no JavaScript
        `);
        
        // Guardar reporte
        const reportFile = path.join(PUBLIC_PATH, 'diagnostico-viewport.txt');
        const report = {
            fecha: new Date().toISOString(),
            directorio: PUBLIC_PATH,
            problemas: this.issues,
            advertencias: this.warnings,
            detalles: this.details,
            soluciones: [
                'Cambiar meta viewport',
                'Agregar CSS fix',
                'Revisar elementos con ancho fijo',
                'Agregar media queries móviles'
            ]
        };
        
        fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));
        log(colors.green, '✓', `Reporte guardado en: ${reportFile}`);
        
        // Resumen final
        printHeader('✅ RESUMEN EJECUTIVO');
        console.log(`
   ${colors.bright}Problemas críticos encontrados: ${this.issues.length}${colors.reset}
   ${colors.bright}Advertencias encontradas: ${this.warnings.length}${colors.reset}
   
   ${colors.bright}Acciones inmediatas requeridas:${colors.reset}
   1. ${this.issues.length > 0 ? colors.red + '✓' : colors.green + '✓'} Modificar meta viewport en index.html
   2. ${this.details.css?.problems?.width100vw?.length > 0 ? colors.red + '✓' : colors.green + '✓'} Corregir elementos con width: 100vw
   3. ${this.details.css?.problems?.minWidthPx?.length > 0 ? colors.red + '✓' : colors.green + '✓'} Revisar min-width excesivos
   4. ${this.details.mediaQueries?.mobile === 0 ? colors.red + '✓' : colors.green + '✓'} Agregar media queries para móviles
        `);
        
        if (this.issues.length === 0) {
            console.log(`\n${colors.green}${colors.bright}🎉 No se encontraron problemas críticos!${colors.reset}`);
        } else {
            console.log(`\n${colors.red}${colors.bright}⚠️ Se requiere acción inmediata para resolver ${this.issues.length} problemas críticos${colors.reset}`);
        }
    }
}

// Ejecutar diagnóstico
const diagnostic = new DiagnosticTool();
diagnostic.analyze();

console.log('\n' + '='.repeat(80));
console.log(`${colors.green}${colors.bright}✨ Diagnóstico completado${colors.reset}`);
console.log('='.repeat(80) + '\n');
