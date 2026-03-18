import io
import logging
import time
from typing import Optional
from datetime import datetime
import os
import random
from concurrent.futures import ThreadPoolExecutor, as_completed

import requests
import qrcode
from PIL import Image, ImageDraw

# --- CONFIGURACIÓN DE LLAVES ---
API_KEY_GEMINI = "AIzaSyB76nSoD4GG1YgPcJJ2RYFHnviO5IZakYo"
API_KEY_POLLINATIONS = "sk_t8TtwCpxVvwqLMZGwA22AICBSD1vfZHK"
DB_URL = "https://medilink-2026-default-rtdb.firebaseio.com/pedidos.json"

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class Configuracion:
    TAMAÑO_BASE = 1024
    TAMAÑO_QR = 350
    TIMEOUT_IA = 30
    INTENTOS_MAXIMOS = 8
    URL_BASE_FIREBASE = "https://medilink-2026-default-rtdb.firebaseio.com"

class GeneradorMarco:
    def __init__(self):
        self.key_gemini = API_KEY_GEMINI
        self.key_pol = API_KEY_POLLINATIONS

    def obtener_diseno_gemini(self, tematica: str) -> str:
        """Usa v1beta para máxima compatibilidad con llaves nuevas"""
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={self.key_gemini}"
        headers = {'Content-Type': 'application/json'}
        
        payload = {
            "contents": [{
                "parts": [{"text": f"Write a 10-word artistic image prompt for a square border frame about '{tematica}'. English only, no quotes, no conversational text."}]
            }],
            "generationConfig": {
                "temperature": 0.5,
                "maxOutputTokens": 50
            }
        }
        
        try:
            response = requests.post(url, json=payload, headers=headers, timeout=12)
            if response.status_code == 200:
                res_json = response.json()
                prompt = res_json['candidates'][0]['content']['parts'][0]['text'].strip()
                logger.info(f"✨ Gemini sugirió: {prompt}")
                return prompt
            else:
                logger.warning(f"⚠️ Gemini Falló ({response.status_code}). Usando tema original.")
        except Exception as e:
            logger.error(f"❌ Error Gemini: {e}")
        
        return tematica

    def generar_marco_diseno(self, tematica: str) -> Image.Image:
        prompt_pro = self.obtener_diseno_gemini(tematica)
        # Limpieza total: solo letras, números y guiones bajos
        prompt_limpio = "".join(c for c in prompt_pro if c.isalnum() or c == " ").strip().replace(" ", "_")
        
        for intento in range(1, Configuracion.INTENTOS_MAXIMOS + 1):
            logger.info(f"🎨 Intento {intento}/{Configuracion.INTENTOS_MAXIMOS}...")
            marco = self._intentar_descarga(prompt_limpio)
            if marco:
                return marco
            time.sleep(random.uniform(2, 4))
        
        return self._fallback_elegante(tematica)

    def _intentar_descarga(self, prompt: str) -> Optional[Image.Image]:
        """Petición Pro a Pollinations"""
        seed = random.randint(1, 999999)
        url = f"https://image.pollinations.ai/prompt/{prompt}_decorative_square_frame?width=1024&height=1024&nologo=true&seed={seed}"
        
        headers = {
            "Authorization": f"Bearer {self.key_pol}",
            "User-Agent": "Mozilla/5.0"
        }
        
        try:
            # Intentamos con la llave Pro
            r = requests.get(url, headers=headers, timeout=Configuracion.TIMEOUT_IA)
            if r.status_code == 200 and 'image' in r.headers.get('Content-Type', ''):
                return Image.open(io.BytesIO(r.content))
            
            # Si la llave falla por alguna razón (cuota/formato), intentamos público
            r_pub = requests.get(url, timeout=Configuracion.TIMEOUT_IA)
            if r_pub.status_code == 200:
                return Image.open(io.BytesIO(r_pub.content))
                
        except Exception as e:
            logger.debug(f"Fallo en descarga: {e}")
        return None

    def _fallback_elegante(self, tematica: str) -> Image.Image:
        logger.warning("🔨 Aplicando Marco de Emergencia")
        img = Image.new('RGBA', (1024, 1024), (25, 25, 25, 255))
        draw = ImageDraw.Draw(img)
        # Un borde dorado simple pero efectivo
        draw.rectangle([20, 20, 1004, 1004], outline=(212, 175, 55), width=10)
        draw.rectangle([45, 45, 979, 979], outline=(212, 175, 55, 100), width=2)
        return img

class GeneradorQR:
    @staticmethod
    def generar(url, color, tamaño):
        qr = qrcode.QRCode(box_size=10, border=2, error_correction=qrcode.constants.ERROR_CORRECT_H)
        qr.add_data(url or "https://medilink.com")
        qr.make(fit=True)
        img = qr.make_image(fill_color=color or "black", back_color="white").convert("RGBA")
        return img.resize((tamaño, tamaño), Image.Resampling.LANCZOS)

def procesar_pedido(id_p, info):
    logger.info(f"--- PROCESANDO PEDIDO: {id_p} ---")
    inicio = time.time()
    
    # Notificar inicio
    requests.patch(f"{Configuracion.URL_BASE_FIREBASE}/pedidos/{id_p}.json", json={"status": "processing"})
    
    try:
        gen_m = GeneradorMarco()
        marco = gen_m.generar_marco_diseno(info.get('tematica', 'abstract'))
        
        img_qr = GeneradorQR.generar(info.get('url_qr'), info.get('color_qr'), Configuracion.TAMAÑO_QR)
        
        # Superponer en el centro
        pos = (Configuracion.TAMAÑO_BASE - Configuracion.TAMAÑO_QR) // 2
        marco.paste(img_qr, (pos, pos), img_qr)
        
        os.makedirs("../public", exist_ok=True)
        nombre_archivo = f"resultado_{id_p}.png"
        path_final = os.path.join("../public", nombre_archivo)
        marco.save(path_final, "PNG")
        
        tiempo_total = time.time() - inicio
        requests.patch(f"{Configuracion.URL_BASE_FIREBASE}/pedidos/{id_p}.json", json={
            "status": "completed",
            "foto_url": nombre_archivo,
            "tiempo": round(tiempo_total, 2)
        })
        logger.info(f"✅ ÉXITO: Pedido {id_p} en {tiempo_total:.2f}s")
        
    except Exception as e:
        logger.error(f"❌ ERROR: {e}")
        requests.patch(f"{Configuracion.URL_BASE_FIREBASE}/pedidos/{id_p}.json", json={"status": "failed", "error": str(e)})

if __name__ == "__main__":
    print("🚀 MEDILINK IA-MARCOS v3.0 (READY)")
    while True:
        try:
            pedidos = requests.get(DB_URL).json()
            if pedidos:
                for id_p, info in pedidos.items():
                    if isinstance(info, dict) and info.get('status') == 'pending':
                        procesar_pedido(id_p, info)
        except:
            pass
        time.sleep(5)

