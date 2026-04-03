import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

console.log('🛡️ Analizador CSS Blindado iniciado...\n');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, '../css/index-extracted.css');

try {
    if (!fs.existsSync(file)) {
        console.log('❌ No se encontró:', file);
        process.exit(1);
    }

    const css = fs.readFileSync(file, 'utf-8');
    console.log('✅ Archivo cargado correctamente\n');

    // ==================== ANÁLISIS ENFOQUE INTELIGENTE ====================
    
    const problemas = [];
    const optimizaciones = [];

    // 1. DETECTAR SOMBRAS PESADAS (box-shadow)
    const shadowRegex = /box-shadow:\s*([^;}]+)/g;
    let shadowMatch;
    let sombrasPesadas = 0;
    
    while ((shadowMatch = shadowRegex.exec(css)) !== null) {
        const shadow = shadowMatch[1];
        // Sombras con múltiples capas o blur muy alto (> 20px)
        if (shadow.includes(',') || /blur\(\d{3,}px\)/.test(shadow) || /\d{3,}px\s+\d{3,}px/.test(shadow)) {
            sombrasPesadas++;
            if (sombrasPesadas <= 3) {
                problemas.push(`🔴 Sombras pesadas detectadas: ${shadow.substring(0, 80)}...`);
            }
        }
    }
    
    if (sombrasPesadas > 0) {
        problemas.push(`📦 ${sombrasPesadas} sombras pesadas (multi-capa o blur alto) → afectan rendimiento de pintado`);
        optimizaciones.push('💡 Usar box-shadow con blur máximo 10-15px, evitar múltiples capas en elementos animados');
    }

    // 2. DETECTAR BLUR (backdrop-filter)
    const blurRegex = /backdrop-filter:\s*blur\(([^)]+)\)/g;
    let blurMatch;
    let blursEncontrados = 0;
    const blurElementos = [];
    
    while ((blurMatch = blurRegex.exec(css)) !== null) {
        const blurValue = blurMatch[1];
        const blurIntensity = parseInt(blurValue);
        blursEncontrados++;
        
        if (blurIntensity > 10) {
            blurElementos.push(`blur(${blurValue})`);
        }
    }
    
    if (blursEncontrados > 0) {
        problemas.push(`🌀 ${blursEncontrados} elementos con backdrop-filter (${blurElementos.length} con blur > 10px)`);
        optimizaciones.push('💡 backdrop-filter es costoso. Considerar alternativas como pseudo-elementos opacos o reducirlo a < 10px');
    }

    // 3. DETECTAR ANIMACIONES MALAS
    const animaciones = [];
    
    // Detectar animaciones en elementos críticos
    const animacionesHeader = css.match(/(header|\.header|nav)\s*{[^}]*animation:[^}]*}/gi) || [];
    const animacionesSidebar = css.match(/(sidebar|\.sidebar|aside)\s*{[^}]*animation:[^}]*}/gi) || [];
    const animacionesModales = css.match(/(modal|\.modal|dialog)\s*{[^}]*animation:[^}]*}/gi) || [];
    const animacionesBotones = css.match(/(button|\.btn)\s*{[^}]*animation:[^}]*}/gi) || [];
    
    // Detectar propiedades que causan repaint/reflow
    const propiedadesPesadas = ['top', 'left', 'width', 'height', 'margin', 'padding'];
    let animacionesPesadas = 0;
    
    propiedadesPesadas.forEach(prop => {
        const regex = new RegExp(`animation:[^;]*${prop}[^;]*`, 'gi');
        const matches = css.match(regex) || [];
        animacionesPesadas += matches.length;
        if (matches.length > 0) {
            problemas.push(`⚠️ Animaciones con ${prop} (causan reflow) → ${matches.length} ocurrencias`);
        }
    });
    
    if (animacionesHeader.length > 0) {
        problemas.push(`🎬 Header con ${animacionesHeader.length} animación(es) → puede causar lag en scroll`);
    }
    
    if (animacionesSidebar.length > 0) {
        problemas.push(`🎬 Sidebar con ${animacionesSidebar.length} animación(es) → puede causar lag en hover/transiciones`);
    }
    
    if (animacionesPesadas > 0) {
        optimizaciones.push('💡 Usar transform y opacity para animaciones, evitar animar propiedades de layout (width, height, top, left)');
    }
    
    optimizaciones.push('💡 Preferir transition sobre animation para interacciones simples');

    // 4. DETECTAR SELECTORES LENTOS
    const selectoresLentos = [];
    
    // Selector universal
    if (css.includes('* {')) {
        selectoresLentos.push('❌ Selector universal (*) → extremadamente lento');
    }
    
    // Selectores anidados excesivos
    const anidadosRegex = /([\w\s>+~]+)\s+([\w\s>+~]+)\s+([\w\s>+~]+)\s+([\w\s>+~]+)\s+([\w\s>+~]+)\s+[^{]+{/g;
    let anidadoMatch;
    let anidadosProfundos = 0;
    
    while ((anidadoMatch = anidadosRegex.exec(css)) !== null) {
        anidadosProfundos++;
        if (anidadosProfundos <= 3) {
            selectoresLentos.push(`⚠️ Selector muy anidado (5+ niveles): ${anidadoMatch[0].substring(0, 60)}...`);
        }
    }
    
    // Selectores de atributo en elementos comunes
    const atributosLentos = css.match(/\[[^\]]*\]/g) || [];
    if (atributosLentos.length > 50) {
        selectoresLentos.push(`⚠️ ${atributosLentos.length} selectores de atributo → pueden ser lentos en masa`);
    }
    
    // Divs anidados
    const divsAnidados = css.match(/div\s+div\s+div/g) || [];
    if (divsAnidados.length > 0) {
        selectoresLentos.push(`🔴 ${divsAnidados.length} selectores "div div div" → muy específicos y lentos`);
    }
    
    if (selectoresLentos.length > 0) {
        problemas.push(...selectoresLentos);
        optimizaciones.push('💡 Usar clases específicas, evitar selectores universales y anidación > 3 niveles');
    }

    // 5. DETECTAR DUPLICADOS REALES EN HEADER, SIDEBAR, MODALES, BOTONES
    const secciones = ['header', 'sidebar', 'modal', 'button', 'btn'];
    const duplicados = {};
    
    secciones.forEach(seccion => {
        const regex = new RegExp(`(\\.?${seccion}[\\w-]*\\s*{[^}]*})`, 'gi');
        const matches = css.match(regex) || [];
        
        // Buscar propiedades duplicadas dentro de la misma sección
        const propiedadesVistas = new Map();
        
        matches.forEach(match => {
            const propRegex = /([a-z-]+):\s*([^;]+);/g;
            let propMatch;
            
            while ((propMatch = propRegex.exec(match)) !== null) {
                const prop = propMatch[1];
                const valor = propMatch[2].trim();
                const key = `${prop}:${valor}`;
                
                if (!propiedadesVistas.has(key)) {
                    propiedadesVistas.set(key, { prop, valor, count: 1 });
                } else {
                    propiedadesVistas.get(key).count++;
                }
            }
        });
        
        const duplicadosSeccion = Array.from(propiedadesVistas.values())
            .filter(item => item.count > 2);
        
        if (duplicadosSeccion.length > 0) {
            duplicados[seccion] = duplicadosSeccion;
        }
    });
    
    if (Object.keys(duplicados).length > 0) {
        problemas.push(`📋 Duplicados encontrados en: ${Object.keys(duplicados).join(', ')}`);
        Object.entries(duplicados).forEach(([seccion, props]) => {
            props.forEach(prop => {
                problemas.push(`   ↳ ${seccion}: ${prop.prop} repetido ${prop.count} veces`);
            });
        });
        optimizaciones.push('💡 Unificar reglas CSS duplicadas, usar clases compartidas');
    }

    // 6. MÉTRICAS ESPECÍFICAS DE RENDIMIENTO
    const transformaciones = (css.match(/transform:/g) || []).length;
    const opacidades = (css.match(/opacity:/g) || []).length;
    const willChange = (css.match(/will-change:/g) || []).length;
    
    // 7. DETECTAR REGLAS CRÍTICAS SIN will-change
    const elementosCriticos = ['header', 'sidebar', 'modal', '.modal', 'button', '.btn'];
    let sinWillChange = 0;
    
    elementosCriticos.forEach(el => {
        const regex = new RegExp(`${el}\\s*{[^}]*}`, 'gi');
        const matches = css.match(regex) || [];
        
        matches.forEach(match => {
            if (!match.includes('will-change')) {
                sinWillChange++;
            }
        });
    });
    
    if (sinWillChange > 0 && (transformaciones > 0 || opacidades > 0)) {
        problemas.push(`🎨 ${sinWillChange} elementos críticos animados sin will-change`);
        optimizaciones.push('💡 Añadir will-change: transform, opacity en elementos que se animan constantemente');
    }

    // ==================== REPORTE FINAL ====================
    
    console.log('📊 MÉTRICAS GENERALES:');
    console.log('------------------------');
    console.log('📄 Líneas totales:', css.split('\n').length);
    console.log('🎯 Reglas CSS:', (css.match(/{/g) || []).length);
    console.log('📱 Media queries:', (css.match(/@media/g) || []).length);
    console.log('⚠️ !important:', (css.match(/!important/g) || []).length);
    console.log('🔄 Transform:', transformaciones);
    console.log('🎭 Opacity:', opacidades);
    console.log('⚡ will-change:', willChange);
    
    console.log('\n🔍 ANÁLISIS BLINDADO - ENFOQUE HEADER/SIDEBAR/MODALES/BOTONES');
    console.log('='.repeat(60));
    
    if (problemas.length === 0) {
        console.log('✅ No se detectaron problemas críticos en los componentes analizados');
    } else {
        console.log(`\n⚠️  ${problemas.length} PROBLEMAS DETECTADOS:\n`);
        problemas.forEach((p, i) => console.log(`${i + 1}. ${p}`));
    }
    
    if (optimizaciones.length > 0) {
        console.log(`\n💡 ${optimizaciones.length} OPTIMIZACIONES SUGERIDAS:\n`);
        optimizaciones.forEach((opt, i) => console.log(`${i + 1}. ${opt}`));
    }
    
    // Score de rendimiento
    let score = 100;
    score -= sombrasPesadas * 5;
    score -= blursEncontrados * 3;
    score -= animacionesPesadas * 2;
    score -= anidadosProfundos * 2;
    score -= (css.match(/!important/g) || []).length;
    
    console.log(`\n🎯 SCORE DE RENDIMIENTO: ${Math.max(0, Math.min(100, score))}/100`);
    console.log('\n' + '='.repeat(60));
    console.log('✅ Análisis completado');

} catch (err) {
    console.log('💥 ERROR:', err.message);
    process.exit(1);
}
