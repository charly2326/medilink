import os
import re

def analizar_y_corregir_completo():
    base_dir = os.path.dirname(os.path.abspath(__file__))
    archivo = os.path.join(base_dir, "index.html")

    if not os.path.exists(archivo):
        print(f"❌ No se encontró el archivo en: {archivo}")
        return

    # Leer líneas
    with open(archivo, 'r', encoding='utf-8') as f:
        lineas = f.readlines()

    cambios_realizados = 0

    # ================= PATTERN MATCHES =================
    patrones = {
        # 1️⃣ openFileSelector: prevenir doble tap en móviles
        r"(const openFileSelector\s*=\s*\(.*\)\s*=>\s*{)": r"""let inputOpened = false;
\1
  if(inputOpened && /iPhone|iPad|iPod|Android|webOS|Mobile/i.test(navigator.userAgent)) return;
  inputOpened = true;
  setTimeout(() => { inputOpened = false; }, 1000);""",

        # 2️⃣ setTimeout de uploadFile: eliminar en móviles
        r"(uploadTimeout\s*=\s*setTimeout\(\s*\(\)\s*=>\s*{\s*uploadFile\(file\);)(.*)": r"if(!/iPhone|iPad|iPod|Android|webOS|Mobile/i.test(navigator.userAgent)) {\n\1\2",

        # 3️⃣ cierre de setTimeout condicional
        r"(}\s*,\s*1000\);)(?!\s*\n\s*})": r"\1\n}",

        # 4️⃣ pdfFile change: forzar uploadFile inmediatamente y agregar logs
        r"(pdfFile\.addEventListener\(\"change\", handleFileSelect\);)(.*)": r"""\1\2
pdfFile.addEventListener("change", (e)=>{
    console.log("📄 Archivo seleccionado:", pdfFile.files[0]?.name);
    handleFileSelect();
    const file = pdfFile.files[0];
    if(file){
        console.log("📤 Forzando uploadFile para móvil/PC:", file.name);
        uploadFile(file);
    }
});""",

        # 5️⃣ Agregar panel de debug en la página
        r"(<script type=\"module\">)": r"""\1

/* ===== PANEL DEBUG INTEGRADO ===== */
(function(){
if(window.__pdfUploadDebug) return;
window.__pdfUploadDebug = true;

const panel = document.createElement("div");
panel.style.cssText = `
position:fixed;
top:10px;
left:50%;
transform:translateX(-50%);
background:#111827;
color:#fff;
padding:12px;
border-radius:12px;
font-size:12px;
z-index:9999999;
max-width:95%;
max-height:60vh;
overflow:auto;
font-family:monospace;
`;
panel.innerHTML = "<b>PDF UPLOAD DEBUG</b><br><br>Esperando interacción...";
document.body.appendChild(panel);

function logDebug(msg){
    const time = new Date().toLocaleTimeString();
    panel.innerHTML += `<br>[${time}] ${msg}`;
    panel.scrollTop = panel.scrollHeight;
}

// Detectar selección de archivo
const pdfInput = document.getElementById("pdfFile");
if(pdfInput){
    pdfInput.addEventListener("change", (e)=>{
        const file = pdfInput.files[0];
        logDebug(`Archivo seleccionado: ${file?.name} (${(file?.size/1024/1024).toFixed(2)} MB)`);
    });
}

// Detectar clicks en browse / uploadBox
["browseBtn","uploadBox"].forEach(id=>{
    const el = document.getElementById(id);
    if(el){
        el.addEventListener("click", ()=>{
            logDebug(`Click detectado en: ${id}`);
        });
    }
});

// Detectar drag & drop
const uploadBox = document.getElementById("uploadBox");
if(uploadBox){
    uploadBox.addEventListener("dragover", e=>{
        e.preventDefault();
        logDebug("Drag over detectado");
    });
    uploadBox.addEventListener("drop", e=>{
        e.preventDefault();
        const file = e.dataTransfer.files[0];
        logDebug(`Drop detectado: ${file?.name}`);
    });
}

// Interceptar handleFileSelect para debug
if(typeof window.handleFileSelect === "function"){
    const originalHandle = window.handleFileSelect;
    window.handleFileSelect = function(...args){
        logDebug("handleFileSelect ejecutado");
        const file = pdfInput.files[0];
        if(file){
            logDebug(`Validando archivo: ${file.name} (${(file.size/1024/1024).toFixed(2)} MB)`);
        }
        return originalHandle.apply(this,args);
    }
}

// Interceptar uploadFile para debug paso a paso
if(typeof window.uploadFile === "function"){
    const originalUpload = window.uploadFile;
    window.uploadFile = async function(file){
        logDebug(`uploadFile iniciado: ${file.name}`);
        const start = Date.now();
        try{
            const result = await originalUpload.apply(this, arguments);
            const duration = ((Date.now()-start)/1000).toFixed(2);
            logDebug(`uploadFile completado en ${duration}s`);
            return result;
        }catch(err){
            logDebug(`⚠ Error en uploadFile: ${err.message || err}`);
            throw err;
        }
    }
}

// Interceptar postMessage
const originalPost = window.parent.postMessage;
window.parent.postMessage = function(msg, target){
    if(msg?.type?.includes("pdf-uploaded")){
        logDebug(`postMessage: pdf-uploaded -> URL: ${msg.pdfUrl}`);
    }else if(msg?.type==="close-uploader"){
        logDebug("postMessage: close-uploader enviado");
    }
    return originalPost.apply(this, arguments);
};

console.log("📱 PDF Upload Debug activo");
})();"""
    }

    # =================== APLICAR CAMBIOS ===================
    for i, linea in enumerate(lineas):
        for pat, repl in patrones.items():
            if re.search(pat, linea):
                lineas[i] = re.sub(pat, repl, linea)
                cambios_realizados += 1

    # Guardar cambios
    with open(archivo, 'w', encoding='utf-8') as f:
        f.writelines(lineas)

    print(f"✅ Análisis y corrección completados. Se realizaron {cambios_realizados} cambios.")

if __name__ == "__main__":
    analizar_y_corregir_completo()

