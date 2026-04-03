#!/usr/bin/env node

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

// Obtener directorio actual en ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ========= CONFIGURACIÓN =========
const root = path.resolve(process.cwd(), "..");
const htmlPath = path.join(root, "index.html");
const cssPath = path.join(root, "css/index-extracted.css");

// Contador global de líneas a corregir - INICIALIZADO CORRECTAMENTE
const issues = {
    critical: [],
    warnings: [],
    suggestions: [],
    linesToFix: new Set()
};

// ========= FUNCIONES BLINDADAS =========

/**
 * Lee un archivo de forma segura
 */
function safeReadFile(filePath, fileType) {
    try {
        if (!fs.existsSync(filePath)) {
            throw new Error(`Archivo no encontrado: ${filePath}`);
        }
        return fs.readFileSync(filePath, "utf-8");
    } catch (error) {
        console.error(`❌ Error al leer ${fileType}: ${error.message}`);
        process.exit(1);
    }
}

/**
 * Extrae clases modal del HTML con información de línea
 */
function extractModalClassesWithLines(html) {
    const lines = html.split("\n");
    const modals = [];
    
    lines.forEach((line, index) => {
        const regex = /class="([^"]*modal[^"]*)"/g;
        let match;
        
        while ((match = regex.exec(line)) !== null) {
            modals.push({
                classes: match[1],
                line: index + 1,
                content: line.trim()
            });
        }
    });
    
    return modals;
}

/**
 * Extrae bloques CSS con información de línea
 */
function extractCSSBlocksWithLines(css, selector) {
    const lines = css.split("\n");
    const blocks = [];
    let inBlock = false;
    let currentBlock = { startLine: 0, content: "", selector: "" };
    let braceCount = 0;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const lineNum = i + 1;
        
        if (!inBlock && line.includes(selector) && line.includes("{")) {
            inBlock = true;
            currentBlock = {
                startLine: lineNum,
                content: "",
                selector: line.trim()
            };
            braceCount = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
            currentBlock.content = line + "\n";
        } 
        else if (inBlock) {
            currentBlock.content += line + "\n";
            braceCount += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
            
            if (braceCount === 0) {
                blocks.push({
                    ...currentBlock,
                    endLine: lineNum,
                    fullContent: currentBlock.content
                });
                inBlock = false;
            }
        }
    }
    
    return blocks;
}

/**
 * Extrae propiedades CSS con información de línea
 */
function extractPropertiesWithLines(css, property) {
    const lines = css.split("\n");
    const properties = [];
    
    lines.forEach((line, index) => {
        const regex = new RegExp(`${property}\\s*:\\s*([^;]+)`);
        const match = line.match(regex);
        
        if (match) {
            properties.push({
                value: match[1].trim(),
                line: index + 1,
                content: line.trim()
            });
        }
    });
    
    return properties;
}

/**
 * Encuentra definiciones duplicadas de una clase
 */
function findDuplicateDefinitions(css, className) {
    const lines = css.split("\n");
    const definitions = [];
    let inBlock = false;
    let currentDefinition = null;
    let braceCount = 0;
    
    lines.forEach((line, index) => {
        if (!inBlock && line.includes(className) && line.includes("{")) {
            inBlock = true;
            currentDefinition = {
                startLine: index + 1,
                selector: line.trim(),
                lines: []
            };
            braceCount = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
            currentDefinition.lines.push(line);
        } 
        else if (inBlock) {
            currentDefinition.lines.push(line);
            braceCount += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
            
            if (braceCount === 0) {
                definitions.push(currentDefinition);
                inBlock = false;
            }
        }
    });
    
    return definitions;
}

/**
 * Registra un issue con su línea
 */
function addIssue(category, message, line = null) {
    if (!issues[category]) {
        console.error(`❌ Error: Categoría "${category}" no existe`);
        return;
    }
    
    const issue = { message, line };
    issues[category].push(issue);
    
    if (line) {
        issues.linesToFix.add(line);
    }
}

// ========= ANÁLISIS PRINCIPAL =========

console.log("\n🔍 ANALIZANDO MODALES - VERSIÓN BLINDADA\n");
console.log("=".repeat(60));

// 1. Validar existencia de archivos
console.log("\n📁 VERIFICANDO ARCHIVOS...");
const html = safeReadFile(htmlPath, "HTML");
const css = safeReadFile(cssPath, "CSS");
console.log("✅ Archivos cargados correctamente");

// 2. Analizar modales en HTML
console.log("\n📦 ANALIZANDO MODALES EN HTML...");
const modalClasses = extractModalClassesWithLines(html);

if (modalClasses.length === 0) {
    addIssue("critical", "No se encontraron modales en el HTML", null);
    console.log("⚠️ No se encontraron clases con 'modal' en el HTML");
} else {
    console.log(`📊 Encontrados ${modalClasses.length} elementos modales:\n`);
    modalClasses.forEach(modal => {
        console.log(`   Línea ${modal.line}: ${modal.classes}`);
    });
}

// 3. Analizar definiciones CSS
console.log("\n🎨 ANALIZANDO DEFINICIONES CSS...");

const modalDefinitions = findDuplicateDefinitions(css, ".modal");
const activeDefinitions = findDuplicateDefinitions(css, ".modal.active");

console.log(`   .modal: ${modalDefinitions.length} definición(es)`);
console.log(`   .modal.active: ${activeDefinitions.length} definición(es)`);

// 4. Analizar duplicados críticos
if (modalDefinitions.length > 1) {
    addIssue("critical", `Múltiples definiciones de .modal (${modalDefinitions.length}) - se pisan entre sí`);
    // Solo mostrar primeras 10 para no saturar
    modalDefinitions.slice(0, 10).forEach((def, i) => {
        addIssue("critical", `  Definición #${i + 1}: línea ${def.startLine}`, def.startLine);
    });
    if (modalDefinitions.length > 10) {
        addIssue("critical", `  ... y ${modalDefinitions.length - 10} definiciones más`);
    }
}

if (activeDefinitions.length > 1) {
    addIssue("critical", `Múltiples definiciones de .modal.active (${activeDefinitions.length}) - conflicto de estados`);
    activeDefinitions.forEach((def, i) => {
        addIssue("critical", `  Definición #${i + 1}: línea ${def.startLine}`, def.startLine);
    });
}

// 5. Analizar propiedades críticas
console.log("\n🎬 ANALIZANDO PROPIEDADES CRÍTICAS...");

// Display - EL MÁS CRÍTICO
const displays = extractPropertiesWithLines(css, "display");
const displayNoneLines = displays.filter(d => d.value === "none");
console.log(`   Display: ${displays.length} definición(es) - ${displayNoneLines.length} con "none"`);

if (displayNoneLines.length > 0) {
    addIssue("critical", `display:none detectado en ${displayNoneLines.length} lugares - ROMPE las animaciones`);
    // Mostrar primeras 10 líneas con display:none
    displayNoneLines.slice(0, 10).forEach(d => {
        addIssue("critical", `  Línea ${d.line}: ${d.content.substring(0, 80)}`, d.line);
    });
    if (displayNoneLines.length > 10) {
        addIssue("critical", `  ... y ${displayNoneLines.length - 10} más`);
    }
}

// Transitions
const transitions = extractPropertiesWithLines(css, "transition");
console.log(`   Transitions: ${transitions.length} definición(es)`);
if (transitions.length > 1) {
    addIssue("warning", `Múltiples transitions (${transitions.length}) - animaciones inconsistentes`);
    // Mostrar solo valores únicos para no saturar
    const uniqueTransitions = [...new Set(transitions.map(t => t.value))];
    if (uniqueTransitions.length > 3) {
        addIssue("warning", `  ${uniqueTransitions.length} valores diferentes de transition`);
        uniqueTransitions.slice(0, 5).forEach(t => {
            addIssue("warning", `    • ${t}`);
        });
    }
}

// Transforms
const transforms = extractPropertiesWithLines(css, "transform");
console.log(`   Transforms: ${transforms.length} definición(es)`);
if (transforms.length > 3) {
    addIssue("warning", `Múltiples transforms (${transforms.length}) - animación inconsistente`);
    const uniqueTransforms = [...new Set(transforms.map(t => t.value))];
    if (uniqueTransforms.length > 3) {
        addIssue("warning", `  ${uniqueTransforms.length} valores diferentes de transform`);
    }
}

// Opacity
const opacities = extractPropertiesWithLines(css, "opacity");
console.log(`   Opacity: ${opacities.length} definición(es)`);

// Visibility
const visibilities = extractPropertiesWithLines(css, "visibility");
const visibilityHidden = visibilities.filter(v => v.value === "hidden");
console.log(`   Visibility: ${visibilities.length} definición(es) - ${visibilityHidden.length} con "hidden"`);
if (visibilityHidden.length > 0) {
    addIssue("warning", `visibility:hidden detectado en ${visibilityHidden.length} lugares - puede afectar animaciones`);
}

// 6. Analizar animaciones específicas
console.log("\n✨ ANALIZANDO ANIMACIONES...");

const animations = extractPropertiesWithLines(css, "animation");
console.log(`   Animations: ${animations.length} definición(es)`);
if (animations.length === 0 && modalClasses.length > 0) {
    addIssue("suggestion", "No hay animaciones definidas - considera usar transition en su lugar");
}

const keyframes = (css.match(/@keyframes\s+\w+\s*\{/g) || []).length;
console.log(`   Keyframes: ${keyframes} definición(es)`);

// 7. Verificar estructura de transiciones para modales
console.log("\n🔧 VERIFICANDO ESTRUCTURA DE TRANSICIÓN...");

const modalTransitionBlocks = extractCSSBlocksWithLines(css, ".modal");
const hasTransition = modalTransitionBlocks.some(block => 
    block.fullContent && block.fullContent.includes("transition")
);

if (!hasTransition && modalClasses.length > 0) {
    addIssue("critical", "No hay transiciones definidas para .modal - las animaciones no funcionarán");
}

// 8. Verificar z-index
const zIndexes = extractPropertiesWithLines(css, "z-index");
console.log(`   Z-index: ${zIndexes.length} definición(es)`);

// ========= REPORTE FINAL =========

console.log("\n" + "=".repeat(60));
console.log("📊 REPORTE FINAL DE CORRECCIÓN");
console.log("=".repeat(60));

console.log("\n🔴 ISSUES CRÍTICOS (deben corregirse):");
if (issues.critical.length === 0) {
    console.log("   ✅ Ninguno");
} else {
    console.log(`   Total: ${issues.critical.length} issue(s) crítico(s)`);
    issues.critical.forEach(issue => {
        const lineInfo = issue.line ? ` (línea ${issue.line})` : "";
        console.log(`   ❌ ${issue.message}${lineInfo}`);
    });
}

console.log("\n🟡 ADVERTENCIAS (revisar):");
if (issues.warnings.length === 0) {
    console.log("   ✅ Ninguna");
} else {
    console.log(`   Total: ${issues.warnings.length} advertencia(s)`);
    issues.warnings.slice(0, 10).forEach(issue => {
        const lineInfo = issue.line ? ` (línea ${issue.line})` : "";
        console.log(`   ⚠️ ${issue.message}${lineInfo}`);
    });
    if (issues.warnings.length > 10) {
        console.log(`   ... y ${issues.warnings.length - 10} advertencias más`);
    }
}

console.log("\n💡 SUGERENCIAS:");
if (issues.suggestions.length === 0) {
    console.log("   ✅ Todo bien");
} else {
    issues.suggestions.forEach(issue => {
        console.log(`   💡 ${issue.message}`);
    });
}

// RESUMEN DE LÍNEAS A CORREGIR
console.log("\n" + "=".repeat(60));
console.log("📝 LÍNEAS A CORREGIR");

const uniqueLines = [...issues.linesToFix].sort((a, b) => a - b);

if (uniqueLines.length === 0) {
    console.log("✅ No hay líneas específicas que corregir");
} else {
    console.log(`📊 Total: ${uniqueLines.length} línea(s) a revisar\n`);
    
    // Agrupar líneas por rangos
    const ranges = [];
    let start = uniqueLines[0];
    let end = uniqueLines[0];
    
    for (let i = 1; i <= uniqueLines.length; i++) {
        if (i === uniqueLines.length || uniqueLines[i] > uniqueLines[i-1] + 1) {
            if (start === end) {
                ranges.push(`Línea ${start}`);
            } else {
                ranges.push(`Líneas ${start} - ${end}`);
            }
            if (i < uniqueLines.length) {
                start = uniqueLines[i];
                end = uniqueLines[i];
            }
        } else {
            end = uniqueLines[i];
        }
    }
    
    console.log("Rangos a corregir:");
    ranges.slice(0, 20).forEach(range => {
        console.log(`   • ${range}`);
    });
    if (ranges.length > 20) {
        console.log(`   ... y ${ranges.length - 20} rangos más`);
    }
}

console.log("\n" + "=".repeat(60));
console.log("📈 ESTADÍSTICAS FINALES:");
console.log(`   • Modales en HTML: ${modalClasses.length}`);
console.log(`   • Definiciones .modal: ${modalDefinitions.length}`);
console.log(`   • display:none detectados: ${displayNoneLines.length}`);
console.log(`   • Propiedades transition: ${transitions.length}`);
console.log(`   • Propiedades transform: ${transforms.length}`);
console.log(`   • Issues críticos: ${issues.critical.length}`);
console.log(`   • Advertencias: ${issues.warnings.length}`);
console.log(`   • Líneas a corregir: ${uniqueLines.length}`);

// RESUMEN EJECUTIVO CON PRIORIDADES
console.log("\n" + "=".repeat(60));
console.log("🎯 PLAN DE CORRECCIÓN PRIORITARIO:");
console.log("=".repeat(60));

console.log("\n1️⃣ ALTA PRIORIDAD - CORREGIR display:none:");
console.log(`   • ${displayNoneLines.length} lugares con display:none`);
console.log("   • Solución: Reemplazar con opacity + visibility + position absolute");
console.log("   • Ejemplo: .modal { opacity: 0; visibility: hidden; transition: all 0.3s; }");
console.log("            .modal.active { opacity: 1; visibility: visible; }");

console.log("\n2️⃣ MEDIA PRIORIDAD - UNIFICAR .modal:");
console.log(`   • ${modalDefinitions.length} definiciones diferentes de .modal`);
console.log("   • Solución: Mantener UNA sola definición base de .modal");
console.log("   • Usar clases específicas para variantes (.modal-primary, .modal-large, etc.)");

console.log("\n3️⃣ BAJA PRIORIDAD - ESTANDARIZAR ANIMACIONES:");
console.log(`   • ${transitions.length} transiciones diferentes`);
console.log(`   • ${transforms.length} transforms diferentes`);
console.log("   • Solución: Crear clases de utilidad para animaciones reutilizables");

console.log("\n✅ Análisis completado\n");
