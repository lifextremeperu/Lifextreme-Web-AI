"""
Taller Práctico Full Day de Claude en Cusco (19 de diciembre)
-------------------------------------------------------------
Generador de vista previa, reporte interactivo de 20 agencias de viajes en Cusco
con vacantes activas (marketing, ventas, comercial, cotizaciones, reservas,
operaciones) y orquestador de envío vía Resend con:
  - 4 flyers incrustados inline (CID) visibles al abrir el correo
  - Programa PDF de 30 páginas adjunto directamente + botón de descarga
  - Personalización 1-a-1 basada en la vacante activa de cada agencia

Uso:
  python scripts/enviar_taller_claude_20_agencias.py --dry-run
  python scripts/enviar_taller_claude_20_agencias.py --test-email tu@correo.com
  python scripts/enviar_taller_claude_20_agencias.py --send-all
"""

import argparse
import base64
import csv
import html
import json
import os
import random
import sys
import time
from datetime import datetime
import httpx
from dotenv import load_dotenv

sys.stdout.reconfigure(line_buffering=True)
load_dotenv()

JSON_PATH = os.path.join("reportes_b2b", "prospectos_taller_claude_20_cusco.json")
CSV_PATH = os.path.join("reportes_b2b", "prospectos_taller_claude_20_cusco.csv")
TEMPLATE_PATH = os.path.join("reportes_b2b", "email_taller_claude_agencias_cusco.html")
PREVIEW_PATH = os.path.join("reportes_b2b", "preview_email_taller_claude_cusco.html")
REPORT_PATH = os.path.join("reportes_b2b", "reporte_20_agencias_taller_claude_cusco.html")
ASSETS_DIR = os.path.join("reportes_b2b", "assets", "taller_claude_cusco")
LOG_PATH = os.path.join("reportes_b2b", "envios_taller_claude_20_log.json")

RESEND_API_KEY = os.getenv("RESEND_API_KEY", "")
FROM_EMAIL = os.getenv("RESEND_FROM", "Engelberth Egoavil · Lifextreme Cusco <contacto@lifextreme.com.pe>")
REPLY_TO = os.getenv("ZOHO_USER", "contacto@lifextreme.com.pe")
PUBLIC_BASE_URL = os.getenv("LIFEXTREME_PUBLIC_URL", "https://www.lifextreme.com.pe").rstrip("/")

FLYERS = [
    ("flyer_cowork", "flyer_claude_cowork.jpg"),
    ("flyer_design", "flyer_claude_design.jpg"),
    ("flyer_code", "flyer_claude_code.jpg"),
    ("flyer_orquestacion", "flyer_claude_orquestacion.jpg"),
]
PDF_FILENAME = "Programa_Taller_Claude_Desde_Cero_Cusco.pdf"


def load_prospects():
    with open(JSON_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def export_csv(prospects):
    fieldnames = [
        "id", "nombre", "ruc", "email", "web", "telefono", "rep_legal",
        "area_vacante", "urgencia_score", "senal_tipo", "senal_fuente",
        "senal_evidencia", "asunto_sugerido"
    ]
    with open(CSV_PATH, "w", encoding="utf-8-sig", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=fieldnames)
        writer.writeheader()
        for p in prospects:
            writer.writerow({k: p.get(k, "") for k in fieldnames})


def render_email_html(template_html, item, mode="cid"):
    """
    mode='local' -> usa rutas relativas assets/taller_claude_cusco/... para abrir en navegador
    mode='cid'   -> usa cid:flyer_... para incrustar las 4 imágenes directo en el correo
    mode='url'   -> usa URLs públicas en lifextreme.com.pe
    """
    saludo = f"Hola {item['saludo_nombre']} y equipo de {item['nombre']}:"
    if mode == "local":
        img_cowork = "assets/taller_claude_cusco/flyer_claude_cowork.jpg"
        img_design = "assets/taller_claude_cusco/flyer_claude_design.jpg"
        img_code = "assets/taller_claude_cusco/flyer_claude_code.jpg"
        img_orq = "assets/taller_claude_cusco/flyer_claude_orquestacion.jpg"
        pdf_url = f"assets/taller_claude_cusco/{PDF_FILENAME}"
    elif mode == "url":
        base = f"{PUBLIC_BASE_URL}/reportes_b2b/assets/taller_claude_cusco"
        img_cowork = f"{base}/flyer_claude_cowork.jpg"
        img_design = f"{base}/flyer_claude_design.jpg"
        img_code = f"{base}/flyer_claude_code.jpg"
        img_orq = f"{base}/flyer_claude_orquestacion.jpg"
        pdf_url = f"{base}/{PDF_FILENAME}"
    else:
        img_cowork = "cid:flyer_cowork"
        img_design = "cid:flyer_design"
        img_code = "cid:flyer_code"
        img_orq = "cid:flyer_orquestacion"
        pdf_url = f"{PUBLIC_BASE_URL}/reportes_b2b/assets/taller_claude_cusco/{PDF_FILENAME}"

    return (
        template_html
        .replace("{{SALUDO_AGENCIA}}", html.escape(saludo))
        .replace("{{GANCHO_PERSONALIZADO}}", html.escape(item["gancho_personalizado"]))
        .replace("{{NOMBRE_AGENCIA}}", html.escape(item["nombre"]))
        .replace("{{EMAIL_AGENCIA}}", html.escape(item["email"]))
        .replace("{{IMG_COWORK}}", img_cowork)
        .replace("{{IMG_DESIGN}}", img_design)
        .replace("{{IMG_CODE}}", img_code)
        .replace("{{IMG_ORQUESTACION}}", img_orq)
        .replace("{{PDF_URL}}", pdf_url)
    )


def render_plain_text(item):
    return (
        f"Hola {item['saludo_nombre']} y equipo de {item['nombre']},\n\n"
        f"{item['gancho_personalizado']}\n\n"
        f"¿Sigues haciendo todo a mano en tu trabajo o negocio mientras otros automatizan?\n"
        f"Únete al grupo: https://chat.whatsapp.com/JNiuWDQ1ROKEbBRV6mueqr\n\n"
        f"Este sábado 19 de diciembre llegamos a Cusco con el Taller Práctico Full Day de Claude "
        f"(desde cero y sin saber programar). En un solo día pasas de usar la IA como un simple chat "
        f"a configurar tu propio sistema de trabajo con Claude Cowork, Code y Design.\n\n"
        f"• Lugar: Cusco (Presencial)\n"
        f"• Fecha: Sábado 19 de diciembre | Full Day (9:00 a.m. a 5:00 p.m.)\n"
        f"• Inversión: S/. 159 por persona\n\n"
        f"¿Qué incluye tu entrada?\n"
        f"- Acceso a Claude Pro\n"
        f"- Asistente IA 24/7\n"
        f"- Instalación y configuración de herramientas Claude directo en tu PC o Laptop\n"
        f"- Coffee Break incluido\n\n"
        f"Trae tu laptop y sal con todo instalado, configurado y funcionando para tu negocio o trabajo.\n\n"
        f"Adjuntamos el Programa Oficial en PDF (30 páginas · 7 módulos prácticos).\n\n"
        f"Comenta 'CUSCO' respondiendo este correo o escríbenos al WhatsApp: 908397203 para separar tu cupo "
        f"con el 50% y el mismo día traes el 50% restante antes de que se agoten (cupo máximo 10 alumnos).\n\n"
        f"Síguenos en:\n"
        f"https://www.lifextreme.com.pe\n"
        f"https://www.cixlab.site\n"
    )


def build_attachments():
    attachments = []
    # 1. Programa PDF adjunto descargable
    pdf_path = os.path.join(ASSETS_DIR, PDF_FILENAME)
    with open(pdf_path, "rb") as f:
        attachments.append({
            "filename": PDF_FILENAME,
            "content": base64.b64encode(f.read()).decode("utf-8"),
            "content_type": "application/pdf",
        })
    # 2. Los 4 flyers visuales como adjuntos descargables (sin CID roto)
    for cid, fname in FLYERS:
        img_path = os.path.join(ASSETS_DIR, fname)
        with open(img_path, "rb") as f:
            attachments.append({
                "filename": fname,
                "content": base64.b64encode(f.read()).decode("utf-8"),
                "content_type": "image/jpeg",
            })
    return attachments


def generate_interactive_report(prospects):
    cards_html = []
    for p in prospects:
        plain_js = json.dumps(render_plain_text(p), ensure_ascii=False)
        subj_js = json.dumps(p["asunto_sugerido"], ensure_ascii=False)
        email_js = json.dumps(p["email"], ensure_ascii=False)
        cards_html.append(f"""
        <div class="card">
          <div class="card-top">
            <div>
              <span class="badge-id">#{p['id']:02d}</span>
              <span class="badge-area">{html.escape(p['area_vacante'])}</span>
              <span class="badge-score">Score {p['urgencia_score']}/100</span>
            </div>
            <div class="ruc">RUC {html.escape(p['ruc'])}</div>
          </div>
          <h3>{html.escape(p['nombre'])}</h3>
          <div class="meta">
            <span>📧 <strong>{html.escape(p['email'])}</strong></span>
            <span>🌐 <a href="{html.escape(p['web'])}" target="_blank">{html.escape(p['web'].replace('https://',''))}</a></span>
            <span>👤 {html.escape(p['rep_legal'])}</span>
          </div>
          <div class="signal">
            <strong>🎯 Señal activa ({html.escape(p['senal_fuente'])}):</strong><br/>
            {html.escape(p['senal_evidencia'])}
          </div>
          <div class="hook">
            <strong>✉️ Asunto:</strong> {html.escape(p['asunto_sugerido'])}<br/>
            <strong>💬 Gancho 1-a-1:</strong> {html.escape(p['gancho_personalizado'])}
          </div>
          <div class="actions">
            <button onclick='copyText({email_js}, this)'>Copiar Correo</button>
            <button onclick='copyText({subj_js}, this)'>Copiar Asunto</button>
            <button class="btn-primary" onclick='copyText({plain_js}, this)'>Copiar Texto Completo</button>
          </div>
        </div>
        """)

    report_html = f"""<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>20 Agencias de Viajes en Cusco Contratando · Campaña Taller Claude 19 Dic</title>
  <style>
    * {{ box-sizing: border-box; }}
    body {{ margin:0; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#0B0C10; color:#F3F4F6; line-height:1.5; }}
    .wrap {{ max-width:1180px; margin:0 auto; padding:28px 20px 60px; }}
    .hero {{ background:linear-gradient(135deg, #161822 0%, #271610 100%); border:1px solid #3C261B; border-radius:18px; padding:28px; margin-bottom:24px; }}
    .hero h1 {{ margin:0 0 8px; font-size:28px; color:#FFF; }}
    .hero p {{ margin:0 0 18px; color:#D1D5DB; font-size:15px; }}
    .hero-links {{ display:flex; flex-wrap:wrap; gap:10px; }}
    .hero-links a {{ display:inline-block; padding:10px 16px; border-radius:10px; text-decoration:none; font-weight:700; font-size:13.5px; }}
    .a-orange {{ background:#FF6B2B; color:#FFF; }}
    .a-white {{ background:#FFF; color:#111; }}
    .a-green {{ background:#1E7E46; color:#FFF; }}
    .a-dark {{ background:#1F2430; color:#E5E7EB; border:1px solid #343B4E; }}
    .flyers-strip {{ display:grid; grid-template-columns:repeat(4, 1fr); gap:14px; margin-bottom:26px; }}
    .flyers-strip img {{ width:100%; border-radius:12px; border:1px solid #3A251B; display:block; }}
    .grid {{ display:grid; grid-template-columns:repeat(auto-fill, minmax(520px, 1fr)); gap:16px; }}
    .card {{ background:#141720; border:1px solid #262B38; border-radius:14px; padding:18px 20px; }}
    .card-top {{ display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; gap:8px; flex-wrap:wrap; }}
    .badge-id {{ background:#262B38; color:#FFF; font-weight:800; font-size:11px; padding:3px 8px; border-radius:6px; }}
    .badge-area {{ background:#341E14; color:#FF8A54; border:1px solid #5B311E; font-weight:700; font-size:11px; padding:3px 9px; border-radius:999px; }}
    .badge-score {{ background:#132B1E; color:#4ADE80; font-weight:700; font-size:11px; padding:3px 8px; border-radius:999px; }}
    .ruc {{ font-size:12px; color:#9CA3AF; font-family:monospace; }}
    .card h3 {{ margin:0 0 8px; font-size:18px; color:#FFF; }}
    .meta {{ display:flex; flex-wrap:wrap; gap:12px; font-size:12.5px; color:#CBD5E1; margin-bottom:10px; }}
    .meta a {{ color:#FF8A54; text-decoration:none; }}
    .signal {{ background:#1B1F2C; border-left:3px solid #FF6B2B; padding:10px 12px; border-radius:8px; font-size:12.5px; color:#D1D5DB; margin-bottom:10px; }}
    .hook {{ background:#10131A; border:1px solid #232836; padding:10px 12px; border-radius:8px; font-size:12.5px; color:#E5E7EB; margin-bottom:12px; }}
    .actions {{ display:flex; gap:8px; flex-wrap:wrap; }}
    button {{ cursor:pointer; background:#232836; color:#F3F4F6; border:1px solid #363E52; border-radius:8px; padding:7px 12px; font-size:12px; font-weight:700; }}
    button:hover {{ background:#2E3548; }}
    .btn-primary {{ background:#FF6B2B; border-color:#FF6B2B; color:#FFF; }}
    .btn-primary:hover {{ background:#E85A1E; }}
    @media (max-width:768px) {{ .flyers-strip {{ grid-template-columns:repeat(2, 1fr); }} .grid {{ grid-template-columns:1fr; }} }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="hero">
      <h1>🎯 20 Agencias de Viajes en Cusco Contratando · Taller Full Day de Claude (19 Dic)</h1>
      <p>Base verificada 100% Cusco (RUC 20 + correo corporativo + vacantes activas en Marketing, Ventas, Comercial, Cotizaciones, Reservas y Operaciones) lista para enviar la presentación HTML con los 4 flyers visibles y el Programa PDF de 30 páginas adjunto.</p>
      <div class="hero-links">
        <a class="a-orange" href="preview_email_taller_claude_cusco.html" target="_blank">👁️ Ver Vista Previa del Correo HTML</a>
        <a class="a-white" href="assets/taller_claude_cusco/{PDF_FILENAME}" target="_blank">📄 Abrir Programa Oficial PDF (30 págs)</a>
        <a class="a-green" href="https://chat.whatsapp.com/JNiuWDQ1ROKEbBRV6mueqr" target="_blank">💬 Grupo WhatsApp del Taller</a>
        <a class="a-dark" href="prospectos_taller_claude_20_cusco.csv" download>⬇️ Descargar CSV (20 Agencias)</a>
      </div>
    </div>

    <div class="flyers-strip">
      <img src="assets/taller_claude_cusco/flyer_claude_cowork.jpg" alt="Claude Cowork" />
      <img src="assets/taller_claude_cusco/flyer_claude_design.jpg" alt="Claude Design" />
      <img src="assets/taller_claude_cusco/flyer_claude_code.jpg" alt="Claude Code" />
      <img src="assets/taller_claude_cusco/flyer_claude_orquestacion.jpg" alt="Claude Orquestación" />
    </div>

    <div class="grid">
      {''.join(cards_html)}
    </div>
  </div>
  <script>
    function copyText(txt, btn) {{
      navigator.clipboard.writeText(txt).then(() => {{
        const orig = btn.innerText;
        btn.innerText = '✅ Copiado';
        setTimeout(() => btn.innerText = orig, 1500);
      }});
    }}
  </script>
</body>
</html>"""
    with open(REPORT_PATH, "w", encoding="utf-8") as f:
        f.write(report_html)


def send_via_resend(to_email, subject, html_body, plain_body, attachments):
    if not RESEND_API_KEY:
        raise RuntimeError("Falta RESEND_API_KEY en .env")
    payload = {
        "from": FROM_EMAIL,
        "to": [to_email],
        "reply_to": REPLY_TO,
        "subject": subject,
        "html": html_body,
        "text": plain_body,
        "attachments": attachments,
    }
    resp = httpx.post(
        "https://api.resend.com/emails",
        headers={"Authorization": f"Bearer {RESEND_API_KEY}", "Content-Type": "application/json"},
        json=payload,
        timeout=60.0,
    )
    if resp.status_code not in (200, 201):
        raise RuntimeError(f"Resend error {resp.status_code}: {resp.text}")
    return resp.json()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--dry-run", action="store_true", help="Genera preview, reporte y valida adjuntos sin enviar correos")
    parser.add_argument("--test-email", type=str, help="Envía 1 correo de prueba real a tu propio email")
    parser.add_argument("--send-all", action="store_true", help="Envía los 20 correos personalizados con retardos humanos")
    args = parser.parse_args()

    prospects = load_prospects()
    with open(TEMPLATE_PATH, "r", encoding="utf-8") as f:
        template_html = f.read()

    # Generar CSV, Preview local y Reporte interactivo
    export_csv(prospects)
    preview_html = render_email_html(template_html, prospects[0], mode="local")
    with open(PREVIEW_PATH, "w", encoding="utf-8") as f:
        f.write(preview_html)
    generate_interactive_report(prospects)

    attachments = build_attachments()
    total_b64_kb = sum(len(a["content"]) for a in attachments) / 1024
    print(f"[OK] 20 agencias cargadas desde {JSON_PATH}")
    print(f"[OK] CSV exportado: {CSV_PATH}")
    print(f"[OK] Preview HTML generado: {PREVIEW_PATH}")
    print(f"[OK] Reporte interactivo generado: {REPORT_PATH}")
    print(f"[OK] Adjuntos listos: {len(attachments)} archivos (1 PDF + 4 flyers CID, {total_b64_kb:.1f} KB base64)")

    if args.dry_run or (not args.test_email and not args.send_all):
        print("[DRY-RUN] Validación completa. Ningún correo fue enviado.")
        return

    if args.test_email:
        sample = prospects[0]
        html_body = render_email_html(template_html, sample, mode="cid")
        plain_body = render_plain_text(sample)
        res = send_via_resend(args.test_email, f"[PRUEBA] {sample['asunto_sugerido']}", html_body, plain_body, attachments)
        print(f"[TEST ENVIADO] {args.test_email} -> {res}")
        return

    if args.send_all:
        logs = []
        for idx, item in enumerate(prospects, 1):
            html_body = render_email_html(template_html, item, mode="cid")
            plain_body = render_plain_text(item)
            try:
                res = send_via_resend(item["email"], item["asunto_sugerido"], html_body, plain_body, attachments)
                print(f"[{idx:02d}/20] ENVIADO -> {item['nombre']} ({item['email']}) | ID: {res.get('id')}")
                logs.append({"id": item["id"], "nombre": item["nombre"], "email": item["email"], "status": "sent", "resend_id": res.get("id"), "ts": datetime.now().isoformat()})
            except Exception as e:
                print(f"[{idx:02d}/20] ERROR -> {item['nombre']} ({item['email']}): {e}")
                logs.append({"id": item["id"], "nombre": item["nombre"], "email": item["email"], "status": "error", "error": str(e), "ts": datetime.now().isoformat()})
            with open(LOG_PATH, "w", encoding="utf-8") as f:
                json.dump(logs, f, ensure_ascii=False, indent=2)
            if idx < len(prospects):
                delay = random.randint(45, 75)
                print(f"    Esperando {delay}s para el siguiente envío...")
                time.sleep(delay)


if __name__ == "__main__":
    main()
