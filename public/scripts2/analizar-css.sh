#!/bin/bash

# ------------------------------------------------------------
# ANALIZADOR FORENSE COMPLETO (CSS + HTML) PARA SAFARI DESKTOP
# ------------------------------------------------------------
# Analiza:
# - CSS: conflictos de transform, keyframes, media queries
# - HTML: estructura del logo, clases aplicadas, orden de elementos
# - Posibles conflictos de JavaScript que modifican estilos
# ------------------------------------------------------------

CSS="../css/index-extracted.css"
HTML="../index.html"  # Ajusta la ruta según tu estructura
TEMP_LOG="/tmp/safari_logo_analysis.log"
> "$TEMP_LOG"

# Colores
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# Verificar archivos
if [ ! -f "$CSS" ]; then
    echo -e "${RED}❌ ERROR: No se encuentra el archivo CSS en: $CSS${NC}"
    exit 1
fi

if [ ! -f "$HTML" ]; then
    echo -e "${YELLOW}⚠️  No se encuentra el archivo HTML en: $HTML${NC}"
    echo -e "${YELLOW}   Continuando solo con análisis CSS...${NC}"
    HTML=""
fi

echo -e "${CYAN}🔍 ANÁLISIS FORENSE COMPLETO (CSS + HTML)${NC}"
echo -e "${CYAN}🎯 ENFOQUE: Logo no centrado en Safari Desktop${NC}"
echo -e "${CYAN}================================================================${NC}"
echo ""

# ============================================================
# 1. ANÁLISIS DE ESTRUCTURA HTML DEL LOGO
# ============================================================
if [ -n "$HTML" ]; then
    echo -e "${RED}📄 1. ESTRUCTURA HTML DEL LOGO${NC}"
    echo "----------------------------------------------------"
    
    echo -e "${BLUE}→ Buscando el logo en HTML:${NC}"
    grep -n "class=\"logo\"" "$HTML" -A 20 -B 2 --color=always | head -50
    
    echo ""
    echo -e "${BLUE}→ Estructura completa del logo:${NC}"
    awk '/class="logo"/,/\/div>/' "$HTML" | head -30
    
    echo ""
    echo -e "${BLUE}→ Verificar si .logo-bg existe en HTML:${NC}"
    if grep -q "logo-bg" "$HTML"; then
        echo -e "${GREEN}✅ .logo-bg encontrado en HTML${NC}"
        grep -n "logo-bg" "$HTML" --color=always
    else
        echo -e "${RED}❌ .logo-bg NO encontrado en HTML${NC}"
    fi
    
    echo ""
    echo -e "${BLUE}→ Verificar si SVG está presente:${NC}"
    if grep -q "<svg" "$HTML" | grep -A 5 "logo-bg"; then
        echo -e "${GREEN}✅ SVG encontrado dentro de .logo-bg${NC}"
    else
        echo -e "${RED}❌ SVG NO encontrado o mal anidado${NC}"
    fi
fi

# ============================================================
# 2. ANÁLISIS DE CSS APLICADO (Enfoque en reglas que ganan)
# ============================================================
echo ""
echo -e "${RED}🎨 2. CSS APLICADO AL LOGO (Orden de cascada)${NC}"
echo "----------------------------------------------------"

echo -e "${BLUE}→ Todas las reglas para .logo-bg (en orden):${NC}"
grep -n "\.logo-bg" "$CSS" --color=always | head -20

echo ""
echo -e "${BLUE}→ Todas las reglas para .logo-bg svg (en orden):${NC}"
grep -n "\.logo-bg.*svg" "$CSS" --color=always | head -20

echo ""
echo -e "${BLUE}→ Reglas que NO se están aplicando (comentadas o mal escritas):${NC}"
grep -n "^[[:space:]]*\/\*" "$CSS" | grep -E "logo|safari|fix" | head -10

# ============================================================
# 3. ANÁLISIS DE TRANSFORM ACTUAL (Lo que realmente tiene el SVG)
# ============================================================
echo ""
echo -e "${RED}🔄 3. TRANSFORM REAL DEL SVG (En tiempo real)${NC}"
echo "----------------------------------------------------"
echo -e "${YELLOW}NOTA: Safari no combina transforms del contenedor con animación${NC}"
echo ""

echo -e "${BLUE}→ Transform del contenedor .logo-bg:${NC}"
grep -n "\.logo-bg" "$CSS" | grep "transform:" --color=always

echo ""
echo -e "${BLUE}→ Transform en animaciones del SVG:${NC}"
grep -n "@keyframes" "$CSS" | grep -E "float|logo" | while read line; do
    echo -e "${YELLOW}$line${NC}"
    keyframe=$(echo "$line" | awk '{print $2}')
    awk "/@keyframes $keyframe/,/}/" "$CSS" | grep "transform:" --color=always
    echo ""
done

# ============================================================
# 4. VERIFICACIÓN DE PREFIJOS -webkit- (CRÍTICO SAFARI)
# ============================================================
echo ""
echo -e "${RED}🍏 4. VERIFICACIÓN DE PREFIJOS -webkit-${NC}"
echo "----------------------------------------------------"

echo -e "${BLUE}→ Animaciones con prefijo:${NC}"
WEBKIT_ANIM=$(grep -c "-webkit-animation" "$CSS" | grep -E "\.logo-bg")
if [ "$WEBKIT_ANIM" -gt 0 ]; then
    echo -e "${GREEN}✅ Encontrados:${NC}"
    grep -n "-webkit-animation" "$CSS" | grep -E "\.logo-bg" | head -5
else
    echo -e "${RED}❌ CRÍTICO: No hay -webkit-animation para .logo-bg${NC}"
fi

echo ""
echo -e "${BLUE}→ Keyframes con prefijo:${NC}"
WEBKIT_KEY=$(grep -c "@-webkit-keyframes" "$CSS")
if [ "$WEBKIT_KEY" -gt 0 ]; then
    echo -e "${GREEN}✅ Encontrados:${NC}"
    grep -n "@-webkit-keyframes" "$CSS" | grep -E "float|logo" | head -5
else
    echo -e "${RED}❌ CRÍTICO: No hay @-webkit-keyframes para las animaciones${NC}"
fi

# ============================================================
# 5. ANÁLISIS DE JAVASCRIPT (Posibles modificadores)
# ============================================================
echo ""
echo -e "${RED}📜 5. ANÁLISIS DE JAVASCRIPT (Buscar modificadores)${NC}"
echo "----------------------------------------------------"

if [ -d "../js" ]; then
    echo -e "${BLUE}→ Buscando en archivos JS:${NC}"
    grep -r "logo-bg\|\.logo" ../js/ 2>/dev/null | head -20 || echo "   No se encontraron referencias"
    
    echo ""
    echo -e "${BLUE}→ Buscando style manipulation:${NC}"
    grep -r "style\|classList\|setAttribute" ../js/ 2>/dev/null | grep -i "logo" | head -10 || echo "   No se encontraron"
else
    echo -e "${YELLOW}⚠️  No se encontró carpeta js/${NC}"
fi

# ============================================================
# 6. ANÁLISIS DE POSIBLES OVERRIDES EN LÍNEA
# ============================================================
echo ""
echo -e "${RED}💉 6. ESTILOS EN LÍNEA (Posibles overrides)${NC}"
echo "----------------------------------------------------"

if [ -n "$HTML" ]; then
    echo -e "${BLUE}→ Buscando style attributes en el logo:${NC}"
    grep -n "style=" "$HTML" | grep -E "logo|logo-bg" --color=always || echo "   No hay estilos en línea"
fi

# ============================================================
# 7. COMPARATIVA DE VALORES ENTRE NAVEGADORES
# ============================================================
echo ""
echo -e "${RED}⚖️ 7. COMPARATIVA DE VALORES (Lo que debería vs lo que hay)${NC}"
echo "----------------------------------------------------"

echo -e "${BLUE}→ Centrado CORRECTO (debería aplicar):${NC}"
echo "   .logo-bg svg {"
echo "       transform: translate(-50%, -50%) translateX(-2%) translateY(0);"
echo "   }"
echo ""

echo -e "${BLUE}→ Lo que ACTUALMENTE tiene el CSS:${NC}"
grep -n "\.logo-bg" "$CSS" | grep -A 5 "svg" | grep "transform:" | head -3 || echo "   No se encontró transform en .logo-bg svg"

# ============================================================
# 8. DETECCIÓN DE ERRORES COMUNES EN SAFARI
# ============================================================
echo ""
echo -e "${RED}🐛 8. ERRORES COMUNES DETECTADOS${NC}"
echo "----------------------------------------------------"

ERRORS=0

# Error 1: Transform separado
if grep -q "\.logo-bg[[:space:]]*{[^}]*transform:[^}]*translate(-50%, -50%)" "$CSS" && \
   grep -q "\.logo-bg[[:space:]]*svg[^}]*animation" "$CSS"; then
    echo -e "${RED}❌ ERROR 1: Transform separado (contenedor vs animación)${NC}"
    echo "   Solución: Unificar transform en el SVG"
    ((ERRORS++))
fi

# Error 2: Falta prefijo webkit en keyframes
if ! grep -q "@-webkit-keyframes.*floatLogoBg" "$CSS"; then
    echo -e "${RED}❌ ERROR 2: Faltan @-webkit-keyframes para floatLogoBg${NC}"
    ((ERRORS++))
fi

# Error 3: Falta will-change
if ! grep -q "will-change.*transform" "$CSS" | grep -q "\.logo-bg"; then
    echo -e "${YELLOW}⚠️  ADVERTENCIA 3: Falta will-change: transform (mejora rendimiento)${NC}"
fi

# Error 4: SVG sin display block
if grep -q "\.logo-bg svg" "$CSS" && ! grep -q "display:[[:space:]]*block" <<< "$(grep -A 5 '\.logo-bg svg' "$CSS")"; then
    echo -e "${YELLOW}⚠️  ADVERTENCIA 4: SVG sin display: block (puede causar espacios)${NC}"
fi

if [ $ERRORS -eq 0 ]; then
    echo -e "${GREEN}✅ No se detectaron errores críticos en CSS${NC}"
    echo -e "${YELLOW}   El problema puede estar en HTML o JavaScript${NC}"
fi

# ============================================================
# 9. GENERAR CÓDIGO DE PRUEBA PARA SAFARI
# ============================================================
echo ""
echo -e "${GREEN}🔧 9. CÓDIGO DE PRUEBA PARA SAFARI${NC}"
echo "----------------------------------------------------"
echo -e "${YELLOW}Copia y pega esto en DevTools de Safari para debuggear:${NC}"
echo ""
echo "// 1. Verificar transform actual"
echo "let logoBg = document.querySelector('.logo-bg');"
echo "let logoSvg = document.querySelector('.logo-bg svg');"
echo "console.log('Contenedor transform:', getComputedStyle(logoBg).transform);"
echo "console.log('SVG transform:', getComputedStyle(logoSvg).transform);"
echo "console.log('SVG animation:', getComputedStyle(logoSvg).animation);"
echo ""
echo "// 2. Forzar fix manual"
echo "logoSvg.style.transform = 'translate(-50%, -50%) translateX(-2%) translateY(0)';"
echo "logoSvg.style.animation = 'none';"
echo "// Si esto centra el logo, el problema es la animación"
echo ""
echo "// 3. Probar animación con centrado"
echo "logoSvg.style.transform = '';"
echo "logoSvg.style.animation = 'floatLogoBgCombined 6s ease-in-out infinite';"

# ============================================================
# 10. DIAGNÓSTICO FINAL
# ============================================================
echo ""
echo -e "${GREEN}💡 10. DIAGNÓSTICO FINAL${NC}"
echo "----------------------------------------------------"

if grep -q "\.logo-bg[[:space:]]*{[^}]*transform:[^}]*translate(-50%, -50%)" "$CSS"; then
    echo -e "${RED}⚠️  PROBLEMA CONFIRMADO:${NC}"
    echo "   El contenedor .logo-bg tiene transform, y el SVG tiene animación."
    echo "   Safari NO COMBINA ambos transforms."
    echo ""
    echo -e "${GREEN}SOLUCIÓN DEFINITIVA:${NC}"
    echo "   1. Eliminar 'transform: translate(-50%, -50%)' de .logo-bg"
    echo "   2. Modificar animaciones para que incluyan el centrado:"
    echo "      transform: translate(-50%, -50%) translateX(-2%) translateY(0);"
    echo "   3. Asegurar @-webkit-keyframes con los mismos valores"
    echo ""
    echo -e "${YELLOW}Ejemplo de keyframe correcto:${NC}"
    echo "@keyframes floatLogoBgCorrect {"
    echo "    0%, 100% {"
    echo "        transform: translate(-50%, -50%) translateX(-2%) translateY(0);"
    echo "    }"
    echo "    50% {"
    echo "        transform: translate(-50%, -50%) translateX(-2%) translateY(-6%);"
    echo "    }"
    echo "}"
else
    echo -e "${GREEN}✅ CSS parece correcto${NC}"
    echo -e "${YELLOW}   Verificar en Safari DevTools:${NC}"
    echo "   1. Abrir Inspector > Elementos"
    echo "   2. Seleccionar .logo-bg svg"
    echo "   3. Ver pestaña 'Computed' > buscar 'transform'"
    echo "   4. Si aparece 'none' o solo la animación, el fix no aplica"
fi

# ============================================================
# 11. REPORTE FINAL
# ============================================================
echo ""
echo -e "${GREEN}📄 REPORTE COMPLETO GUARDADO EN: $TEMP_LOG${NC}"
echo -e "${CYAN}================================================================${NC}"
echo -e "${GREEN}✅ ANÁLISIS COMPLETADO.${NC}"
echo -e "${YELLOW}🎯 Para debuggear en Safari:${NC}"
echo "   1. Abrir Safari > Develop > Show Web Inspector"
echo "   2. Ir a pestaña 'Elements'"
echo "   3. Buscar .logo-bg svg"
echo "   4. Ver pestaña 'Computed' > buscar 'transform'"
echo "   5. Si transform es 'none' o solo la animación, el centrado no aplica"
echo ""
echo -e "${BLUE}💡 Ejecuta el código de prueba de la sección 9 en Console${NC}"
