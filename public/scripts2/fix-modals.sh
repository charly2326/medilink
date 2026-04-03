#!/bin/bash

echo "🔧 CORRIGIENDO MODALES PARA MODALMANAGER"
echo "=========================================="

# Backup del HTML
cp ../index.html ../index.html.backup.$(date +%Y%m%d_%H%M%S)
echo "✅ Backup creado"

# 1. CORREGIR SEARCH MODAL (línea 8171)
echo ""
echo "1. Corrigiendo Search Modal..."
sed -i '8171s/class="search-modal"/class="modal search-modal"/' ../index.html
echo "   ✓ search-modal actualizado"

# 2. CORREGIR MESSAGES MODAL (línea 8422)
echo ""
echo "2. Corrigiendo Messages Modal..."
sed -i '8422s/class="messages-modal"/class="modal messages-modal"/' ../index.html
echo "   ✓ messages-modal actualizado"

# 3. CORREGIR PROFILE MODAL (línea 8496)
echo ""
echo "3. Corrigiendo Profile Modal..."
sed -i '8496s/class="profile-modal"/class="modal profile-modal"/' ../index.html
echo "   ✓ profile-modal actualizado"

# 4. CORREGIR FOLLOWING MODAL (línea 8744)
echo ""
echo "4. Corrigiendo Following Modal..."
sed -i '8744s/class="following-modal"/class="modal following-modal"/' ../index.html
echo "   ✓ following-modal actualizado"

# 5. CORREGIR REPORT SUCCESS MODAL (línea 9046)
echo ""
echo "5. Corrigiendo Report Success Modal..."
sed -i '9046s/class="report-success-modal"/class="modal report-success-modal"/' ../index.html
echo "   ✓ report-success-modal actualizado"

# 6. CORREGIR MODAL EN LÍNEA 8723 (modal sin ID)
echo ""
echo "6. Corrigiendo modal en línea 8723..."
sed -i '8723s/class="modal"/class="modal"/' ../index.html  # Ya tiene modal, verificando
echo "   ✓ línea 8723 ya tiene modal"

# 7. CORREGIR MODAL EN LÍNEA 8843
echo ""
echo "7. Corrigiendo modal en línea 8843..."
sed -i '8843s/class="modal"/class="modal"/' ../index.html  # Ya tiene modal
echo "   ✓ línea 8843 ya tiene modal"

# 8. CORREGIR MODAL EN LÍNEA 8946
echo ""
echo "8. Corrigiendo modal en línea 8946..."
sed -i '8946s/class="modal"/class="modal"/' ../index.html  # Ya tiene modal
echo "   ✓ línea 8946 ya tiene modal"

# 9. CORREGIR MODAL EN LÍNEA 8947 (pdf-modal-content)
echo ""
echo "9. Corrigiendo pdf modal..."
sed -i '8947s/class="modal-content pdf-modal-content"/class="modal-content pdf-modal-content"/' ../index.html
echo "   ✓ pdf-modal-content (este es contenido, no el modal principal)"

# 10. CORREGIR CHAT MODAL (línea 15947)
echo ""
echo "10. Corrigiendo Chat Modal..."
sed -i '15947s/class="chat-modal-container"/class="modal chat-modal-container"/' ../index.html
echo "   ✓ chat-modal-container actualizado"

echo ""
echo "✅ Correcciones completadas"
echo ""
echo "Verificando cambios..."
echo "========================="

# Verificar que los modales principales ahora tienen la clase 'modal'
echo "Modales principales corregidos:"
grep -n 'class="modal' ../index.html | grep -E "(search-modal|messages-modal|profile-modal|following-modal|report-success-modal|chat-modal-container)" | head -10

