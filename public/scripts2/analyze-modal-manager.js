#!/usr/bin/env node

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const root = path.resolve(process.cwd(), "..");
const htmlPath = path.join(root, "index.html");
const cssPath = path.join(root, "css/index-extracted.css");

console.log("\n🔍 ANALIZANDO COMPATIBILIDAD CON MODALMANAGER\n");
console.log("=".repeat(60));

// Leer archivos
const html = fs.readFileSync(htmlPath, "utf-8");
const css = fs.readFileSync(cssPath, "utf-8");

// 1. Buscar modales en HTML
console.log("\n📦 MODALES EN HTML:");
const modalElements = [];
const lines = html.split("\n");

lines.forEach((line, idx) => {
    // Buscar elementos con clase que contenga "modal"
    const modalMatch = line.match(/<[^>]*class="([^"]*modal[^"]*)"/g);
    if (modalMatch) {
        modalMatch.forEach(match => {
            const classes = match.match(/class="([^"]*)"/)[1];
            const hasModalClass = classes.split(/\s+/).includes("modal");
            
            modalElements.push({
                line: idx + 1,
                classes: classes,
                hasModalClass: hasModalClass,
                element: line.trim()
            });
        });
    }
});

console.log(`Total elementos con modal: ${modalElements.length}`);
console.log("\nELEMENTOS QUE NO TIENEN CLASE 'modal' (problema):");
const missingModalClass = modalElements.filter(m => !m.hasModalClass);
missingModalClass.forEach(m => {
    console.log(`  Línea ${m.line}: ${m.classes}`);
});

// 2. Verificar clases modal-enter y modal-exit en CSS
console.log("\n🎨 CLASES DE ANIMACIÓN EN CSS:");

const hasModalEnter = css.includes(".modal-enter") || css.includes("modal-enter");
const hasModalExit = css.includes(".modal-exit") || css.includes("modal-exit");

console.log(`  .modal-enter: ${hasModalEnter ? "✅" : "❌ FALTA"}`);
console.log(`  .modal-exit: ${hasModalExit ? "✅" : "❌ FALTA"}`);

// 3. Buscar definiciones de .modal-enter y .modal-exit
if (!hasModalEnter || !hasModalExit) {
    console.log("\n⚠️ FALTAN CLASES CRÍTICAS PARA ModalManager");
    console.log("El ModalManager busca estas clases para las animaciones.");
}

// 4. Extraer definiciones existentes de .modal-enter y .modal-exit
const modalEnterBlocks = [];
const modalExitBlocks = [];
let inBlock = false;
let currentBlock = "";
let braceCount = 0;

css.split("\n").forEach((line, idx) => {
    if (!inBlock && (line.includes(".modal-enter") || line.includes("modal-enter")) && line.includes("{")) {
        inBlock = true;
        currentBlock = `Línea ${idx + 1}: ${line}\n`;
        braceCount = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    } else if (inBlock) {
        currentBlock += line + "\n";
        braceCount += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        if (braceCount === 0) {
            if (currentBlock.includes(".modal-enter") || currentBlock.includes("modal-enter")) {
                modalEnterBlocks.push(currentBlock);
            } else if (currentBlock.includes(".modal-exit") || currentBlock.includes("modal-exit")) {
                modalExitBlocks.push(currentBlock);
            }
            inBlock = false;
        }
    }
});

if (modalEnterBlocks.length > 0) {
    console.log("\n📝 Definiciones .modal-enter encontradas:");
    modalEnterBlocks.forEach(block => console.log(block));
}

if (modalExitBlocks.length > 0) {
    console.log("\n📝 Definiciones .modal-exit encontradas:");
    modalExitBlocks.forEach(block => console.log(block));
}

// 5. Verificar transiciones en .modal
console.log("\n🔄 VERIFICANDO TRANSICIONES:");

const modalBlocks = [];
inBlock = false;
currentBlock = "";
braceCount = 0;

css.split("\n").forEach((line, idx) => {
    if (!inBlock && line.includes(".modal") && !line.includes(".modal-") && line.includes("{")) {
        inBlock = true;
        currentBlock = `Línea ${idx + 1}: ${line}\n`;
        braceCount = (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
    } else if (inBlock) {
        currentBlock += line + "\n";
        braceCount += (line.match(/\{/g) || []).length - (line.match(/\}/g) || []).length;
        if (braceCount === 0) {
            modalBlocks.push(currentBlock);
            inBlock = false;
        }
    }
});

const hasTransition = modalBlocks.some(block => block.includes("transition:"));
console.log(`  .modal con transition: ${hasTransition ? "✅" : "❌ FALTA"}`);

// 6. Generar reporte de corrección
console.log("\n" + "=".repeat(60));
console.log("📊 REPORTE DE CORRECCIÓN");
console.log("=".repeat(60));

console.log("\n🔴 PROBLEMAS CRÍTICOS:");
const issues = [];

if (missingModalClass.length > 0) {
    issues.push(`${missingModalClass.length} modales sin clase 'modal'`);
    console.log(`  ❌ ${missingModalClass.length} modales no tienen la clase 'modal'`);
    console.log("     El ModalManager requiere que todos los modales tengan la clase 'modal'");
}

if (!hasModalEnter || !hasModalExit) {
    issues.push("Faltan clases .modal-enter y/o .modal-exit en CSS");
    console.log("  ❌ Faltan las clases .modal-enter y/o .modal-exit en CSS");
    console.log("     Estas clases son usadas por ModalManager para las animaciones");
}

if (!hasTransition) {
    issues.push(".modal sin transiciones definidas");
    console.log("  ❌ .modal no tiene definida la propiedad transition");
    console.log("     Las animaciones no funcionarán sin transition");
}

console.log("\n✅ SOLUCIONES PROPUESTAS:");

if (missingModalClass.length > 0) {
    console.log("\n1. Agregar clase 'modal' a los elementos que faltan:");
    missingModalClass.slice(0, 5).forEach(m => {
        console.log(`   Línea ${m.line}: ${m.element}`);
        console.log(`   → Agregar 'modal' a las clases existentes`);
    });
}

if (!hasModalEnter || !hasModalExit) {
    console.log("\n2. Agregar definiciones CSS para .modal-enter y .modal-exit:");
    console.log(`
   /* Animación de entrada */
   .modal-enter {
       animation: modalFadeIn 0.3s ease forwards;
   }
   
   /* Animación de salida */
   .modal-exit {
       animation: modalFadeOut 0.3s ease forwards;
   }
   
   @keyframes modalFadeIn {
       from {
           opacity: 0;
           transform: scale(0.95);
       }
       to {
           opacity: 1;
           transform: scale(1);
       }
   }
   
   @keyframes modalFadeOut {
       from {
           opacity: 1;
           transform: scale(1);
       }
       to {
           opacity: 0;
           transform: scale(0.95);
       }
   }
    `);
}

if (!hasTransition) {
    console.log("\n3. Agregar transition al .modal base:");
    console.log(`
   .modal {
       transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
   }
    `);
}

console.log("\n" + "=".repeat(60));
console.log("🎯 RESUMEN:");
console.log(`   • Modales sin clase 'modal': ${missingModalClass.length}`);
console.log(`   • Clases de animación faltantes: ${!hasModalEnter || !hasModalExit ? "Sí" : "No"}`);
console.log(`   • Issues críticos: ${issues.length}`);
console.log("\n✅ Análisis completado\n");

