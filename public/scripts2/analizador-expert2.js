// diagnostic-viewport.js
// Coloca este script en la consola del navegador o en un archivo separado

(function diagnosticViewport() {
    console.log('%c=== DIAGNÓSTICO DE VIEWPORT Y ZOOM ===', 'color: #ff6b6b; font-size: 16px; font-weight: bold');
    
    // 1. ANÁLISIS DEL VIEWPORT
    console.group('%c1. CONFIGURACIÓN DEL VIEWPORT', 'color: #4ecdc4');
    
    const viewportMeta = document.querySelector('meta[name="viewport"]');
    if (viewportMeta) {
        console.log('✓ Viewport encontrado:', viewportMeta.getAttribute('content'));
        
        const content = viewportMeta.getAttribute('content');
        const hasWidth = content.includes('width');
        const hasInitialScale = content.includes('initial-scale');
        const hasUserScalable = content.includes('user-scalable');
        const hasMaximumScale = content.includes('maximum-scale');
        
        console.table({
            'width=device-width': hasWidth,
            'initial-scale=1.0': hasInitialScale,
            'user-scalable': hasUserScalable,
            'maximum-scale': hasMaximumScale
        });
        
        // Recomendaciones
        if (!hasWidth || !content.includes('device-width')) {
            console.warn('⚠️ Falta "width=device-width" - importante para responsive');
        }
        if (!hasInitialScale) {
            console.warn('⚠️ Falta "initial-scale=1.0" - puede causar zoom inconsistente');
        }
        if (hasUserScalable && content.includes('user-scalable=no')) {
            console.warn('⚠️ user-scalable=no está activado - limita la accesibilidad');
        }
        if (hasMaximumScale && content.includes('maximum-scale=1.0')) {
            console.warn('⚠️ maximum-scale=1.0 está activado - previene zoom');
        }
    } else {
        console.error('❌ NO se encontró meta viewport - ¡CRÍTICO!');
        console.log('✅ Recomendación: Agregar: <meta name="viewport" content="width=device-width, initial-scale=1.0">');
    }
    console.groupEnd();
    
    // 2. DIMENSIONES ACTUALES
    console.group('%c2. DIMENSIONES DE LA PÁGINA', 'color: #4ecdc4');
    
    const dimensions = {
        'viewport width': window.innerWidth,
        'viewport height': window.innerHeight,
        'screen width': screen.width,
        'screen height': screen.height,
        'device pixel ratio': window.devicePixelRatio,
        'document width': document.documentElement.clientWidth,
        'body width': document.body.clientWidth,
        'body scroll width': document.body.scrollWidth,
        'html scroll width': document.documentElement.scrollWidth,
        'zoom level': window.outerWidth / window.innerWidth
    };
    
    console.table(dimensions);
    
    // Detectar zoom anormal
    const zoomLevel = window.outerWidth / window.innerWidth;
    if (zoomLevel > 1.05) {
        console.warn(`⚠️ Zoom detectado: ${zoomLevel.toFixed(2)}x - puede estar causando problemas`);
    } else if (zoomLevel < 0.95) {
        console.warn(`⚠️ Zoom out detectado: ${zoomLevel.toFixed(2)}x`);
    } else {
        console.log('✓ Nivel de zoom normal');
    }
    
    console.groupEnd();
    
    // 3. ANÁLISIS DE OVERFLOW
    console.group('%c3. ANÁLISIS DE OVERFLOW Y CONTENIDO DESBORDADO', 'color: #4ecdc4');
    
    function checkOverflow(element, name) {
        const style = window.getComputedStyle(element);
        const overflowX = style.overflowX;
        const overflowY = style.overflowY;
        
        if (overflowX === 'visible' || overflowX === 'auto') {
            const scrollWidth = element.scrollWidth;
            const clientWidth = element.clientWidth;
            
            if (scrollWidth > clientWidth) {
                console.warn(`⚠️ ${name}: overflow X desbordado!`, {
                    scrollWidth: scrollWidth,
                    clientWidth: clientWidth,
                    diferencia: scrollWidth - clientWidth,
                    overflow: overflowX
                });
                return true;
            }
        }
        return false;
    }
    
    const overflowIssues = [];
    
    // Revisar elementos principales
    if (checkOverflow(document.documentElement, 'HTML')) overflowIssues.push('html');
    if (checkOverflow(document.body, 'BODY')) overflowIssues.push('body');
    
    // Revisar contenedores principales
    const mainContainers = document.querySelectorAll('.container, .main, .wrapper, .content, [class*="container"], [class*="wrapper"]');
    mainContainers.forEach((container, i) => {
        if (checkOverflow(container, `Container ${i + 1}: ${container.className || container.tagName}`)) {
            overflowIssues.push(container.className || container.tagName);
        }
    });
    
    if (overflowIssues.length === 0) {
        console.log('✓ No se detectaron problemas de overflow');
    } else {
        console.log(`📊 Total de elementos con overflow: ${overflowIssues.length}`);
    }
    
    console.groupEnd();
    
    // 4. ANÁLISIS DE CSS CRÍTICO
    console.group('%c4. ANÁLISIS DE CSS CRÍTICO', 'color: #4ecdc4');
    
    // Verificar reglas CSS que afectan el viewport
    const styles = document.styleSheets;
    let criticalStyles = {
        'overflow-x': [],
        'position-fixed': [],
        'width-100vw': [],
        'min-width': []
    };
    
    try {
        for (let sheet of styles) {
            try {
                const rules = sheet.cssRules || sheet.rules;
                if (rules) {
                    for (let rule of rules) {
                        if (rule.style) {
                            const overflowX = rule.style.overflowX;
                            const position = rule.style.position;
                            const width = rule.style.width;
                            const minWidth = rule.style.minWidth;
                            
                            if (overflowX === 'hidden' && rule.selectorText) {
                                criticalStyles['overflow-x'].push(rule.selectorText);
                            }
                            if (position === 'fixed' && rule.selectorText) {
                                criticalStyles['position-fixed'].push(rule.selectorText);
                            }
                            if (width === '100vw' && rule.selectorText) {
                                criticalStyles['width-100vw'].push(rule.selectorText);
                            }
                            if (minWidth && parseInt(minWidth) > window.innerWidth && rule.selectorText) {
                                criticalStyles['min-width'].push({
                                    selector: rule.selectorText,
                                    minWidth: minWidth
                                });
                            }
                        }
                    }
                }
            } catch(e) {
                // CORS issues
                console.log(`⚠️ No se pudo acceder a: ${sheet.href || 'inline styles'}`);
            }
        }
    } catch(e) {
        console.error('Error analizando CSS:', e);
    }
    
    console.table({
        'overflow-x: hidden': criticalStyles['overflow-x'].length,
        'position: fixed': criticalStyles['position-fixed'].length,
        'width: 100vw': criticalStyles['width-100vw'].length,
        'min-width excesivos': criticalStyles['min-width'].length
    });
    
    if (criticalStyles['min-width'].length > 0) {
        console.warn('⚠️ Elementos con min-width excesivo:', criticalStyles['min-width']);
    }
    
    console.groupEnd();
    
    // 5. DETECCIÓN DE ELEMENTOS ANCHOS
    console.group('%c5. ELEMENTOS QUE CAUSAN SCROLL HORIZONTAL', 'color: #4ecdc4');
    
    const allElements = document.querySelectorAll('*');
    const wideElements = [];
    
    allElements.forEach(el => {
        const rect = el.getBoundingClientRect();
        const style = window.getComputedStyle(el);
        
        if (rect.width > window.innerWidth && style.display !== 'none' && style.visibility !== 'hidden') {
            wideElements.push({
                element: el,
                tag: el.tagName,
                class: el.className,
                width: rect.width,
                screenWidth: window.innerWidth,
                diferencia: rect.width - window.innerWidth,
                marginLeft: style.marginLeft,
                marginRight: style.marginRight,
                paddingLeft: style.paddingLeft,
                paddingRight: style.paddingRight
            });
        }
    });
    
    if (wideElements.length > 0) {
        console.warn(`⚠️ Se encontraron ${wideElements.length} elementos más anchos que la pantalla:`);
        wideElements.slice(0, 10).forEach(el => {
            console.log(`- ${el.tag}${el.class ? '.' + el.class : ''}: ${el.width}px (excede ${el.diferencia}px)`);
        });
        if (wideElements.length > 10) {
            console.log(`... y ${wideElements.length - 10} elementos más`);
        }
        
        // Guardar para análisis detallado
        window.wideElements = wideElements;
        console.log('💡 Para ver detalles: window.wideElements');
    } else {
        console.log('✓ No se encontraron elementos más anchos que la pantalla');
    }
    
    console.groupEnd();
    
    // 6. RECOMENDACIONES FINALES
    console.group('%c6. RECOMENDACIONES', 'color: #ff6b6b');
    
    const recommendations = [];
    
    // Viewport recommendations
    if (!viewportMeta) {
        recommendations.push('AGREGAR meta viewport: <meta name="viewport" content="width=device-width, initial-scale=1.0">');
    } else if (viewportMeta && !viewportMeta.content.includes('initial-scale=1.0')) {
        recommendations.push('AGREGAR initial-scale=1.0 al viewport');
    }
    
    // Overflow recommendations
    if (overflowIssues.length > 0) {
        recommendations.push('AGREGAR overflow-x: hidden a html, body y contenedores principales');
    }
    
    // Wide elements recommendations
    if (wideElements.length > 0) {
        recommendations.push(`REVISAR ${wideElements.length} elementos anchos - usar max-width: 100% y box-sizing: border-box`);
    }
    
    // CSS recommendations
    if (criticalStyles['min-width'].length > 0) {
        recommendations.push('REVISAR min-width excesivos - usar max-width con media queries');
    }
    
    if (recommendations.length === 0) {
        console.log('✓ No se requieren cambios urgentes');
    } else {
        recommendations.forEach((rec, i) => {
            console.log(`${i + 1}. ${rec}`);
        });
    }
    
    console.groupEnd();
    
    // 7. SOLUCIÓN RÁPIDA (si es necesario)
    console.group('%c7. SOLUCIÓN RÁPIDA DE EMERGENCIA', 'color: #ff6b6b');
    console.log(`
    Si necesitas una solución inmediata, agrega este CSS temporal:
    
    html, body {
        overflow-x: hidden !important;
        width: 100% !important;
        max-width: 100% !important;
    }
    
    * {
        max-width: 100% !important;
        box-sizing: border-box !important;
    }
    
    /* Para elementos que usan 100vw */
    .full-width {
        width: 100% !important;
        left: 0 !important;
        right: 0 !important;
    }
    `);
    console.groupEnd();
    
    // 8. EXPORTAR DIAGNÓSTICO
    const diagnosticData = {
        timestamp: new Date().toISOString(),
        viewport: viewportMeta ? viewportMeta.getAttribute('content') : null,
        dimensions: dimensions,
        overflowIssues: overflowIssues.length,
        wideElements: wideElements.length,
        criticalStyles: criticalStyles,
        url: window.location.href,
        userAgent: navigator.userAgent
    };
    
    console.log('%c📊 DIAGNÓSTICO COMPLETO:', 'color: #95e77a; font-size: 14px;');
    console.log(diagnosticData);
    
    // Opción para copiar diagnóstico
    console.log('%c💡 Para copiar el diagnóstico: copy(window.__diagnosticData)', 'color: #95e77a');
    window.__diagnosticData = diagnosticData;
    
})();
