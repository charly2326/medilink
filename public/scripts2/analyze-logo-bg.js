// analyze-logo-bg.js
// 🔹 Analiza todos los CSS dentro de una carpeta y muestra reglas que afectan al logo
// Compatible con Termux y rutas relativas/absolutas
// 🔹 Versión EXTENSA y blindada

import fs from "fs";
import path from "path";

// -------------------- CONFIG --------------------
const cssFolder = path.resolve("../css"); // carpeta CSS
const targetSelectors = [
  ".logo",
  ".logo-bg",
  "header .logo",
  ".logo::before",
  ".logo-bg svg",
];

// Propiedades críticas para detectar fondo/cilindro
const relevantProps = [
  "background",
  "background-color",
  "background-image",
  "border-radius",
  "box-shadow",
  "transform",
  "z-index",
  "filter",
  "opacity",
];

// Colores ANSI para resaltar en terminal
const ESC_BLUE = "\x1b[34m";
const ESC_GREEN = "\x1b[32m";
const ESC_RESET = "\x1b[0m";

// -------------------- FUNCIONES --------------------

// Resalta selector en línea
function highlightSelector(line, selector) {
  return line.replace(selector, `${ESC_BLUE}${selector}${ESC_RESET}`);
}

// Analiza un bloque CSS completo
function parseBlock(lines, startIndex) {
  let blockLines = [];
  let braceCount = 0;
  let started = false;

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes("{")) {
      braceCount += (line.match(/{/g) || []).length;
      started = true;
    }
    if (line.includes("}")) {
      braceCount -= (line.match(/}/g) || []).length;
    }
    if (started) blockLines.push({ line: line.trim(), index: i + 1 });
    if (started && braceCount <= 0) break;
  }

  return blockLines;
}

// Filtra propiedades críticas
function filterRelevantProps(blockLines) {
  return blockLines.filter(({ line }) => relevantProps.some((p) => line.startsWith(p)));
}

// Analiza un archivo CSS
function searchCss(filePath) {
  try {
    const content = fs.readFileSync(filePath, "utf-8");
    const lines = content.split(/\r?\n/);

    lines.forEach((line, index) => {
      targetSelectors.forEach((selector) => {
        if (line.includes(selector) && line.includes("{")) {
          const block = parseBlock(lines, index);
          const props = filterRelevantProps(block);
          if (props.length > 0) {
            console.log(
              `${ESC_GREEN}[${filePath}:${index + 1}]${ESC_RESET} Selector: ${highlightSelector(
                selector,
                selector
              )}`
            );
            props.forEach(({ line, index }) => {
              console.log(`    ${index}: ${line}`);
            });
            console.log("--------------------------------------------------");
          }
        }
      });
    });
  } catch (err) {
    console.error(`❌ Error leyendo ${filePath}: ${err.message}`);
  }
}

// Recorrer directorios recursivamente
function walkDir(dir) {
  try {
    const files = fs.readdirSync(dir);
    files.forEach((file) => {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);
      if (stat.isDirectory()) {
        walkDir(fullPath);
      } else if (stat.isFile() && fullPath.endsWith(".css")) {
        searchCss(fullPath);
      }
    });
  } catch (err) {
    console.error(`❌ Error accediendo a ${dir}: ${err.message}`);
  }
}

// -------------------- EJECUCIÓN --------------------
if (fs.existsSync(cssFolder)) {
  console.log(`🔍 Analizando CSS en: ${cssFolder}`);
  walkDir(cssFolder);
  console.log("✅ Análisis completado. Revisa los bloques encontrados.");
} else {
  console.error(`❌ La carpeta CSS no existe: ${cssFolder}`);
}
