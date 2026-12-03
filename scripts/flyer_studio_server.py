"""
flyer_studio_server.py - Servidor local para Lifextreme Flyer Studio (puerto 8085)
Sirve los archivos estáticos de Lifextreme-Web-AI y expone POST /api/flyer-copy
usando Ollama local (si el modelo está instalado) con fallback automático a Groq LPU (.env).
"""
import os
import json
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from dotenv import load_dotenv

load_dotenv(override=True)


def generate_flyer_copy(idea: str, model: str = "qwen2.5:7b") -> dict:
    prompt = (
        f'Eres director creativo de Lifextreme Perú (turismo de aventura en Cusco y Perú). '
        f'Para esta campaña: "{idea}", responde ÚNICAMENTE en JSON válido con las claves exactas: '
        f'{{"badge":"...","title":"...","sub":"...","b1":"...","b2":"...","b3":"...","price":"...","cta":"..."}}. '
        f'Textos cortos, persuasivos, en español y listos para un flyer publicitario.'
    )

    # 1. Intentar Ollama local primero
    try:
        req = urllib.request.Request(
            "http://127.0.0.1:11434/api/generate",
            data=json.dumps({"model": model, "prompt": prompt, "stream": False, "format": "json"}).encode("utf-8"),
            headers={"Content-Type": "application/json"},
        )
        with urllib.request.urlopen(req, timeout=12) as resp:
            raw = json.loads(resp.read().decode("utf-8")).get("response", "{}")
            return {"ok": True, "source": f"ollama:{model}", "copy": json.loads(raw)}
    except Exception:
        pass

    # 2. Fallback automático a Groq Cloud LPU (.env)
    groq_key = (os.getenv("GROQ_API_KEY") or "").strip()
    groq_model = (os.getenv("GROQ_MODEL") or "openai/gpt-oss-120b").strip()
    if groq_key:
        for mdl in [groq_model, "llama-3.3-70b-versatile"]:
            try:
                payload = {
                    "model": mdl,
                    "messages": [
                        {"role": "system", "content": "Responde únicamente en JSON válido sin texto adicional."},
                        {"role": "user", "content": prompt},
                    ],
                    "temperature": 0.6,
                    "response_format": {"type": "json_object"},
                }
                req = urllib.request.Request(
                    "https://api.groq.com/openai/v1/chat/completions",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={
                        "Authorization": f"Bearer {groq_key}",
                        "Content-Type": "application/json",
                        "User-Agent": "Lifextreme-Flyer-Studio/1.0",
                    },
                )
                with urllib.request.urlopen(req, timeout=20) as resp:
                    data = json.loads(resp.read().decode("utf-8"))
                    content = data["choices"][0]["message"]["content"]
                    return {"ok": True, "source": f"groq:{mdl}", "copy": json.loads(content)}
            except Exception:
                continue

    return {"ok": False, "error": "No se pudo conectar ni a Ollama local ni a Groq."}


class FlyerStudioHandler(SimpleHTTPRequestHandler):
    def do_POST(self):
        if self.path == "/api/flyer-copy":
            length = int(self.headers.get("Content-Length", "0"))
            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            result = generate_flyer_copy(body.get("idea", ""), body.get("model", "qwen2.5:7b"))
            out = json.dumps(result, ensure_ascii=False).encode("utf-8")
            self.send_response(200 if result.get("ok") else 502)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(out)))
            self.end_headers()
            self.wfile.write(out)
            return
        self.send_response(404)
        self.end_headers()


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8085), FlyerStudioHandler)
    print("Lifextreme Flyer Studio running on http://127.0.0.1:8085/flyer-studio-lifextreme.html", flush=True)
    server.serve_forever()
