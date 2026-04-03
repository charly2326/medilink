#!/bin/bash
echo -e "\n🔍 Verificando Viewport en index.html..."
grep "viewport" ../index.html | grep "user-scalable=yes"
if [ $? -eq 0 ]; then
    echo "✅ Viewport: CORRECTO (Permite zoom natural)"
else
    echo "❌ Viewport: INCORRECTO o no encontrado"
fi

echo -e "\n🎨 Verificando Parche en index-extracted.css..."
grep "overflow-x: hidden" ../css/index-extracted.css | tail -n 1
if [ $? -eq 0 ]; then
    echo "✅ CSS Fix: ENCONTRADO al final del archivo"
else
    echo "❌ CSS Fix: NO ENCONTRADO"
fi
