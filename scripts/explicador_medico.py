from flask import Flask, request, jsonify
from flask_cors import CORS
import requests
import time
import base64
import threading

app = Flask(__name__)
CORS(app)

# ==========================================
# ⚙️ CONFIGURACIÓN Y LLAVES
# ==========================================

# ==========================================
# ⚙️ CONFIGURACIÓN: MEGA-ROTACIÓN (52 LLAVES)
# ==========================================
LLAVES_GEMINI = [
    "AIzaSyCI0RDGmqkoTmgEEaw_R1p9L_6zU712-iw", # Llave 1
    "AIzaSyB76nSoD4GG1YgPcJJ2RYFHnviO5IZakYo", # Llave 2
    "AIzaSyDWJV4sHiliDlw0kFBggkhfg9dNutuVkGE", # Llave 3
    "AIzaSyCYwVLTnXo_4Mkl37aLQNktxOttps945aE", # Llave 4
    "AIzaSyBcObDn9EmEFpa1yhwBmQC-QEsdGeR9Uio", # Llave 5
    "AIzaSyBfc45BKB-tc1pEQRleZrxMwy5aEDDDf7o", # Llave 6
    "AIzaSyDYs04eBVItcHxmhxdCMSi6oRW3DUrJtRM", # Llave 7
    "AIzaSyDC84yzOroPZVrJ2i5OTX1f7RwPBIbd0PE", # Llave 8
    "AIzaSyB-rRXUQKryBI21Tydq13lqQXACw_CzVqE", # Llave 9
    "AIzaSyB9ks6jm2yicA121N1aJ6H6WH9k73bVKKQ", # Llave 10
    "AIzaSyDfAHUBnNFc044AE0piZoac6E9Fj8hw5T8", # Llave 11
    "AIzaSyC6egcrpaRkWxf31UQNNj_XDyfURw7SY3Q", # Llave 12
    "AIzaSyDhtcMaVfFKyVxS40ue3MVn3L-qk1BzrYc", # Llave 13
    "AIzaSyA_qrwtt9iJh_4VkCC1reqaXiYyf10FxvI", # Llave 14
    "AIzaSyDYXHLwHm_VF0dhJp0SWD293Oa2zL9bj2Y", # Llave 15
    "AIzaSyDd0NBTORs95KwRlK5uxKYMaDjxL0KYe7w", # Llave 16
    "AIzaSyCxIFeYww5R7smjb3bgQhmVZBP6UEczgM0", # Llave 17
    "AIzaSyBNF8JJNo3chXLnoAKGo2GfgZmp-AbOBME", # Llave 18
    "AIzaSyBxVRyToaWZWsoQajEixTKLjj6IXUYtWFc", # Llave 19
    "AIzaSyAXqaV8CI8tJC89XmcBZFNkErdJ37OlTd8", # Llave 20
    "AIzaSyA-TNztTQx-f_JaOh4YMQWHSmMhXlUx_A0", # Llave 21
    "AIzaSyCLXUOdLRHQP7UouOYtCp2WVibC9rGHfTg", # Llave 22
    "AIzaSyCjZy10isB0lWStjomLiT5bdjknT2Svzzs", # Llave 23
    "AIzaSyDrmvKxWpZxBjVQyneaMIbRMg-t1AXDgCw", # Llave 24
    "AIzaSyAS2IpMdFM0DEbqEGPHonu-2Ey3F-3mVko", # Llave 25
    "AIzaSyDaNC1StVNTYUyL9CHP9ZjlArHnP6pzeF4", # Llave 26
    "AIzaSyAz-FjvS5PfVlyYTJ2rH_57X-EQiSy0C5o", # Llave 27
    "AIzaSyC-afs6SGmlAg5mvcXwjo0Xvbc9SnZ00ds", # Llave 28
    "AIzaSyBaY5Gc9GTmcqy5NZdjHJvG5XweuYtFi3Y", # Llave 29
    "AIzaSyCHjABtAMaSgcjfYukjoAR8WaDKlaXd_DQ", # Llave 30
    "AIzaSyDwjhi5Boc0Hiepnwff6dwZ3v1gQDLyeds", # Llave 31
    "AIzaSyCWEITXHXz2qpnQkQYcNlOMVCyWng3Q0GY", # Llave 32
    "AIzaSyC2aHNeuQETu1G0nft9zKxIaULIAly0PRs", # Llave 33
    "AIzaSyDiBeRy9xzqvvq3HfY6C3dMJFnD5l2tT5w", # Llave 34
    "AIzaSyAvaAPZcH4Ps-scCQRoG4VmCFv1bE9EJ4A", # Llave 35
    "AIzaSyDwhSipnUFJLXiwTu7FmnSpJh-WXC-Zroo", # Llave 36
    "AIzaSyAew6EUztcTBlHCbqUp0AyPF6ADKRkorx4", # Llave 37
    "AIzaSyDEb_0yMjjXag6vw9tJ4_leSNutWZoYfhc", # Llave 38
    "AIzaSyD9AEPFRB2NQ7sMdFq1C_q9G-cxanUUofs", # Llave 39
    "AIzaSyBsOrdroGrdkZHS4t6e9po5QG2gTHhVZ7w", # Llave 40
    "AIzaSyByJhHrxklFgpYNtSLzr2kZg42r7s4Ks7I", # Llave 41
    "AIzaSyAhbm_lWo1rSn_aJbc_A0934iAfaUDQoFU", # Llave 42
    "AIzaSyAtiSTk8kI5Ordrk7eX-8b89xlbHSa4l9Y", # Llave 43
    "AIzaSyArbno65T6eBSklzG9-_vkhDkVf1_e4Xws", # Llave 44
    "AIzaSyBP3HmfO67Cnhl3iO6u6gWlNkED07Ckplc", # Llave 45
    "AIzaSyC5UayDqA1W0Q8N8yRx6mz70tUYKKw30K0", # Llave 46
    "AIzaSyDxWaZ4uvRlwseeTgxHAXUOUcgZ1x9DXWg", # Llave 47
    "AIzaSyDM7Fn_FxELN_RxN18BoeMNwTXZW30ZsOI", # Llave 48
    "AIzaSyClODssVD4w061gwqKInScydWwgtjQjHvg", # Llave 49
    "AIzaSyDXANaxAZguGIIvQS_nj3PoF9hZe62bxBU", # Llave 50
    "AIzaSyAB5f5U67vG6rEH6MHgoZ25oGRTAkhTCkI", # Llave 51
    "AIzaSyDGfEEaORIhAAQmiwcY77hq6AGqq1fYd2E"  # Llave 52
]


# Motor de ultra-velocidad

# Endpoints de Firebase
BASE_DB_URL = "https://medilink-2026-default-rtdb.firebaseio.com/consultas"
FIREBASE_URL = f"{BASE_DB_URL}.json"

def registrar_log(mensaje):
    """Sistema de log con estampa de tiempo."""
    print(f"| {time.strftime('%H:%M:%S')} | {mensaje}")

# ==========================================
# 🧠 MOTORES DE INTELIGENCIA ARTIFICIAL
# ==========================================

def llamar_groq(consulta):
    """Motor de respaldo basado en Llama 3 (Solo texto)."""
    registrar_log("🤖 Gemini agotado. Usando Groq (Llama 3.3)...")
    url = "https://api.groq.com/openai/v1/chat/completions"
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {GROQ_KEY}"
    }
    payload = {
        "model": "llama-3.3-70b-versatile",
        "messages": [
            {"role": "system", "content": "Eres el experto médico de Medilink. Analiza la consulta y responde profesionalmente en Markdown. Si detectas urgencia física, usa ⚠️."},
            {"role": "user", "content": consulta}
        ],
        "temperature": 0.4
    }
    try:
        res = requests.post(url, json=payload, headers=headers, timeout=25)
        if res.status_code == 200:
            registrar_log("✅ Groq respondió con éxito.")
            return res.json()['choices'][0]['message']['content']
        registrar_log(f"❌ Groq falló: {res.status_code}")
        return None
    except Exception as e:
        registrar_log(f"🚨 Error de conexión en Groq: {e}")
        return None

def llamar_gemini(url, consulta, datos_multimedia=None, mime_type="image/jpeg"):
    """Motor principal multimodal (Imágenes/PDF/Audio)."""
    # Ajuste dinámico de prompt
    tipo_archivo = "archivo" if not datos_multimedia else mime_type
    prompt = (
        f"Actúa como el experto médico senior de Medilink. "
        f"Analiza técnicamente la consulta y el {tipo_archivo} adjunto: {consulta}. "
        f"Responde en Markdown estructurado. Advertencia de riesgo: ⚠️."
    )
    
    partes = [{"text": prompt}]
    if datos_multimedia:
        # Gemini acepta Base64 puro en inline_data
        partes.append({"inline_data": {"mime_type": mime_type, "data": datos_multimedia}})

    payload = {"contents": [{"parts": partes}]}
    return requests.post(url, json=payload, timeout=60)

def explicar_con_rotacion(consulta, multimedia=None, mime_type="image/jpeg"):
    """Lógica de orquestación: Intenta Gemini, si no, salta a Groq."""
    
    # 1. CICLO DE LLAVES GEMINI
    for i, key in enumerate(LLAVES_GEMINI):
        registrar_log(f"🔑 Probando Gemini (Llave {i+1})...")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={key}"

        try:
            res = llamar_gemini(url, consulta, multimedia, mime_type)
            if res.status_code == 200:
                res_json = res.json()
                if 'candidates' in res_json:
                    registrar_log(f"✨ Gemini {i+1} analizó la imagen/texto.")
                    return res_json['candidates'][0]['content']['parts'][0]['text'].strip()
            elif res.status_code == 429:
                registrar_log(f"⚠️ Llave {i+1} sin cuota.")
            else:
                registrar_log(f"❓ Gemini {i+1} devolvió código {res.status_code}")
        except Exception as e:
            registrar_log(f"🚨 Error crítico Gemini {i+1}: {e}")

    # 2. RESPALDO CON GROQ (Solo si Gemini falla)
    respuesta_groq = llamar_groq(consulta)
    if respuesta_groq:
        footer = "\n\n---\n*💡 Nota: Respondido por el motor de respaldo (Groq/Llama3).* "
        if multimedia:
            footer += "No pude ver la imagen, analicé solo el texto.*"
        return respuesta_groq + footer
    
    return None

# ==========================================
# 🕵️ VIGILANTE DE FIREBASE (SISTEMA ANTI-GHOST)
# ==========================================

def vigilante_firebase():
    """Vigila tareas y bloquea estados para evitar consumo infinito."""
    registrar_log("🛡️ Vigilante Híbrido v2.5 Iniciado (Modo Ahorro)")
    
    while True:
        try:
            response = requests.get(FIREBASE_URL)
            consultas = response.json()
            
            if consultas:
                for id_tarea, info in consultas.items():
                    if isinstance(info, dict) and info.get('status') == 'pending':
                        
                        # --- PASO 1: BLOQUEO INMEDIATO ---
                        # Evita que el próximo ciclo de 15 seg vuelva a intentar esta tarea
                        update_url = f"{BASE_DB_URL}/{id_tarea}.json"
                        requests.patch(update_url, json={"status": "processing"})
                        registrar_log(f"🔔 Tarea bloqueada para proceso: {id_tarea}")

                        # --- PASO 2: OBTENER DATOS ---
                        pregunta = info.get('texto_medico', 'Analizar adjunto')
                        multimedia = info.get('archivo_base64')
                        tipo = info.get('mime_type', 'image/jpeg')

                        # --- PASO 3: LLAMAR A LA IA ---
                        respuesta_final = explicar_con_rotacion(pregunta, multimedia, tipo)

                        # --- PASO 4: FINALIZAR TAREA ---
                        if respuesta_final:
                            requests.patch(update_url, json={
                                "respuesta": respuesta_final,
                                "status": "completed",
                                "archivo_base64": "" # Limpiar memoria de Firebase
                            })
                            registrar_log(f"✅ Tarea {id_tarea} guardada exitosamente.")
                        else:
                            requests.patch(update_url, json={
                                "respuesta": "⚠️ Fallo temporal en todos los motores médicos.",
                                "status": "error_exhausted"
                            })
                            registrar_log(f"❌ Tarea {id_tarea} marcada como error (Sin Cuota).")

        except Exception as e:
            registrar_log(f"🚨 Error en el ciclo del vigilante: {e}")
        
        # Aumentamos el tiempo a 15 segundos para no saturar el Galaxy A32
        time.sleep(15)

# ==========================================
# 🚀 SERVIDOR API
# ==========================================

@app.route('/medilink-api', methods=['POST'])
def api_directa():
    """Endpoint para llamadas directas desde la web sin pasar por Firebase."""
    data = request.json
    if not data: return jsonify({"error": "Payload vacío"}), 400
    
    resp = explicar_con_rotacion(
        data.get('pregunta'), 
        data.get('archivo'), 
        data.get('mime', 'image/jpeg')
    )
    return jsonify({
        "status": "success" if resp else "error",
        "respuesta": resp or "Capacidad agotada"
    })

if __name__ == '__main__':
    # Hilo secundario para no bloquear el servidor Flask
    threading.Thread(target=vigilante_firebase, daemon=True).start()
    
    registrar_log("🚀 CEREBRO MEDILINK HÍBRIDO v2.5 LISTO")
    # 0.0.0.0 permite que otros dispositivos en tu red (como tu PC) accedan al móvil
    app.run(host='0.0.0.0', port=5000, debug=False, threaded=True)

