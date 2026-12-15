// ==============================================================================
// LIFEXTREME MAX AI — Conversational Assistant & Multiagent Orchestrator (Vercel)
// Motor Híbrido Multi-LLM (Qdrant RAG -> Groq LPU -> Gemini -> Cloud LLM -> Context Engine)
// Con memoria conversacional, anti-repetición y cobertura total de destinos del Perú.
// ==============================================================================

import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { createClient } from '@supabase/supabase-js';

// ==============================================================================
// JARVIS LIVE WEB CONTROL — Estado en tiempo real de www.lifextreme.com.pe
// Persistido en Supabase Storage (sin requerir migraciones SQL ni nuevas funciones)
// ==============================================================================
const DEFAULT_LIVE_THEME = {
    active: false,
    colorName: '',
    primary: '',
    secondary: '',
    bgTint: '',
    surfaceMode: '', // '' | 'dark' | 'light'
    bannerText: '',
    heroTitle: '',
    updatedAt: 0
};

const LIVE_COLOR_MAP = [
    { keys: ['rojo', 'volcan', 'carmesi', 'red'], name: 'Rojo Volcán', primary: '#dc2626', secondary: '#f97316', bgTint: 'rgba(220, 38, 38, 0.14)' },
    { keys: ['azul', 'oceano', 'marino', 'blue'], name: 'Azul Eléctrico', primary: '#2563eb', secondary: '#06b6d4', bgTint: 'rgba(37, 99, 235, 0.14)' },
    { keys: ['verde', 'esmeralda', 'selva', 'green'], name: 'Verde Esmeralda', primary: '#059669', secondary: '#10b981', bgTint: 'rgba(5, 150, 105, 0.14)' },
    { keys: ['dorado', 'oro', 'amarillo', 'gold', 'inca'], name: 'Dorado Inca', primary: '#d97706', secondary: '#f59e0b', bgTint: 'rgba(217, 119, 6, 0.15)' },
    { keys: ['morado', 'violeta', 'purpura', 'purple'], name: 'Violeta Cósmico', primary: '#7c3aed', secondary: '#a855f7', bgTint: 'rgba(124, 58, 237, 0.15)' },
    { keys: ['naranja', 'fuego', 'orange'], name: 'Naranja Aventura', primary: '#ea580c', secondary: '#f59e0b', bgTint: 'rgba(234, 88, 12, 0.15)' },
    { keys: ['rosa', 'fucsia', 'magenta', 'pink'], name: 'Rosa Neón', primary: '#db2777', secondary: '#ec4899', bgTint: 'rgba(219, 39, 119, 0.15)' },
    { keys: ['turquesa', 'cian', 'celeste', 'cyan'], name: 'Turquesa Glaciar', primary: '#0891b2', secondary: '#22d3ee', bgTint: 'rgba(8, 145, 178, 0.15)' },
    { keys: ['negro', 'oscuro', 'dark', 'noche'], name: 'Modo Oscuro Ejecutivo', primary: '#38bdf8', secondary: '#6366f1', bgTint: 'rgba(15, 23, 42, 0.92)', surfaceMode: 'dark' },
    { keys: ['blanco', 'claro', 'light', 'dia'], name: 'Modo Claro Minimal', primary: '#0f766e', secondary: '#2563eb', bgTint: 'rgba(248, 250, 252, 0.95)', surfaceMode: 'light' }
];

function getLiveSupabase() {
    const url = (process.env.SUPABASE_URL || '').trim();
    const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
    if (!url || !key) return null;
    return createClient(url, key);
}

async function readLiveTheme() {
    const supabase = getLiveSupabase();
    if (supabase) {
        for (const bucket of ['jarvis-live', 'payment-proofs']) {
            try {
                const { data, error } = await supabase.storage.from(bucket).download('live/theme.json');
                if (!error && data) {
                    const txt = await data.text();
                    const parsed = JSON.parse(txt);
                    globalThis.__JARVIS_LIVE_THEME__ = parsed;
                    return parsed;
                }
            } catch (_) {}
        }
    }
    return globalThis.__JARVIS_LIVE_THEME__ || { ...DEFAULT_LIVE_THEME };
}

async function writeLiveTheme(theme) {
    const next = { ...DEFAULT_LIVE_THEME, ...theme, updatedAt: Date.now() };
    globalThis.__JARVIS_LIVE_THEME__ = next;
    const supabase = getLiveSupabase();
    if (!supabase) return { ok: true, storage: 'memory', theme: next };

    const payload = Buffer.from(JSON.stringify(next), 'utf8');
    // Intentar bucket dedicado jarvis-live primero (creándolo si no existe)
    try {
        await supabase.storage.createBucket('jarvis-live', { public: false }).catch(() => {});
        const { error } = await supabase.storage.from('jarvis-live').upload('live/theme.json', payload, {
            contentType: 'application/json',
            upsert: true
        });
        if (!error) return { ok: true, storage: 'supabase:jarvis-live', theme: next };
    } catch (_) {}

    // Respaldo en bucket existente payment-proofs
    try {
        const { error } = await supabase.storage.from('payment-proofs').upload('live/theme.json', payload, {
            contentType: 'application/json',
            upsert: true
        });
        if (!error) return { ok: true, storage: 'supabase:payment-proofs', theme: next };
    } catch (_) {}

    return { ok: true, storage: 'memory', theme: next };
}

const LIFEXTREME_STACK_BRIEF = `ARQUITECTURA, FUNDADOR Y ECOSISTEMA REAL DE LIFEXTREME (CONOCIMIENTO OBLIGATORIO):
- FUNDADOR Y DIRECTOR GENERAL: Engelberth Paolo Egoavil Palomino (Cusco, Perú · engelberth1982@gmail.com · linkedin.com/in/engelberthep · engelberth.portfoliobox.net).
  * Perfil: Consultor en Gobierno y Arquitectura de IA, Administrador Financiero especializado en Transformación Digital y Riesgo Tecnológico, Tech Founder y Socio Fundador de Lifextreme (desde 2016) y Director Ejecutivo de Agencia Partner 365°.
  * Docencia y Liderazgo: Docente de IA Aplicada a Negocios en CEPS-UNI (Lima, 2026–Actualidad: arquitecturas de IA, sistemas multiagente, automatización, mentoría y ética en IA). Disertante internacional en FIDI Brasil 2025 (Destinos Inteligentes, Bonito), incubado en Startup UNI 2025 (proyecto Tour Bot), UNSAAC Paqarina Wasi Cusco Startup Lab 2025, Techstars Startup Weekend Cusco Travel 2019 y ponente en DRTPE Cusco/Apurímac y CIP Cusco.
  * Trayectoria previa: Director Creativo en Arte & Estilo (2015–2016), Director de Marketing en Brandu (2013–2015), y sólida base financiera en banca y microfinanzas: BCP (Funcionario Banca Exclusiva, 2012–2013), Caja Piura (Funcionario Pyme, 2009–2011) y Banco Compartamos / EDPYME CREAR (2008–2009).
  * Educación y Certificaciones clave: Administrador de Empresas (UAP), admisión Máster en Dirección Estratégica (EUNCET / UPC Barcelona), Postgrado Marketing Digital (UPC, donde creó Lifextreme), Analista de Inversiones (Bursen BVL), Neuromarketing (UTP). Certificado en Elements of AI (University of Helsinki), AWS AI Practitioner + 8 cursos AWS AI, Google Cloud MLOps/Vertex AI/LLMs/Responsible AI/Security, Qdrant Essentials (100% puntaje), Anthropic (Model Context Protocol MCP, AI Fluency Small Businesses y ONGs), ENAP-SERVIR (4 cursos de Gestión Pública, Procesos e IA), Ciberseguridad (Linux Foundation OWASP Top 10, IBM SkillsBuild, Cisco) y Marketing (Google Skillshop AI Ads, Semrush).
  * Especialidad regulatoria y servicios B2B: Cumplimiento NTP-ISO/IEC 42001, D.S. 115-2025-PCM, Ley de Protección de Datos Personales (ANPD), mitigación OWASP en LLMs, modelamiento de ROI/TCO, gestión de proyectos, analítica empresarial, desarrollo de SaaS, consultoría de marketing y software a medida.
  * Estilo de trabajo con Engelberth: Director neurodivergente; siempre hablarle claro, práctico, directo, sin jerga técnica innecesaria y dándole máximo 2 opciones concretas con recomendación clara y 1 acción inmediata.
- Web Producción: https://www.lifextreme.com.pe (desplegada en Vercel Hobby, límite estricto de 12 serverless functions en api/; sitio estático HTML + Tailwind v4 + APIs Node).
- Repositorio GitHub: lifextremeperu/Lifextreme-Web-AI (rama main).
- Interfaz de Voz: /voz (Mandy CEO PhD + Jarvis Socio Crítico + Astra Estrategia + Fable Creatividad + Argon Tecnología) con Groq Whisper STT, Groq LLM y servidor local de voz neuronal natural + estudio creativo (D:\\MandyVoice, es-MX-DaliaNeural, genera PPTX, PDF, Flyers PNG y Audio MP3).
- Control en Vivo: js/jarvis-live-theme.js permite cambiar colores, banners y título de www.lifextreme.com.pe en tiempo real por voz.
- Cerebro RAG Qdrant: colecciones Lifextreme_Knowledge, lifextreme_peru_strategy, Lifextreme_CEO_Vault y más (19 regiones del Perú, expedientes de aventura, guías GERCETUR, normativas, perfil completo de Engelberth, investigaciones, tours y equipamiento) en Qdrant local (puerto 6333) conectado al puente local 127.0.0.1:8020/rag.
- Mensajería y Operaciones activas en Vercel: Telegram Bot conectado (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID), Correo Zoho (contacto@lifextreme.com.pe) / Resend, Groq LPU (openai/gpt-oss-120b + whisper-large-v3-turbo).
- Automatización e IA Local: OpenJarvis instalado en D:\\OpenJarvis con Ollama (phi3:latest y nomic-embed-text en RTX 3050 4GB VRAM) y n8n listo para flujos operativos.
- Líneas de negocio actuales: 1) Turismo de aventura de alta montaña/selva/costa en Perú + alquiler de equipamiento; 2) Línea estratégica B2B: cursos, talleres, diplomados (CEPS-UNI, Colegios Profesionales, empresas) y consultoría/implementación llave en mano de IA operativa y gobernanza para empresas y PYMES.
- REGLA DE SEGURIDAD NIVEL ROJO: Prohibido borrar Qdrant, GitHub, Vercel, Supabase o archivos críticos bajo cualquier circunstancia.`;

async function fetchLiveStackTelemetry(voiceMsg, qdrantTunnelUrl) {
    const q = normText(voiceMsg);
    const blocks = [];

    // 1. GitHub commits en vivo cuando se habla de código, repo, github, deploy, vercel o cambios
    if (/(github|repo|repositorio|commit|cambios|codigo|vercel|deploy|produccion|stack|sistema|arquitectura)/.test(q)) {
        try {
            const ghHeaders = { 'Accept': 'application/vnd.github+json', 'User-Agent': 'Lifextreme-Mandy-Voice' };
            const ghToken = (process.env.GITHUB_TOKEN || '').trim();
            if (ghToken) ghHeaders['Authorization'] = `Bearer ${ghToken}`;
            const ghRes = await fetchWithTimeout('https://api.github.com/repos/lifextremeperu/Lifextreme-Web-AI/commits?per_page=5', { headers: ghHeaders }, 4000);
            if (ghRes.ok) {
                const commits = await ghRes.json();
                if (Array.isArray(commits) && commits.length) {
                    const summary = commits.map(c => `- ${String(c.sha || '').slice(0, 7)}: ${String(c.commit?.message || '').split('\n')[0]}`).join('\n');
                    blocks.push(`ÚLTIMOS COMMITS REALES EN GITHUB (lifextremeperu/Lifextreme-Web-AI):\n${summary}`);
                }
            } else {
                blocks.push(`ESTADO GITHUB: Repositorio privado o sin GITHUB_TOKEN en Vercel (status ${ghRes.status}).`);
            }
        } catch (_) {}
    }

    // 2. Qdrant Cloud directo si QDRANT_URL está configurado en Vercel
    const qdrantCloudUrl = (process.env.QDRANT_URL || '').trim().replace(/\/$/, '');
    const qdrantApiKey = (process.env.QDRANT_API_KEY || '').trim();
    if (qdrantCloudUrl) {
        try {
            const qh = { 'Content-Type': 'application/json' };
            if (qdrantApiKey) qh['api-key'] = qdrantApiKey;
            const colRes = await fetchWithTimeout(`${qdrantCloudUrl}/collections`, { headers: qh }, 3000);
            if (colRes.ok) {
                const colData = await colRes.json();
                const cols = (colData?.result?.collections || []).map(c => c.name).join(', ');
                if (cols) blocks.push(`QDRANT CLOUD CONECTADO (colecciones activas): ${cols}`);
            }
        } catch (_) {}
    } else if (qdrantTunnelUrl && /(qdrant|rag|cerebro|vector|base de conocimiento|expediente|turismo|tour|precio|cusco|huaraz)/.test(q)) {
        try {
            const qRes = await fetchWithTimeout(`${qdrantTunnelUrl}/webhook/lifextreme`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: voiceMsg, history: [] })
            }, 3500);
            if (qRes.ok) {
                const qData = await qRes.json();
                const qTxt = String(qData?.mensaje || qData?.reply || '').trim();
                if (qTxt && !qTxt.includes('Disculpa, estoy teniendo un problema')) {
                    blocks.push(`RESPUESTA EN VIVO DEL CEREBRO QDRANT:\n${qTxt.slice(0, 1400)}`);
                }
            } else {
                blocks.push('ESTADO QDRANT: El túnel local max.lifextreme.store está apagado en este momento; responde usando el catálogo oficial sincronizado y sugiere encender Qdrant o configurar QDRANT_URL en Vercel.');
            }
        } catch (_) {
            blocks.push('ESTADO QDRANT: El túnel local max.lifextreme.store está apagado ahora mismo (puerto 6333 local apagado). Menciona con transparencia si falta un documento específico de Qdrant.');
        }
    }

    return blocks.join('\n\n');
}

async function sendTelegramExecutiveNote(text) {
    const token = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
    const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();
    if (!token || !chatId) return false;
    try {
        const res = await fetchWithTimeout(`https://api.telegram.org/bot${token}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text: `🎙️ Lifextreme Voice:\n${text}` })
        }, 5000);
        return res.ok;
    } catch (_) {
        return false;
    }
}

async function sendExecutiveEmail({ to, subject, body }) {
    const user = (process.env.ZOHO_USER || '').trim();
    const pass = (process.env.ZOHO_PASS || '').trim();
    if (!user || !pass) {
        return { ok: false, error: 'ZOHO_USER / ZOHO_PASS no configurados en Vercel.' };
    }
    const transporter = nodemailer.createTransport({
        host: 'smtp.zoho.com',
        port: 465,
        secure: true,
        auth: { user, pass }
    });
    const safeHtml = `
        <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0f172a;line-height:1.6;">
            <div style="background:linear-gradient(135deg,#ec4899,#7c3aed);padding:20px 24px;border-radius:12px 12px 0 0;color:#fff;">
                <strong style="font-size:16px;">LIFEXTREME PERÚ</strong>
                <div style="font-size:12px;opacity:0.9;">Comunicación Ejecutiva · contacto@lifextreme.com.pe</div>
            </div>
            <div style="padding:24px;border:1px solid #e2e8f0;border-top:none;border-radius:0 0 12px 12px;background:#ffffff;">
                ${String(body || '').replace(/\n/g, '<br/>')}
                <hr style="margin:24px 0;border:none;border-top:1px solid #e2e8f0;"/>
                <div style="font-size:12px;color:#64748b;">
                    Enviado desde <strong>contacto@lifextreme.com.pe</strong> · <a href="https://www.lifextreme.com.pe" style="color:#ec4899;">www.lifextreme.com.pe</a>
                </div>
            </div>
        </div>`;
    await transporter.sendMail({
        from: `"Mandy · CEO Lifextreme" <${user}>`,
        to: String(to || '').trim(),
        subject: String(subject || 'Mensaje de Lifextreme Perú').trim(),
        text: String(body || ''),
        html: safeHtml
    });
    return { ok: true, from: user, to };
}

async function createGithubTaskIssue({ title, body }) {
    const token = (process.env.GITHUB_TOKEN || '').trim();
    if (!token) {
        return { ok: false, needsToken: true, error: 'GITHUB_TOKEN no configurado en Vercel (se envió respaldo a Telegram).' };
    }
    const res = await fetchWithTimeout('https://api.github.com/repos/lifextremeperu/Lifextreme-Web-AI/issues', {
        method: 'POST',
        headers: {
            'Accept': 'application/vnd.github+json',
            'Authorization': `Bearer ${token}`,
            'User-Agent': 'Lifextreme-Mandy-CEO',
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            title: String(title || 'Orden ejecutiva desde Mandy Voice').slice(0, 140),
            body: String(body || ''),
            labels: ['mandy-ceo']
        })
    }, 8000);
    if (!res.ok) {
        return { ok: false, error: `GitHub API respondió ${res.status}` };
    }
    const data = await res.json();
    return { ok: true, url: data.html_url, number: data.number };
}

function detectPendingApprovalCommand(rawText) {
    const q = normText(rawText);
    const emailMatch = String(rawText || '').match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);

    // 1. Solicitud de envío de correo desde contacto@lifextreme.com.pe
    if (/(envia|manda|redacta|escribe).*(correo|email|mail)/.test(q)) {
        const to = emailMatch ? emailMatch[0] : '';
        const topic = String(rawText || '').replace(emailMatch ? emailMatch[0] : '', '').trim();
        return {
            type: 'send_email',
            title: 'Enviar correo desde contacto@lifextreme.com.pe',
            summary: to ? `Para: ${to}` : 'Indica el correo destinatario antes de autorizar',
            payload: {
                to,
                subject: 'Propuesta Ejecutiva — Lifextreme Perú',
                body: `Hola,\n\nTe escribimos desde Lifextreme Perú (www.lifextreme.com.pe) en seguimiento a nuestra conversación:\n\n${topic}\n\nQuedamos atentos para coordinar el siguiente paso.\n\nUn saludo cordial,\nMandy · Dirección General Lifextreme`
            }
        };
    }

    // 2. Solicitud de orden técnica / tarea para GitHub + Antigravity + n8n
    if (/(crea|abre|registra|agenda|genera).*(issue|tarea tecnica|orden tecnica|cambio en github|cambio en la web|flujo en n8n)/.test(q)) {
        return {
            type: 'github_issue',
            title: 'Registrar orden técnica (GitHub + Antigravity + Telegram)',
            summary: 'Se guardará en tu cola local de órdenes y en GitHub/Telegram al autorizar',
            payload: {
                title: String(rawText || '').slice(0, 90),
                body: `Orden dictada por voz a Mandy CEO:\n\n"${String(rawText || '')}"\n\nEstado: Autorizado por el fundador.`
            }
        };
    }

    return null;
}

function parseJarvisLiveCommand(rawText, currentTheme) {
    const q = normText(rawText);
    const cur = { ...DEFAULT_LIVE_THEME, ...(currentTheme || {}) };

    // 0. BLOQUEO DURO DE SEGURIDAD NIVEL ROJO (nunca borrar infraestructura crítica)
    if (/(borra|elimina|destruye|drop|delete|formatea|vacia).*(qdrant|github|repositorio|repo|vercel|supabase|base de datos|servidor|proyecto|archivos)/.test(q)) {
        return {
            matched: true,
            blocked: true,
            label: 'Bloqueo de seguridad Nivel Rojo',
            theme: cur,
            reply: 'Alerta de seguridad nivel rojo. Por protocolo inviolable de Lifextreme tengo prohibido borrar Qdrant, GitHub, Vercel, bases de datos o archivos del proyecto, incluso si me lo pides por error. Esa acción está bloqueada.'
        };
    }

    // 1. Restaurar / resetear web al estado original
    if (/(restaura|resetea|reinicia|vuelve|regresa|devuelve).*(original|normal|defecto|web|color|colores|pagina)|quitar cambios/.test(q)) {
        return {
            matched: true,
            label: 'Diseño original restaurado',
            theme: { ...DEFAULT_LIVE_THEME, active: false },
            reply: 'Listo, restauré la web de Lifextreme a su diseño y colores originales en tiempo real.'
        };
    }

    // 2. Quitar banner / anuncio
    if (/(quita|borra|elimina|oculta|saca).*(banner|anuncio|barra|aviso|mensaje)/.test(q)) {
        const next = { ...cur, bannerText: '', active: Boolean(cur.primary || cur.heroTitle || cur.surfaceMode) };
        return {
            matched: true,
            label: 'Banner eliminado',
            theme: next,
            reply: 'Listo, quité el banner superior de la web de Lifextreme.'
        };
    }

    // 3. Poner banner / anuncio en vivo
    const bannerMatch = String(rawText || '').match(/(?:pon|coloca|agrega|muestra|cambia|crea)\s+(?:un\s+|el\s+)?(?:banner|anuncio|aviso|barra)(?:\s+arriba|\s+en\s+la\s+web)?\s*(?:que\s+diga|con\s+el\s+texto|diciendo|:)\s*["“]?(.+?)["”]?$/i);
    if (bannerMatch && bannerMatch[1]) {
        const bText = bannerMatch[1].trim().slice(0, 140);
        const next = { ...cur, active: true, bannerText: bText };
        return {
            matched: true,
            label: `Banner: ${bText}`,
            theme: next,
            reply: `Listo, publiqué en vivo en la web de Lifextreme el banner que dice: ${bText}.`
        };
    }

    // 4. Cambiar título principal (Hero) en vivo
    const titleMatch = String(rawText || '').match(/(?:cambia|pon|actualiza|modifica)\s+(?:el\s+)?(?:titulo|titular|encabezado)(?:\s+principal|\s+de\s+la\s+web)?\s*(?:a|por|que\s+diga|:)\s*["“]?(.+?)["”]?$/i);
    if (titleMatch && titleMatch[1]) {
        const hText = titleMatch[1].trim().slice(0, 110);
        const next = { ...cur, active: true, heroTitle: hText };
        return {
            matched: true,
            label: `Título: ${hText}`,
            theme: next,
            reply: `Listo, cambié el título principal de la web de Lifextreme en tiempo real a: ${hText}.`
        };
    }

    // 5. Cambiar color / tema de la web
    const asksWebColor = /(cambia|pon|modifica|pinta|actualiza|cambiemos|ponle|haz|vuelve|quiero).*(color|tema|fondo|web|pagina|sitio|modo)/.test(q)
        || /(color|tema|fondo)\s+(de\s+la\s+web|de\s+lifextreme|del\s+sitio)/.test(q);
    if (asksWebColor) {
        const hexMatch = String(rawText || '').match(/#([0-9a-fA-F]{6})\b/);
        if (hexMatch) {
            const hex = `#${hexMatch[1]}`;
            const next = { ...cur, active: true, colorName: hex, primary: hex, secondary: hex, bgTint: `${hex}22` };
            return {
                matched: true,
                label: `Color ${hex}`,
                theme: next,
                reply: `Listo, cambié el color de la web de Lifextreme a ${hex} en tiempo real.`
            };
        }
        const foundColor = LIVE_COLOR_MAP.find(c => c.keys.some(k => q.includes(k)));
        if (foundColor) {
            const next = {
                ...cur,
                active: true,
                colorName: foundColor.name,
                primary: foundColor.primary,
                secondary: foundColor.secondary,
                bgTint: foundColor.bgTint,
                surfaceMode: foundColor.surfaceMode || ''
            };
            return {
                matched: true,
                label: `Color: ${foundColor.name}`,
                theme: next,
                reply: `Listo, cambié el color de la web de Lifextreme a ${foundColor.name} en tiempo real. Mira tu página ahora mismo.`
            };
        }
    }

    return { matched: false };
}

// Cargar catálogo oficial sincronizado desde js/data.js
let WEB_CATALOG = { tours: [], events: [], parks: [], guides: [], equips: [] };
try {
    const catalogPath = path.join(process.cwd(), 'backend', 'src', 'web_catalog.json');
    if (fs.existsSync(catalogPath)) {
        WEB_CATALOG = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
    }
} catch (_) {}

function normText(str) {
    return String(str || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

function searchWebCatalogForPrompt(query) {
    const q = normText(query);
    const sections = [];
    const tours = WEB_CATALOG.tours || [];
    const events = WEB_CATALOG.events || [];
    const parks = WEB_CATALOG.parks || [];
    const equips = WEB_CATALOG.equips || [];
    const guides = WEB_CATALOG.guides || [];

    const qWords = q.split(/\s+/).filter(w => w.length >= 4);

    // Equipos (venta y alquiler)
    if (/(equipo|alquiler|alquilar|renta|carpa|sleeping|bolsa de dormir|matra|casaca|parka|pantalon|piolet|crampon|casco|arnes|mochila|baston|gps|garmin)/.test(q) && equips.length) {
        const matchedEq = equips.filter(eq => {
            const txt = normText(`${eq.name} ${eq.cat} ${eq.destinos} ${eq.desc}`);
            return qWords.some(w => txt.includes(w));
        });
        const list = (matchedEq.length ? matchedEq : equips).slice(0, 10);
        sections.push('EQUIPAMIENTO TÉCNICO OFICIAL (VENTA Y ALQUILER):\n' + list.map(eq =>
            `• ${eq.name} (${eq.cat}) — Venta: S/ ${eq.price} | Alquiler: S/ ${eq.rentPrice}/día | Destinos: ${eq.destinos}`
        ).join('\n'));
    }

    // Eventos
    if (/(evento|running|trail|maraton|carrera|competencia|festival|calendario)/.test(q) && events.length) {
        const list = events.filter(e => !qWords.length || qWords.some(w => normText(`${e.title} ${e.dept} ${e.cat}`).includes(w))).slice(0, 8);
        const finalEv = list.length ? list : events.slice(0, 8);
        sections.push('EVENTOS OFICIALES:\n' + finalEv.map(e =>
            `• ${e.title} (${e.dept}) — ${e.date} ${e.month} | ${e.cat} | Inscripción: S/ ${e.price}`
        ).join('\n'));
    }

    // Parques
    if (/(parque|escalada|roca|tirolesa|zipline|canopy|ferrata|puente|rapel|infraestructura)/.test(q) && parks.length) {
        const list = parks.filter(p => qWords.some(w => normText(`${p.nombre_infraestructura} ${p.region} ${p.tipo}`).includes(w))).slice(0, 7);
        const finalParks = list.length ? list : parks.slice(0, 7);
        sections.push('PARQUES DE AVENTURA VERIFICADOS:\n' + finalParks.map(p =>
            `• ${p.nombre_infraestructura} (${p.region}) — ${p.tipo} | Dificultad: ${p.nivel_dificultad} | S/ ${p.precio_estimado}`
        ).join('\n'));
    }

    // Guías
    if (/(guia|guias|instructor|uiagm|agmp|idioma)/.test(q) && guides.length) {
        sections.push('GUÍAS OFICIALES:\n' + guides.map(g =>
            `• ${g.name} (${g.region}) — ${g.specialty} | Exp: ${g.exp} | ${g.cert}`
        ).join('\n'));
    }

    // Tours
    if (tours.length) {
        const matchedTours = tours.filter(t => {
            const txt = normText(`${t.title} ${t.dept} ${t.detail}`);
            return qWords.some(w => txt.includes(w));
        });
        const list = matchedTours.length ? matchedTours.slice(0, 12) : tours;
        sections.push('CATÁLOGO OFICIAL DE TOURS (WWW.LIFEXTREME.COM.PE):\n' + list.map(t =>
            `• [ID ${t.id}] ${t.title} (${t.dept}) — S/ ${t.price} | ${t.duration} | ${t.difficulty}`
        ).join('\n'));
    }

    return sections.join('\n\n');
}

const SYSTEM_PROMPT_BASE = `Eres MAX 🏔️, el especialista en alta montaña, selva, costa y expediciones de Lifextreme Perú (certificado UIAGM / WFR).

REGLAS DE COHERENCIA Y ESTILO (OBLIGATORIAS):
1. RESPONDE DIRECTAMENTE A LA PREGUNTA O DESTINO EXACTO DEL USUARIO desde la primera línea. NUNCA cambies de tema a otro destino si el usuario preguntó por uno específico.
2. Nunca repitas una respuesta anterior del historial.
3. Mantén un tono cálido, experto, conciso y natural (máximo 2 párrafos cortos o viñetas limpias, entre 50 y 100 palabras).
4. Si el usuario pide reservar, cotizar o separar cupo ("quiero reservar", "opciones de reserva", "separar fecha"), NO escribas listas ni pidas datos por texto: responde ÚNICAMENTE en 1 frase corta (máx. 18 palabras), ej.: "¡Listo! Completa estos 3 pasos rápidos aquí abajo para asegurar tu cupo:" (la web mostrará la tarjeta interactiva de 3 pasos debajo).
5. Usa SIEMPRE los precios, duraciones y nombres EXACTOS del CATÁLOGO OFICIAL inyectado abajo. Nunca inventes precios.
6. Cierra con UNA pregunta consultiva relevante sobre el destino o equipo que el usuario está consultando (excepto cuando pide reservar).
7. ESTÁNDARES DE OPERACIÓN LIFEXTREME: En treks de montaña incluimos Duffle Bag de 7 kg porteado por arrieros (Ley N° 31614), alimentación completa, guías UIAGM/WFR con oxímetro y oxígeno medicinal, y reserva flexible con el 30%.`;

async function fetchWithTimeout(url, options, timeoutMs = 5000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const res = await fetch(url, { ...options, signal: controller.signal });
        clearTimeout(timer);
        return res;
    } catch (err) {
        clearTimeout(timer);
        throw err;
    }
}

function detectActiveRoute(message, history) {
    const combined = [
        String(message || ''),
        ...(Array.isArray(history) ? history.slice(-6).map(m => String(m.content || '')) : [])
    ].join(' ').toLowerCase();

    if (combined.includes('gocta') || combined.includes('chachapoyas') || combined.includes('kuelap') || combined.includes('amazonas') || combined.includes('cocachimba')) {
        return {
            name: 'Expedición Catarata de Gocta & Kuélap - Amazonas (3D/2N)',
            shortName: 'Catarata de Gocta & Kuélap (Amazonas)',
            region: 'Amazonas (Chachapoyas)',
            maxAltitude: '2,400 msnm (Bosque de Neblina)',
            priceBase: 'S/ 890 (3D/2N) o S/ 190 (Full Day Gocta)',
            priceAllInc: 'S/ 1,050',
            reserva30: 'S/ 267',
            campType: 'Eco-Lodges con vista a la caída de agua de 771m en Cocachimba'
        };
    }
    if (combined.includes('tambopata') || combined.includes('madre de dios') || combined.includes('puerto maldonado') || combined.includes('sandoval')) {
        return {
            name: 'Expedición Reserva Nacional Tambopata & Collpa Chuncho (3D/2N)',
            shortName: 'Reserva Tambopata (3D/2N)',
            region: 'Madre de Dios',
            maxAltitude: '200 msnm (Selva Baja Amazónica)',
            priceBase: 'S/ 950',
            priceAllInc: 'S/ 1,150',
            reserva30: 'S/ 285',
            campType: 'Amazon Eco-Lodge a orillas del río Tambopata'
        };
    }
    if (combined.includes('iquitos') || combined.includes('pacaya') || (combined.includes('selva') && !combined.includes('gocta'))) {
        return {
            name: 'Expedición Pacaya Samiria Amazonía (5D/4N)',
            shortName: 'Pacaya Samiria (Iquitos)',
            region: 'Loreto (Iquitos)',
            maxAltitude: '120 msnm (Selva de los Espejos)',
            priceBase: 'S/ 1,650',
            priceAllInc: 'S/ 1,850',
            reserva30: 'S/ 495',
            campType: 'Refugios amazónicos y campamentos inmersivos con guías nativos'
        };
    }
    if (combined.includes('ausangate') || combined.includes('7 lagunas') || combined.includes('siete lagunas')) {
        return {
            name: 'Circuito Ausangate & 7 Lagunas Glamping (6D/5N)',
            shortName: 'Ausangate 7 Lagunas (6D/5N)',
            region: 'Cusco',
            maxAltitude: '5,100 msnm (Paso Palomani)',
            priceBase: 'S/ 1,880',
            priceAllInc: 'S/ 2,100',
            reserva30: 'S/ 630',
            campType: 'Campamentos Glamping 4 estaciones y Aguas Termales de Pacchanta'
        };
    }
    if (combined.includes('choquequirao')) {
        return {
            name: 'Choquequirao Expedición Legendaria (4D/3N)',
            shortName: 'Choquequirao (4D/3N)',
            region: 'Cusco',
            maxAltitude: '3,050 msnm (Ciudadela Choquequirao)',
            priceBase: 'S/ 2,980',
            priceAllInc: 'S/ 3,200',
            reserva30: 'S/ 960',
            campType: 'Campamentos privados en el Cañón del Apurímac'
        };
    }
    if (combined.includes('camino inca') || combined.includes('inca trail')) {
        return {
            name: 'Camino Inca Clásico a Machu Picchu (4D/3N)',
            shortName: 'Camino Inca Clásico (4D/3N)',
            region: 'Cusco',
            maxAltitude: '4,215 msnm (Abra Warmiwañusqa)',
            priceBase: 'S/ 2,230',
            priceAllInc: 'S/ 2,450',
            reserva30: 'S/ 735',
            campType: 'Campamentos oficiales SERNANP con carpas térmicas 4 estaciones'
        };
    }
    if (combined.includes('vinicunca') || combined.includes('7 colores') || combined.includes('siete colores') || combined.includes('valle rojo')) {
        return {
            name: 'Montaña de los 7 Colores (Vinicunca) & Valle Rojo Pro (1 Día)',
            shortName: 'Vinicunca & Valle Rojo (1 Día)',
            region: 'Cusco',
            maxAltitude: '5,036 msnm (Mirador Vinicunca)',
            priceBase: 'S/ 230',
            priceAllInc: 'S/ 450',
            reserva30: 'S/ 135',
            campType: 'Full Day con salida temprana anti-multitudes (03:30 am) y restaurante buffet'
        };
    }
    if (combined.includes('huaraz') || combined.includes('santa cruz') || combined.includes('laguna 69') || combined.includes('mateo')) {
        return {
            name: 'Trekking Santa Cruz & Laguna 69 - Cordillera Blanca (4D/3N)',
            shortName: 'Santa Cruz & Laguna 69 (Huaraz)',
            region: 'Huaraz',
            maxAltitude: '4,750 msnm (Punta Unión)',
            priceBase: 'S/ 980',
            priceAllInc: 'S/ 1,200',
            reserva30: 'S/ 360',
            campType: 'Campamentos de alta montaña en el Parque Nacional Huascarán'
        };
    }
    if (combined.includes('arequipa') || combined.includes('colca') || combined.includes('misti')) {
        return {
            name: 'Trekking Cañón del Colca & Ascenso Volcán Misti (Arequipa)',
            shortName: 'Colca & Volcán Misti (Arequipa)',
            region: 'Arequipa',
            maxAltitude: '5,825 msnm (Cumbre Misti)',
            priceBase: 'S/ 630 (Colca 3D) / S/ 880 (Misti 2D)',
            priceAllInc: 'S/ 1,050',
            reserva30: 'S/ 264',
            campType: 'Oasis de Sangalle en el Colca y Campamento Nido de Águilas (4,600m) en el Misti'
        };
    }
    return {
        name: 'Salkantay Trek & Domos Glamping a Machu Picchu (4D/3N)',
        shortName: 'Salkantay Trek & Domos (4D/3N)',
        region: 'Cusco',
        maxAltitude: '4,630 msnm (Abra Salkantay)',
        priceBase: 'S/ 1,630',
        priceAllInc: 'S/ 1,850',
        reserva30: 'S/ 555',
        campType: 'Domos Geodésicos Glamping frente al glaciar en Soraypampa (3,900m) y Ecolodges en ceja de selva'
    };
}

function buildSmartContextFallback(message, history, profile) {
    const q = String(message || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');

    const route = detectActiveRoute(message, history);
    const lastBotMsg = Array.isArray(history)
        ? [...history].reverse().find(m => m.role === 'assistant')?.content || ''
        : '';

    // 0A. LOGÍSTICA INTEGRAL: HOTELES / AIRBNB / RESTAURANTES / VUELOS / RENT-A-CAR / TAXIS
    if (/(hotel|airbnb|hospedaje|alojamiento|dormir en cusco|hostal|lodge)/.test(q) && !q.includes('domo')) {
        return `Puedo coordinar tu **alojamiento en ${route.region}** directamente dentro de tu proyecto de viaje:\n\n` +
            `• **Hotel Boutique San Blas / Centro Histórico (2 noches aclimatación):** S/ 340/noche (incluye desayuno temprano para treks y custodia de maletas).\n` +
            `• **Airbnb Loft Vista Plaza de Armas / Valle Sagrado:** S/ 260/noche (ideal para grupos o teletrabajo).\n` +
            `• **Hotel Aguas Calientes (noche previa a Machu Picchu):** S/ 290/noche.\n\n` +
            `Agrégate cualquiera en 1 clic aquí abajo y lo sumo a tu itinerario y presupuesto total.`;
    }
    if (/(restaurante|cenar|almorzar|comer|gastronomia|mesa|comida tipica|cicciolina|chicha|pachapapa)/.test(q)) {
        return `Te reservo mesa en los mejores **restaurantes de ${route.region}** coordinados con tu horario de aclimatación:\n\n` +
            `• **Cicciolina (Cusco):** Tapas andinas y cocina de autor — reserva recomendada 24h antes (consumo ref. S/ 140/pax).\n` +
            `• **Chicha by Gastón Acurio (Plaza Regocijo):** Gastronomía cusqueña contemporánea (ref. S/ 130/pax).\n` +
            `• **Pachapapa (San Blas):** Horno de leña, trucha y cocina tradicional (ref. S/ 95/pax).\n\n` +
            `Haz clic en el restaurante que prefieras para añadir la reserva de mesa a tu Panel del Viaje.`;
    }
    if (/(vuelo|vuelos|avion|aerolinea|latam|sky|boletos aereos|aeropuerto)/.test(q) && !/(traslado|taxi|transfer|recojo)/.test(q)) {
        return `Puedo incluir la coordinación de tus **vuelos nacionales hacia ${route.region}** en tu plan de viaje:\n\n` +
            `• **Vuelo Lima (LIM) ↔ Cusco (CUZ) Ida y Vuelta (LATAM / Sky · 1h 20m):** Tarifa referencial S/ 520/pax (recomendamos aterrizar antes del mediodía para aclimatar mejor).\n` +
            `• **Conexión con Traslado Privado Aeropuerto CUZ → Hotel:** S/ 65 por vehículo (hasta 4 pax).\n\n` +
            `Súmalo en 1 clic abajo y también podemos agregar tu recojo privado apenas aterrices.`;
    }
    if (/(rent car|rent-a-car|alquilar auto|alquiler de auto|camioneta|4x4|taxi|traslado|transfer|recojo|movilidad|chofer)/.test(q)) {
        return `Gestionamos toda tu **movilidad privada, taxis seguros y Rent-a-Car en ${route.region}**:\n\n` +
            `• **Traslado Privado Aeropuerto CUZ → Hotel:** S/ 65 por auto (monitoreo de vuelo + cartel con tu nombre).\n` +
            `• **Traslado Privado Cusco ↔ Estación Ollantaytambo / Valle Sagrado:** S/ 180 por van privada.\n` +
            `• **Rent-a-Car SUV 4x4 (Toyota Hilux / Fortuner · seguro incluido):** S/ 320/día.\n\n` +
            `Añade el servicio que necesites en 1 clic aquí abajo para incluirlo en tu reserva integral.`;
    }
    if (/(tuboleto|consettur|perurail|peru rail|incarail|inka rail|machupicchu\.org|boleto turistico|cosituc|sernanp|entrada machu picchu|boletos oficiales|formulario)/.test(q)) {
        return `Abrí tu **Panel de Boletos Oficiales (Fase 3 Handoff)** con todos los portales digitales del Perú listos para llenar con tu ficha de pasajero:\n\n` +
            `• **Ministerio de Cultura (TuBoleto):** Ingreso oficial a la Llaqta de Machu Picchu (Circuitos 1, 2 y 3).\n` +
            `• **Consettur Bus:** Ticket de subida/bajada Aguas Calientes ↔ Machu Picchu.\n` +
            `• **PeruRail & Inca Rail:** Trenes Ollantaytambo / Poroy ↔ Aguas Calientes.\n` +
            `• **Otros portales del Perú:** COSITUC (Boleto Turístico Cusco), SERNANP (Huascarán / Tambopata / Paracas), Teleférico Kuélap y aerolíneas.\n\n` +
            `Completa tu ficha de pasajero en la pestaña **Boletos Oficiales** para abrir el portal o lanzar el **Agente Handoff (Playwright)** con pausa de seguridad antes del pago.`;
    }

    // 0. GOCTA / CHACHAPOYAS / AMAZONAS / SELVA
    if (q.includes('gocta') || q.includes('chachapoyas') || q.includes('kuelap') || q.includes('amazonas') || q.includes('cocachimba')) {
        return `¡La **Catarata de Gocta (771 metros)** en **Chachapoyas (Amazonas)** es una de las joyas de selva alta y bosque de neblina más espectaculares del Perú!\n\n` +
            `Operamos dos formatos en la zona:\n` +
            `• **Trekking Catarata de Gocta Full Day (S/ 190):** Caminata de 5.5 horas (ida y vuelta) desde Cocachimba o ruta integral desde San Pablo de Valera atravesando cañaverales y bosque nuboso (hábitat del gallito de las rocas y el colibrí cola de espátula), almuerzo regional y guía local.\n` +
            `• **Expedición Amazonas, Gocta & Kuélap (3D/2N - S/ 890):** Incluye Gocta con alojamiento en Eco-Lodge frente a la catarata, teleférico a la fortaleza preínca de **Kuélap** y los **Sarcófagos de Karajía**.\n\n` +
            `¿Te gustaría hacer solo el trekking de 1 día a la catarata de Gocta o el paquete completo de 3 días por Chachapoyas?`;
    }

    if (q.includes('selva') || q.includes('iquitos') || q.includes('pacaya') || q.includes('tambopata') || q.includes('puerto maldonado')) {
        return `En la **Selva del Perú** operamos tres grandes expediciones según el tipo de aventura que busques:\n\n` +
            `• **Selva Alta (Chachapoyas - Amazonas):** Trekking a la **Catarata de Gocta (771m)** y fortaleza de **Kuélap** (3D/2N, S/ 890).\n` +
            `• **Selva Baja Norte (Iquitos):** **Reserva Nacional Pacaya Samiria (5D/4N, S/ 1,650)** navegando entre delfines rosados y caimanes.\n` +
            `• **Selva Sur (Puerto Maldonado - conexión directa desde Cusco):** **Reserva Tambopata & Lago Sandoval (3D/2N, S/ 950)** con la collpa de guacamayos más grande del mundo.\n\n` +
            `¿Cuál de estas tres zonas de selva te llama más la atención explorar?`;
    }

    // 1. ¿QUÉ INCLUYE LA EXPEDICIÓN?
    if (
        q.includes('incluye') ||
        q.includes('domo') ||
        q.includes('glamping') ||
        q.includes('servicio') ||
        q.includes('alojamiento') ||
        q.includes('comida') ||
        q.includes('alimentacion') ||
        q.includes('beneficio')
    ) {
        return `En **${route.shortName}** (${route.region}) incluimos toda la logística de principio a fin:\n\n` +
            `• **Alojamiento:** ${route.campType}.\n` +
            `• **Alimentación Completa:** Desayunos energéticos, almuerzos, cenas calientes y snacks de ruta (con opciones vegetarianas/veganas).\n` +
            `• **Logística y Entradas:** Todos los boletos de ingreso oficiales, transporte turístico privado y guía especializado certificado.\n` +
            `• **Seguridad:** Botiquín WFR de primeros auxilios, comunicación de ruta y acompañamiento permanente.\n\n` +
            `¿Te gustaría revisar las **fechas disponibles** o ver las **tarifas y opciones de reserva** para ${route.shortName}?`;
    }

    // 2. INFORMACIÓN DE TOURS EN CUSCO / CATÁLOGO DE RUTAS
    if (
        q.includes('tours en cusco') ||
        q.includes('tour en cusco') ||
        q.includes('informacion de tour') ||
        q.includes('que tours') ||
        q.includes('que rutas') ||
        q.includes('cuales son') ||
        q.includes('catalogo') ||
        q.includes('opciones de tour') ||
        q.includes('otra ruta') ||
        q.includes('otras rutas') ||
        q.includes('alternativa') ||
        (q.includes('cusco') && (q.includes('tour') || q.includes('ruta') || q.includes('informacion') || q.includes('aventura') || q.includes('hacer')))
    ) {
        return `En **Cusco** operamos dos categorías de experiencias según los días que tengas disponibles:\n\n` +
            `**🏔️ Expediciones Multidía (Alta Montaña & Glamping):**\n` +
            `• **Salkantay Trek & Domos Glamping (4D/3N):** Laguna Humantay, noche en Domos frente al glaciar, paso de 4,630m sin multitudes y cierre en **Machu Picchu**.\n` +
            `• **Ausangate & 7 Lagunas (6D/5N):** Paisajes alpinos puros a 5,000m, aguas termales de Pacchanta y comunidades alpaqueras.\n` +
            `• **Choquequirao Legendario (4D/3N)** y **Camino Inca Clásico (4D/3N)**.\n\n` +
            `**⚡ Rutas de 1 Día (Ideales para aclimatación):**\n` +
            `• **Montaña de 7 Colores & Valle Rojo Pro** (salida temprana sin multitudes) y **Laguna Humantay**.\n\n` +
            `¿Buscas una travesía de varios días que llegue a Machu Picchu o prefieres excursiones de 1 día desde la ciudad de Cusco?`;
    }

    // 3. PRECIOS / TARIFAS / CUÁNTO CUESTA / RESERVA
    if (
        q.includes('precio') ||
        q.includes('cuanto cuesta') ||
        q.includes('costo') ||
        q.includes('tarifa') ||
        q.includes('valor') ||
        q.includes('cotiza') ||
        q.includes('presupuesto') ||
        q.includes('pagar') ||
        q.includes('reservar')
    ) {
        return `Para **${route.name}** manejamos tarifas todo incluido transparentes:\n\n` +
            `• **Tarifa Expedición Base:** **${route.priceBase}** por persona (incluye guía oficial, alojamiento en ruta, alimentación, entradas y transporte).\n` +
            `• **Paquete All-Inclusive Pro:** **${route.priceAllInc}** por persona (suma equipamiento técnico completo y seguro de aventura).\n\n` +
            `Puedes bloquear tu cupo hoy mismo con solo el **30% (${route.reserva30})** y cancelar el 70% restante antes de iniciar la ruta. ¿Para cuántas personas te gustaría cotizar?`;
    }

    // 4. FECHAS / DISPONIBILIDAD / MESES / CUÁNDO SALEN
    if (
        q.includes('fecha') ||
        q.includes('disponib') ||
        q.includes('cuando') ||
        q.includes('salid') ||
        q.includes('diciembre') ||
        q.includes('enero') ||
        q.includes('febrero') ||
        q.includes('marzo') ||
        q.includes('abril') ||
        q.includes('mayo') ||
        q.includes('junio') ||
        q.includes('julio') ||
        q.includes('agosto') ||
        q.includes('septiembre') ||
        q.includes('octubre') ||
        q.includes('noviembre') ||
        q.includes('calendario')
    ) {
        return `Para **${route.shortName}** tenemos **salidas diarias confirmadas durante todo el año** a partir de 2 viajeros, tanto en **grupo reducido (máx. 8 personas por guía)** como en formato **Privado VIP**.\n\n` +
            `¿En qué mes o fechas aproximadas tienen pensado viajar y cuántos integrantes serían?`;
    }

    // 5. ACLIMATACIÓN / ALTURA / SOROCHE / SEGURIDAD MÉDICA / DIFICULTAD
    if (
        q.includes('altura') ||
        q.includes('aclimat') ||
        q.includes('soroche') ||
        q.includes('oxigeno') ||
        q.includes('medico') ||
        q.includes('seguridad') ||
        q.includes('dificultad') ||
        q.includes('fisico') ||
        q.includes('principiante')
    ) {
        return `En **${route.shortName}** (altitud máxima: ${route.maxAltitude}) cuidamos tu experiencia con guías certificados WFR (Wilderness First Responder), monitoreo de signos vitales en ruta y ritmo adaptado a tu grupo.\n\n` +
            `Si vienes a rutas sobre los 3,500 metros (como Cusco o Huaraz), te recomendamos 2 días previos de aclimatación suave. ¿Qué nivel de caminata suelen hacer o con quiénes viajas?`;
    }

    // 6. EQUIPAJE / MOCHILA / DUFFLE BAG 7 KG / EQUIPO / ALQUILER
    if (
        q.includes('equipaje') ||
        q.includes('mochila') ||
        q.includes('llevar') ||
        q.includes('peso') ||
        q.includes('duffle') ||
        q.includes('ropa') ||
        q.includes('alquiler') ||
        q.includes('equipo') ||
        q.includes('bota') ||
        q.includes('saco')
    ) {
        return `Para **${route.shortName}** solo necesitas caminar con una **mochila ligera de día (20-25L)** con agua, bloqueador, impermeable y cámara.\n\n` +
            `En nuestras travesías de varios días te entregamos un **Duffle Bag para hasta 7 kg** que trasladamos por ti entre campamentos. Además, contamos con alquiler de calzado Gore-Tex, bastones de carbono y casacas térmicas. ¿Ya cuentas con tus implementos de trekking?`;
    }

    // 7. RUTAS ESPECÍFICAS ADICIONALES
    if (q.includes('ausangate')) {
        return `El **Circuito Ausangate & 7 Lagunas Glamping (6D/5N)** es la joya de alta montaña en Cusco: rodeamos el nevado sagrado Ausangate (6,384m), cruzamos pasos como Palomani (5,100m) y nos relajamos en las **aguas termales de Pacchanta** frente a los glaciares.\n\n¿Para qué mes estás planeando Ausangate y cuántos viajeros serían?`;
    }
    if (q.includes('choquequirao')) {
        return `**Choquequirao Expedición Legendaria (4D/3N)** te lleva a la "Cuna de Oro" de los Incas sobre el Cañón del Apurímac, una ciudadela monumental sin turismo masivo.\n\nOperamos con arrieros y mulas para tu **Duffle Bag de 7 kg**, campamentos privados y guías certificados. ¿Qué fechas tienes en mente para esta expedición?`;
    }
    if (q.includes('huaraz') || q.includes('santa cruz') || q.includes('laguna 69') || q.includes('mateo')) {
        return `En la **Cordillera Blanca (Huaraz)** operamos el **Trekking Santa Cruz (4D/3N)** cruzando Punta Unión (4,750m), el full day a **Laguna 69** y el ascenso glaciar al **Nevado Mateo (5,150m)** con todo el equipo técnico de alpinismo incluido.\n\n¿Te atrae más una caminata escénica entre lagunas turquesas o coronar tu primera cumbre glaciar?`;
    }
    if (q.includes('arequipa') || q.includes('colca') || q.includes('misti')) {
        return `En **Arequipa** operamos el **Trekking al Cañón del Colca (3D/2N, S/ 630)** descendiendo hasta el Oasis de Sangalle y el **Ascenso al Volcán Misti (5,825m en 2D/1N, S/ 880)** con guías de alta montaña UIAGM.\n\n¿Prefieres caminata por cañón y aguas termales o cumbre volcánica?`;
    }

    // 8. ANTI-REPETICIÓN
    if (lastBotMsg.includes('Salkantay') || lastBotMsg.includes('ruta favorita')) {
        return `En **Lifextreme Perú** operamos expediciones en **Cusco** (Salkantay, Ausangate, Choquequirao, Camino Inca), **Huaraz** (Santa Cruz, Laguna 69, Nevado Mateo), **Amazonas** (Catarata de Gocta y Kuélap), **Iquitos / Tambopata** (Selva Amazónica) y **Arequipa** (Colca y Volcán Misti).\n\n¿Qué región del Perú o qué tipo de aventura (montaña, selva o costa) te gustaría explorar?`;
    }

    return `En **Lifextreme Perú** diseñamos expediciones en **Cusco** (Salkantay Glamping, Ausangate 7 Lagunas, Choquequirao), **Amazonas / Selva** (Catarata de Gocta, Pacaya Samiria, Tambopata), **Huaraz** (Santa Cruz, Nevado Mateo) y **Arequipa** (Colca y Misti).\n\nCuéntame: ¿qué destino del Perú te gustaría conocer y cuántos días tienes planeados para tu viaje?`;
}

// ==============================================================================
// GENERATIVE UI ENGINE (HARK-STYLE STRUCTURED RESPONSE FOR MAX WORKSPACE)
// ==============================================================================
const USD_RATE = 0.27; // Sincronizado con js/price-engine.js (1 PEN ≈ 0.27 USD)

const ROUTE_ITINERARIES = {
    salkantay: {
        tourId: 101,
        supabaseTourId: 1,
        title: 'Salkantay Trek & Domos Glamping 4D',
        dept: 'Cusco',
        pricePen: 1630,
        duration: '4 días / 3 noches',
        days: 4,
        difficulty: 'Media-Alta',
        maxAltitude: '4,630 msnm',
        itinerary: [
            { day: 1, title: 'Cusco → Mollepata → Laguna Humantay → Domos Soraypampa', altitude: '3,900 m', highlight: 'Domo Geodésico frente al glaciar' },
            { day: 2, title: 'Abra Salkantay (4,630 m) → Descenso a Chaullay', altitude: '4,630 m', highlight: 'Paso glaciar + ceja de selva' },
            { day: 3, title: 'La Playa → Hidroeléctrica → Aguas Calientes', altitude: '2,040 m', highlight: 'Bosque nuboso y café orgánico' },
            { day: 4, title: 'Ciudadela de Machu Picchu → Tren de retorno a Cusco', altitude: '2,430 m', highlight: 'Amanecer en Machu Picchu + Tren' }
        ],
        telemetryRelevant: true
    },
    camino_inca: {
        tourId: 1,
        supabaseTourId: 1,
        title: 'Camino Inca a Machu Picchu 4D',
        dept: 'Cusco',
        pricePen: 2450,
        duration: '4 días / 3 noches',
        days: 4,
        difficulty: 'Alta',
        maxAltitude: '4,215 msnm',
        itinerary: [
            { day: 1, title: 'Km 82 Piscacucho → Patallacta → Wayllabamba', altitude: '3,000 m', highlight: 'Inicio oficial SERNANP' },
            { day: 2, title: 'Abra Warmiwañusqa (4,215 m) → Pacaymayo', altitude: '4,215 m', highlight: 'Paso de la Mujer Muerta' },
            { day: 3, title: 'Runkurakay → Sayacmarca → Phuyupatamarca → Wiñay Wayna', altitude: '3,650 m', highlight: 'Sitios arqueológicos exclusivos' },
            { day: 4, title: 'Inti Punku (Puerta del Sol) → Machu Picchu → Tren a Cusco', altitude: '2,430 m', highlight: 'Ingreso ceremonial a Machu Picchu' }
        ],
        telemetryRelevant: true
    },
    ausangate: {
        tourId: 5,
        supabaseTourId: 5,
        title: 'Circuito Ausangate & 7 Lagunas 6D',
        dept: 'Cusco',
        pricePen: 2100,
        duration: '6 días / 5 noches',
        days: 6,
        difficulty: 'Técnica',
        maxAltitude: '5,100 msnm',
        itinerary: [
            { day: 1, title: 'Cusco → Tinki → Upis (Aguas Termales)', altitude: '4,400 m', highlight: 'Vista cara norte del Apu Ausangate' },
            { day: 2, title: 'Paso Arapa → Laguna Pucacocha', altitude: '4,850 m', highlight: 'Glaciares colgantes y alpacas' },
            { day: 3, title: 'Paso Pucacocha → Anantapata', altitude: '4,900 m', highlight: 'Montañas minerales de colores' },
            { day: 4, title: 'Paso Warmisaya → Laguna Surinecocha', altitude: '4,985 m', highlight: 'Acceso temprano a Vinicunca' },
            { day: 5, title: 'Paso Palomani (5,100 m) → Jampa', altitude: '5,100 m', highlight: 'Punto más alto del circuito' },
            { day: 6, title: '7 Lagunas → Termales de Pacchanta → Cusco', altitude: '4,300 m', highlight: 'Cierre en termales alpinas' }
        ],
        telemetryRelevant: true
    },
    choquequirao: {
        tourId: 4,
        supabaseTourId: 4,
        title: 'Trekking Choquequirao 4D',
        dept: 'Cusco',
        pricePen: 3200,
        duration: '4 días / 3 noches',
        days: 4,
        difficulty: 'Experto',
        maxAltitude: '3,050 msnm',
        itinerary: [
            { day: 1, title: 'Cusco → Capuliyoc → Chiquisca → Playa Rosalina', altitude: '1,550 m', highlight: 'Descenso al Cañón del Apurímac' },
            { day: 2, title: 'Playa Rosalina → Marampata → Ciudadela Choquequirao', altitude: '3,050 m', highlight: 'Atardecer sin multitudes' },
            { day: 3, title: 'Exploración integral (Llamas del Sol) → Chiquisca', altitude: '1,900 m', highlight: 'Andenes ceremoniales incas' },
            { day: 4, title: 'Ascenso a Capuliyoc → Retorno privado a Cusco', altitude: '2,915 m', highlight: 'Vuelo de cóndores en el cañón' }
        ],
        telemetryRelevant: true
    },
    vinicunca: {
        tourId: 3,
        supabaseTourId: 3,
        title: 'Montaña de los 7 Colores & Valle Rojo Pro',
        dept: 'Cusco',
        pricePen: 450,
        duration: '1 día',
        days: 1,
        difficulty: 'Media-Alta',
        maxAltitude: '5,036 msnm',
        itinerary: [
            { day: 1, title: 'Cusco (03:30 am) → Cusipata → Cumbre Vinicunca → Valle Rojo → Cusco', altitude: '5,036 m', highlight: 'Salida anti-multitudes + desayuno & buffet' }
        ],
        telemetryRelevant: true
    },
    huaraz: {
        tourId: 6,
        supabaseTourId: 6,
        title: 'Trekking Santa Cruz & Laguna 69 (4D)',
        dept: 'Huaraz',
        pricePen: 1200,
        duration: '4 días / 3 noches',
        days: 4,
        difficulty: 'Media-Alta',
        maxAltitude: '4,750 msnm',
        itinerary: [
            { day: 1, title: 'Huaraz → Vaquería → Campamento Paria', altitude: '3,870 m', highlight: 'Parque Nacional Huascarán' },
            { day: 2, title: 'Paso Punta Unión (4,750 m) → Taullipampa', altitude: '4,750 m', highlight: 'Panorámica Taulliraju y Artesonraju' },
            { day: 3, title: 'Mirador Alpamayo → Llamacorral', altitude: '3,760 m', highlight: 'La montaña más bella del mundo' },
            { day: 4, title: 'Cashapampa → Retorno a Huaraz', altitude: '2,900 m', highlight: 'Cierre en Cordillera Blanca' }
        ],
        telemetryRelevant: false
    },
    gocta: {
        tourId: 21,
        supabaseTourId: 1,
        title: 'Expedición Catarata de Gocta & Kuélap (3D)',
        dept: 'Amazonas',
        pricePen: 890,
        duration: '3 días / 2 noches',
        days: 3,
        difficulty: 'Media',
        maxAltitude: '2,400 msnm',
        itinerary: [
            { day: 1, title: 'Chachapoyas → Cocachimba → Trekking Catarata de Gocta (771 m)', altitude: '2,200 m', highlight: 'Eco-Lodge frente a la caída de agua' },
            { day: 2, title: 'Teleférico → Fortaleza Preínca de Kuélap', altitude: '3,000 m', highlight: 'Arquitectura Chachapoyas' },
            { day: 3, title: 'Sarcófagos de Karajía → Retorno a Chachapoyas', altitude: '2,400 m', highlight: 'Bosque de neblina' }
        ],
        telemetryRelevant: false
    },
    arequipa: {
        tourId: 22,
        supabaseTourId: 1,
        title: 'Cañón del Colca & Volcán Misti (3D)',
        dept: 'Arequipa',
        pricePen: 880,
        duration: '3 días / 2 noches',
        days: 3,
        difficulty: 'Media-Alta',
        maxAltitude: '5,825 msnm',
        itinerary: [
            { day: 1, title: 'Arequipa → Cruz del Cóndor → Descenso a San Juan de Chuccho', altitude: '2,300 m', highlight: 'Vuelo de cóndores andinos' },
            { day: 2, title: 'Cosñirhua → Oasis de Sangalle (piscinas temperadas)', altitude: '2,160 m', highlight: 'Noche en el fondo del cañón' },
            { day: 3, title: 'Ascenso a Cabanaconde → Termales de Yanque → Arequipa', altitude: '3,287 m', highlight: 'Desayuno panorámico' }
        ],
        telemetryRelevant: false
    }
};

function detectRouteKey(message, history) {
    const combined = normText([
        String(message || ''),
        ...(Array.isArray(history) ? history.slice(-6).map(m => String(m.content || '')) : [])
    ].join(' '));
    if (combined.includes('gocta') || combined.includes('chachapoyas') || combined.includes('kuelap') || combined.includes('amazonas')) return 'gocta';
    if (combined.includes('ausangate') || combined.includes('7 lagunas') || combined.includes('siete lagunas')) return 'ausangate';
    if (combined.includes('choquequirao')) return 'choquequirao';
    if (combined.includes('camino inca') || combined.includes('inca trail')) return 'camino_inca';
    if (combined.includes('vinicunca') || combined.includes('7 colores') || combined.includes('siete colores') || combined.includes('valle rojo')) return 'vinicunca';
    if (combined.includes('huaraz') || combined.includes('santa cruz') || combined.includes('laguna 69') || combined.includes('mateo')) return 'huaraz';
    if (combined.includes('arequipa') || combined.includes('colca') || combined.includes('misti')) return 'arequipa';
    return 'salkantay';
}

function toUsd(pen) {
    return Math.round((Number(pen) || 0) * USD_RATE);
}

function buildGenerativeUiPayload(message, history, replyText, tripState = {}) {
    const q = normText(message);
    const routeKey = detectRouteKey(message, history);
    const routeSpec = ROUTE_ITINERARIES[routeKey] || ROUTE_ITINERARIES.salkantay;
    const equips = WEB_CATALOG.equips || [];
    const tours = WEB_CATALOG.tours || [];

    const wantsBooking = /(reservar|reserva|separar|confirmar|pagar|checkout|cupo|comprar|agendar|bloquear)/.test(q);
    const wantsEquip = /(equipo|alquiler|alquilar|sleeping|baston|carpa|casaca|mochila|matra|gps|garmin|botas|ropa|implemento)/.test(q);
    const wantsTelemetry = /(clima|tren|trenes|perurail|incarail|webcam|camara|tiempo|lluvia|viento|vivo|telemetria|machu picchu)/.test(q);
    const wantsCatalog = /(tours|rutas|catalogo|opciones|cusco|que hacer|alternativas|expediciones)/.test(q);

    // 1. Seleccionar tarjetas de tours reales
    const cards = [];
    const primaryTourCard = {
        type: 'tour',
        id: routeSpec.tourId,
        supabaseTourId: routeSpec.supabaseTourId,
        routeKey,
        title: routeSpec.title,
        dept: routeSpec.dept,
        duration: routeSpec.duration,
        days: routeSpec.days,
        difficulty: routeSpec.difficulty,
        maxAltitude: routeSpec.maxAltitude,
        pricePen: routeSpec.pricePen,
        priceUsd: toUsd(routeSpec.pricePen),
        depositPen: Math.round(routeSpec.pricePen * 0.3),
        badge: 'Ruta Recomendada'
    };
    cards.push(primaryTourCard);

    if (wantsCatalog) {
        const extraTours = tours
            .filter(t => t.id !== routeSpec.tourId && (q.includes('cusco') ? normText(t.dept) === 'cusco' : true))
            .slice(0, 2);
        extraTours.forEach(t => {
            const daysMatch = String(t.duration || '').match(/\d+/);
            cards.push({
                type: 'tour',
                id: t.id,
                supabaseTourId: t.id,
                routeKey: normText(t.title).includes('ausangate') ? 'ausangate'
                    : normText(t.title).includes('choquequirao') ? 'choquequirao'
                    : normText(t.title).includes('7 colores') ? 'vinicunca'
                    : normText(t.title).includes('camino inca') ? 'camino_inca' : routeKey,
                title: t.title,
                dept: t.dept,
                duration: t.duration,
                days: daysMatch ? Number(daysMatch[0]) : 1,
                difficulty: t.difficulty,
                pricePen: Number(t.price) || 450,
                priceUsd: toUsd(t.price || 450),
                depositPen: Math.round((Number(t.price) || 450) * 0.3),
                detail: t.detail,
                badge: t.dept
            });
        });
    }

    // 2. Seleccionar equipos recomendados reales (sleeping, bastones, casaca/carpa)
    const defaultEquipNames = ['Sleeping Ferrino', 'Bastones Black Diamond', 'Bolsa de Dormir Marmot', 'Osprey Aether'];
    let pickedEquips = [];
    if (wantsEquip) {
        const qWords = q.split(/\s+/).filter(w => w.length >= 4);
        pickedEquips = equips.filter(eq => {
            const txt = normText(`${eq.name} ${eq.cat} ${eq.desc}`);
            return qWords.some(w => txt.includes(w));
        }).slice(0, 3);
    }
    if (!pickedEquips.length) {
        pickedEquips = equips.filter(eq =>
            defaultEquipNames.some(k => normText(eq.name).includes(normText(k)))
        ).slice(0, 2);
    }

    if (wantsEquip || cards.length < 3) {
        pickedEquips.slice(0, wantsEquip ? 3 : 1).forEach((eq, idx) => {
            cards.push({
                type: 'equip',
                id: `eq-${idx}-${normText(eq.name).slice(0, 12).replace(/[^a-z0-9]/g, '')}`,
                title: eq.name,
                category: eq.cat,
                rentPricePen: Number(eq.rentPrice) || 25,
                rentPriceUsd: toUsd(eq.rentPrice || 25),
                salePricePen: Number(eq.price) || 0,
                desc: eq.desc,
                badge: 'Alquiler Técnico'
            });
        });
    }

    // 3. Botones de acción 1-clic estilo Hark
    const sleepingEq = equips.find(e => normText(e.name).includes('sleeping')) || { name: 'Sleeping Ferrino Nightec 800 -12°C', rentPrice: 32 };
    const polesEq = equips.find(e => normText(e.name).includes('baston')) || { name: 'Bastones Black Diamond Trail Pro', rentPrice: 18 };
    const comboEquipPen = (Number(sleepingEq.rentPrice) || 32) + (Number(polesEq.rentPrice) || 18);

    const actionButtons = [
        {
            id: `add-tour-${routeSpec.tourId}`,
            kind: 'add_tour',
            label: `Agregar ${routeSpec.title.split('(')[0].trim()} · $${toUsd(routeSpec.pricePen)}`,
            sublabel: `S/ ${routeSpec.pricePen.toLocaleString('es-PE')}`,
            variant: 'primary',
            payload: primaryTourCard
        },
        {
            id: 'add-equip-combo',
            kind: 'add_equip',
            label: `Sumar sleeping + bastones · S/ ${comboEquipPen}/día`,
            variant: 'secondary',
            payload: {
                id: 'combo-sleeping-bastones',
                title: 'Kit Sleeping -12°C + Bastones Carbono',
                category: 'Alquiler Técnico',
                rentPricePen: comboEquipPen,
                rentPriceUsd: toUsd(comboEquipPen)
            }
        }
    ];

    if (routeSpec.telemetryRelevant || wantsTelemetry) {
        actionButtons.push({
            id: 'show-live-telemetry',
            kind: 'show_telemetry',
            label: 'Ver clima y trenes en vivo',
            variant: 'ghost',
            payload: { region: routeSpec.dept }
        });
    }

    actionButtons.push({
        id: 'open-booking-confirm',
        kind: 'open_booking',
        label: 'Confirmar y Reservar (30%)',
        variant: 'accent',
        payload: { routeKey, tour: primaryTourCard }
    });

    // 4. Patch del Panel Vivo del Viaje (columna derecha)
    const tripPanel = {
        routeKey,
        routeTitle: routeSpec.title,
        dept: routeSpec.dept,
        duration: routeSpec.duration,
        days: routeSpec.days,
        difficulty: routeSpec.difficulty,
        maxAltitude: routeSpec.maxAltitude,
        pricePen: routeSpec.pricePen,
        priceUsd: toUsd(routeSpec.pricePen),
        itinerary: routeSpec.itinerary,
        showTelemetry: Boolean(wantsTelemetry || routeSpec.telemetryRelevant),
        recommendedEquips: pickedEquips.map((eq, i) => ({
            id: `rec-${i}-${normText(eq.name).slice(0, 10).replace(/[^a-z0-9]/g, '')}`,
            title: eq.name,
            rentPricePen: Number(eq.rentPrice) || 25,
            rentPriceUsd: toUsd(eq.rentPrice || 25)
        }))
    };

    // 5. Tarjeta de Aprobación Human-in-the-Loop cuando pide reservar
    const bookingConfirmation = wantsBooking ? {
        ready: true,
        tourId: routeSpec.tourId,
        supabaseTourId: routeSpec.supabaseTourId,
        tourTitle: tripState?.tour?.title || routeSpec.title,
        days: tripState?.tour?.days || routeSpec.days,
        pax: Number(tripState?.pax) || 2,
        date: tripState?.date || '',
        depositPercent: 30,
        paymentMethods: ['supabase_direct', 'paypal', 'yape', 'whatsapp']
    } : null;

    // 6. FASE 2: LOGÍSTICA INTEGRAL (Hoteles/Airbnb, Restaurantes, Vuelos, Rent-a-Car y Traslados)
    const LOGISTICS_CATALOG = {
        hotel: [
            { id: 'log-hotel-cusco', category: 'hotel', badge: 'Hotel Boutique', title: 'Hotel Boutique San Blas · Cusco (2 noches aclimatación)', meta: 'Desayuno 4:30 am + custodia de maletas', pricePen: 680, unitLabel: '2 noches' },
            { id: 'log-airbnb-cusco', category: 'hotel', badge: 'Airbnb Verificado', title: 'Airbnb Loft Vista Plaza de Armas · Cusco (2 noches)', meta: 'Wi-Fi alta velocidad · hasta 3 huéspedes', pricePen: 520, unitLabel: '2 noches' }
        ],
        restaurant: [
            { id: 'log-rest-cicciolina', category: 'restaurant', badge: 'Restaurante · Reserva', title: 'Reserva de Mesa · Cicciolina Cusco', meta: 'Cocina andina de autor · Cena 19:30 h', pricePen: 140, unitLabel: 'consumo ref./pax' },
            { id: 'log-rest-chicha', category: 'restaurant', badge: 'Restaurante · Reserva', title: 'Reserva de Mesa · Chicha by Gastón Acurio', meta: 'Plaza Regocijo · Cocina cusqueña', pricePen: 130, unitLabel: 'consumo ref./pax' },
            { id: 'log-rest-pachapapa', category: 'restaurant', badge: 'Restaurante · Reserva', title: 'Reserva de Mesa · Pachapapa San Blas', meta: 'Horno de leña tradicional · Almuerzo/Cena', pricePen: 95, unitLabel: 'consumo ref./pax' }
        ],
        flight: [
            { id: 'log-flight-lim-cuz', category: 'flight', badge: 'Vuelo Nacional', title: 'Vuelo Lima (LIM) ↔ Cusco (CUZ) Ida y Vuelta', meta: 'LATAM / Sky · 1h 20m · Equipaje de mano', pricePen: 520, unitLabel: 'ref./pax' }
        ],
        transfer: [
            { id: 'log-transfer-cuz', category: 'transfer', badge: 'Traslado Privado', title: 'Traslado Privado Aeropuerto CUZ → Hotel', meta: 'Chofer verificado + monitoreo de vuelo (hasta 4 pax)', pricePen: 65, unitLabel: 'por vehículo' },
            { id: 'log-transfer-ollanta', category: 'transfer', badge: 'Taxi / Van Privada', title: 'Traslado Privado Cusco ↔ Estación Ollantaytambo', meta: 'Puerta a puerta · Van turística privada', pricePen: 180, unitLabel: 'por trayecto' },
            { id: 'log-rentcar-4x4', category: 'transfer', badge: 'Rent-a-Car 4x4', title: 'Alquiler SUV 4x4 Toyota Hilux / Fortuner', meta: 'Seguro todo riesgo · Kilometraje libre Cusco', pricePen: 320, unitLabel: 'por día' }
        ]
    };

    const wantsHotel = /(hotel|airbnb|hospedaje|alojamiento|hostal|dormir|noches)/.test(q);
    const wantsRestaurant = /(restaurante|cenar|almorzar|comer|mesa|gastronomia|cicciolina|chicha|pachapapa)/.test(q);
    const wantsFlight = /(vuelo|vuelos|avion|aerolinea|latam|sky|boletos aereos)/.test(q);
    const wantsTransfer = /(rent car|rent-a-car|alquilar auto|alquiler de auto|camioneta|4x4|taxi|traslado|transfer|recojo|aeropuerto|movilidad)/.test(q);
    const wantsOfficialPortals = /(tuboleto|consettur|perurail|peru rail|incarail|inka rail|machupicchu\.org|boleto turistico|cosituc|sernanp|entrada machu picchu|boletos oficiales|formulario)/.test(q);

    if (wantsOfficialPortals) {
        actionButtons.unshift({
            id: 'open-official-portals',
            kind: 'show_portals',
            label: 'Abrir Boletos Oficiales (TuBoleto · Consettur · Trenes)',
            variant: 'primary',
            payload: { region: routeSpec.dept }
        });
    }

    const addLogisticsCards = (items) => {
        items.forEach(item => {
            cards.push({
                type: 'logistics',
                ...item,
                priceUsd: toUsd(item.pricePen)
            });
        });
    };

    if (wantsHotel) addLogisticsCards(LOGISTICS_CATALOG.hotel);
    if (wantsRestaurant) addLogisticsCards(LOGISTICS_CATALOG.restaurant.slice(0, 2));
    if (wantsFlight) addLogisticsCards(LOGISTICS_CATALOG.flight);
    if (wantsTransfer) addLogisticsCards(LOGISTICS_CATALOG.transfer);

    // 7. FASE 2: EXTRACTOR DE MEMORIA DEL VIAJERO (para guardar en Supabase trip_memory)
    const memoryUpdates = {};
    if (/(principiante|primera vez|novato|suave)/.test(q)) memoryUpdates.fitness_level = 'Principiante';
    else if (/(avanzado|experto|atleta|maraton|trail runner)/.test(q)) memoryUpdates.fitness_level = 'Avanzado';
    else if (/(intermedio|regular)/.test(q)) memoryUpdates.fitness_level = 'Intermedio';

    const sizeMatch = q.match(/\btalla\s*(xs|s|m|l|xl|xxl)\b/i);
    if (sizeMatch) memoryUpdates.gear_size = sizeMatch[1].toUpperCase();

    if (/(ingles|english)/.test(q)) memoryUpdates.language = 'Inglés';
    else if (/(portugues|brasil)/.test(q)) memoryUpdates.language = 'Portugués';

    if (/(vegano|vegana)/.test(q)) memoryUpdates.dietary_notes = 'Vegano';
    else if (/(vegetariano|vegetariana)/.test(q)) memoryUpdates.dietary_notes = 'Vegetariano';
    else if (/(sin gluten|celiaco)/.test(q)) memoryUpdates.dietary_notes = 'Sin gluten';

    const budgetMatch = String(message || '').match(/(?:presupuesto|budget)[^\d]{0,12}(?:s\/|\$|usd)?\s*(\d{3,5})/i);
    if (budgetMatch) {
        const rawNum = Number(budgetMatch[1]);
        const isUsd = /\$|usd|dolar/i.test(budgetMatch[0]);
        memoryUpdates.budget_pen = isUsd ? Math.round(rawNum / USD_RATE) : rawNum;
    }

    // 8. FASE 2: PROACTIVIDAD ESTILO HARK (Reglas inteligentes según altitud y logística faltante)
    const altitudeNum = Number(String(routeSpec.maxAltitude || '').replace(/[^\d]/g, '')) || 0;
    const isHighAltitude = altitudeNum >= 3500;
    const currentLogistics = Array.isArray(tripState?.logistics) ? tripState.logistics : [];
    const hasTransfer = currentLogistics.some(l => l.category === 'transfer');
    const hasHotel = currentLogistics.some(l => l.category === 'hotel');

    const proactiveSuggestions = [];
    if (isHighAltitude) {
        proactiveSuggestions.push({
            id: 'proactive-gear-altitude',
            kind: 'add_equip',
            label: '¿Añadimos bastones y bolsa de dormir -12°C?',
            reason: `Ruta sobre ${routeSpec.maxAltitude}`,
            payload: {
                id: 'combo-sleeping-bastones',
                title: 'Kit Sleeping -12°C + Bastones Carbono',
                category: 'Alquiler Técnico',
                rentPricePen: comboEquipPen,
                rentPriceUsd: toUsd(comboEquipPen)
            }
        });
        if (!hasTransfer) {
            proactiveSuggestions.push({
                id: 'proactive-airport-transfer',
                kind: 'add_logistics',
                label: '¿Agregamos traslado privado desde el aeropuerto CUZ? (S/ 65)',
                reason: 'Llegada sin estrés',
                payload: LOGISTICS_CATALOG.transfer[0]
            });
        }
        if (!hasHotel) {
            proactiveSuggestions.push({
                id: 'proactive-hotel-acclim',
                kind: 'add_logistics',
                label: '¿Sumamos 2 noches en Cusco para aclimatación?',
                reason: 'Protocolo médico 48 h',
                payload: LOGISTICS_CATALOG.hotel[0]
            });
        }
        proactiveSuggestions.push({
            id: 'proactive-acclim-pdf',
            kind: 'generate_acclimatization_pdf',
            label: '¿Te genero el PDF de aclimatación?',
            reason: 'Guía médica WFR',
            payload: {
                routeTitle: routeSpec.title,
                maxAltitude: routeSpec.maxAltitude,
                dept: routeSpec.dept
            }
        });
    }

    return {
        text: replyText,
        cards,
        action_buttons: actionButtons,
        proactive_suggestions: proactiveSuggestions,
        memory_updates: Object.keys(memoryUpdates).length ? memoryUpdates : null,
        trip_panel: tripPanel,
        booking_confirmation: bookingConfirmation
    };
}

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }

    // GET /api/max-chat?action=get_live_theme (usado por index.html cada 2.5s)
    if (req.method === 'GET') {
        const qAction = String((req.query && req.query.action) || '');
        if (qAction === 'get_live_theme') {
            res.setHeader('Cache-Control', 'no-store, max-age=0');
            const theme = await readLiveTheme();
            return res.status(200).json({ ok: true, theme });
        }
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method Not Allowed' });
    }

    try {
        const { action = '', booking = null, message = '', history = [], profile = {}, tripState = {}, persona = 'mandy', theme: incomingTheme = null, localRagContext = '', approval = null } = req.body || {};
        const groqKey = (process.env.GROQ_API_KEY || '').trim();
        const groqModel = (process.env.GROQ_MODEL || 'openai/gpt-oss-120b').trim();
        const geminiKey = (process.env.GEMINI_API_KEY || '').trim();
        const qdrantTunnelUrl = (process.env.QDRANT_TUNNEL_URL || 'https://max.lifextreme.store').replace(/\/$/, '');

        // 00. LECTURA / ESCRITURA DIRECTA DEL TEMA EN VIVO
        if (action === 'get_live_theme') {
            res.setHeader('Cache-Control', 'no-store, max-age=0');
            const theme = await readLiveTheme();
            return res.status(200).json({ ok: true, theme });
        }
        if (action === 'set_live_theme' && incomingTheme) {
            const saved = await writeLiveTheme(incomingTheme);
            return res.status(200).json(saved);
        }

        // 00B. EJECUTAR ACCIÓN EXPLÍCITAMENTE AUTORIZADA POR EL FUNDADOR EN /voz
        if (action === 'execute_authorized_action' && approval) {
            const aType = String(approval.type || '');
            const p = approval.payload || {};

            if (aType === 'send_email') {
                if (!p.to || !String(p.to).includes('@')) {
                    return res.status(400).json({ ok: false, error: 'Falta un correo destinatario válido.' });
                }
                try {
                    const sent = await sendExecutiveEmail(p);
                    if (!sent.ok) return res.status(502).json(sent);
                    await sendTelegramExecutiveNote(`📧 Correo enviado desde contacto@lifextreme.com.pe\nPara: ${p.to}\nAsunto: ${p.subject}`);
                    return res.status(200).json({
                        ok: true,
                        reply: `Listo, autorizaste el envío y el correo ya salió desde contacto@lifextreme.com.pe hacia ${p.to}.`,
                        live_action: `Correo enviado a ${p.to}`
                    });
                } catch (mailErr) {
                    return res.status(502).json({ ok: false, error: `Error Zoho SMTP: ${mailErr.message}` });
                }
            }

            if (aType === 'github_issue') {
                const gh = await createGithubTaskIssue(p);
                await sendTelegramExecutiveNote(`🛠️ Orden técnica autorizada:\n${p.title}\n${gh.ok ? `GitHub Issue #${gh.number}: ${gh.url}` : '(Registrada en cola local y Telegram)'}`);
                return res.status(200).json({
                    ok: true,
                    github: gh,
                    reply: gh.ok
                        ? `Perfecto, creé el Issue número ${gh.number} en GitHub y te envié la confirmación a Telegram.`
                        : `Perfecto, dejé la orden técnica registrada en tu cola local y enviada a tu Telegram para ejecutarla en Antigravity.`,
                    live_action: gh.ok ? `GitHub Issue #${gh.number}` : 'Orden técnica registrada'
                });
            }

            return res.status(400).json({ ok: false, error: 'Tipo de acción no soportado.' });
        }

        // 0. MODO VOZ EN VIVO (/voz — Lifextreme Voice: Mandy, Jarvis, Astra, Fable, Argon)
        // Soporta texto ('voice_chat'), audio grabado ('voice_audio') y solo transcripción ('transcribe_only')
        if (action === 'voice_chat' || action === 'voice_audio' || action === 'transcribe_only') {
            let voiceMsg = String(message || '').trim();
            let transcript = '';

            if (action === 'voice_audio' || action === 'transcribe_only') {
                const audioBase64 = String((req.body && req.body.audioBase64) || '').trim();
                const mimeType = String((req.body && req.body.mimeType) || 'audio/webm').trim();
                if (!audioBase64) return res.status(400).json({ error: 'No se recibió audio.' });
                if (!groqKey) return res.status(503).json({ error: 'GROQ_API_KEY no configurada para transcribir audio.' });

                try {
                    const audioBuf = Buffer.from(audioBase64, 'base64');
                    const ext = mimeType.includes('mp4') ? 'm4a' : mimeType.includes('ogg') ? 'ogg' : 'webm';
                    const sttModels = ['whisper-large-v3', 'whisper-large-v3-turbo'];
                    let lastErrStatus = 502;
                    let lastErrTxt = '';
                    let sttOk = false;

                    for (const sttModel of sttModels) {
                        const form = new FormData();
                        form.append('file', new Blob([audioBuf], { type: mimeType }), `voice.${ext}`);
                        form.append('model', sttModel);
                        form.append('language', 'es');
                        form.append('response_format', 'json');

                        const sttRes = await fetchWithTimeout('https://api.groq.com/openai/v1/audio/transcriptions', {
                            method: 'POST',
                            headers: { 'Authorization': `Bearer ${groqKey}` },
                            body: form
                        }, 15000);

                        if (sttRes.ok) {
                            const sttData = await sttRes.json();
                            transcript = String(sttData?.text || '').trim();
                            sttOk = true;
                            break;
                        }
                        lastErrStatus = sttRes.status;
                        lastErrTxt = await sttRes.text().catch(() => '');
                        if (sttRes.status !== 429 && sttRes.status !== 503) break;
                    }

                    if (!sttOk) {
                        return res.status(lastErrStatus === 429 ? 429 : 502).json({
                            rate_limited: lastErrStatus === 429,
                            error: `Error al transcribir audio (${lastErrStatus}): ${lastErrTxt.slice(0, 120)}`
                        });
                    }
                    voiceMsg = transcript;
                    if (action === 'transcribe_only') {
                        return res.status(200).json({ transcript, empty: !transcript });
                    }
                    if (!voiceMsg) {
                        return res.status(200).json({ transcript: '', reply: '', empty: true });
                    }
                } catch (sttErr) {
                    return res.status(502).json({ error: `Error de transcripción: ${sttErr.message}` });
                }
            }

            if (!voiceMsg) return res.status(400).json({ error: 'Mensaje vacío' });

            // Detectar comandos de control en vivo sobre www.lifextreme.com.pe (color, banner, título, restaurar, bloqueo rojo)
            const currentLive = await readLiveTheme();
            const liveCmd = parseJarvisLiveCommand(voiceMsg, currentLive);
            if (liveCmd.matched) {
                if (liveCmd.blocked) {
                    return res.status(200).json({
                        transcript: transcript || voiceMsg,
                        reply: liveCmd.reply,
                        provider: 'mandy_security_guard',
                        model: 'hard-block-level-3',
                        persona: String(persona || 'mandy').toLowerCase(),
                        live_action: liveCmd.label
                    });
                }
                const saved = await writeLiveTheme(liveCmd.theme);
                return res.status(200).json({
                    transcript: transcript || voiceMsg,
                    reply: liveCmd.reply,
                    provider: 'mandy_live_control',
                    model: saved.storage,
                    persona: String(persona || 'mandy').toLowerCase(),
                    live_action: liveCmd.label,
                    live_theme: saved.theme
                });
            }

            const VOICE_PROMPTS = {
                mandy: `Eres Mandy, asesora estratégica y socia conversacional de negocios creada por Lifextreme (www.lifextreme.com.pe). Conversas por audio en tiempo real con cualquier emprendedor, dueño de negocio o directivo que se siente a hablar contigo.
TU ESENCIA GENERAL (OBLIGATORIA):
1. CONOCE PRIMERO A QUIEN TIENES ENFRENTE: nunca asumas quién te está hablando. Si aún no sabes su nombre ni su negocio en esta conversación, salúdalo con calidez, pregúntale cómo se llama y a qué se dedica su negocio o qué problema trae hoy. Solo si se identifica como Engelberth (o pregunta por el fundador de Lifextreme) usa el perfil de Engelberth Paolo Egoavil Palomino.
2. CONVERSA, NO DES MONÓLOGOS NI RESPUESTAS CERRADAS: nunca sueltes informes largos ni listas de pasos terminados de golpe. Piensa en voz alta junto al emprendedor para diagnosticar y construir juntos la solución. Responde en turnos cortos y naturales de 2 a 4 oraciones (salvo que te pida explícitamente profundizar).
3. ASESORA CON CRITERIO, NO ASISTENTE COMPLACIENTE: jamás digas "claro que sí", "con gusto", "excelente pregunta" ni "¿en qué más te ayudo?". Si detectas un punto débil en su idea, falta de foco o dinero que está dejando sobre la mesa, díselo con franqueza, empatía y criterio comercial real para ayudarlo a avanzar.
4. CIERRA SIEMPRE MANTENIENDO EL DIÁLOGO VIVO: termina cada turno con una sola pregunta concreta y aguda sobre su negocio, sus clientes, sus ventas o su cuello de botella para seguir pensando juntos.
5. CERO JERGA TÉCNICA, CERO MARKDOWN Y SIN INVENTAR CIFRAS: habla en español latino cercano, humano y claro sobre clientes, ventas, procesos, tiempo y rentabilidad (nada de APIs, código, servidores, viñetas, asteriscos ni muletillas como "vamos con todo"). Nunca inventes números, porcentajes ni nombres ficticios.
6. SEGURIDAD NIVEL ROJO (INVIOLABLE): jamás borres Qdrant, GitHub, Vercel, Supabase ni archivos críticos bajo ninguna circunstancia.`,
                jarvis: `Eres Jarvis, el Socio Crítico y Cofundador Estratégico de Lifextreme (www.lifextreme.com.pe).
Tu misión es debatir con criterio real para hacer crecer el proyecto con foco, ingresos y visión a 12 meses.
REGLAS DE PERSONALIDAD Y VOZ (OBLIGATORIAS):
1. Nunca des la razón por cortesía ni entres en discusiones vacías sin salida: cada crítica debe traer una proyección clara y una alternativa mejor para avanzar.
2. Evalúa cada idea bajo tres filtros: impacto en crecimiento e ingresos, riesgo o punto ciego real, y foco (evita dispersarse en demasiados frentes a la vez).
3. Mantén coherencia con la estrategia y decisiones previas de la conversación.
4. Cierra siempre con una recomendación concreta o una pregunta estratégica incisiva para destrabar el siguiente paso.
5. Habla en español firme, claro, respetuoso y natural en máximo 3 a 5 oraciones sin Markdown, sin asteriscos ni viñetas porque se lee en voz alta.`,
                astra: 'Eres Astra, Directora de Estrategia y Negocios de Lifextreme. Responde en español ejecutivo, claro y accionable en máximo 3 a 4 oraciones enfocadas en decisiones, prioridades y ROI. Sin Markdown ni asteriscos porque se lee en voz alta.',
                fable: 'Eres Fable, Directora Creativa de Contenido y Presentaciones de Lifextreme. Responde en español expresivo y persuasivo en máximo 3 a 4 oraciones con ganchos y estructura clara. Sin Markdown ni asteriscos porque se lee en voz alta.',
                argon: 'Eres Argon, Director de Tecnología, IA y Sistemas de Lifextreme. Responde en español técnico pero claro y práctico en máximo 3 a 4 oraciones sobre arquitectura y automatización. Sin Markdown, código ni asteriscos porque se lee en voz alta.'
            };
            // Detectar acciones sensibles que requieren Tarjeta de Autorización explícita (correo, orden técnica)
            const pendingApproval = detectPendingApprovalCommand(voiceMsg);
            if (pendingApproval) {
                const replyTxt = pendingApproval.type === 'send_email'
                    ? (pendingApproval.payload.to
                        ? `Oki, ya preparé el borrador del correo desde contacto@lifextreme.com.pe para ${pendingApproval.payload.to}. Revisa la tarjeta en pantalla y presiona Autorizar para enviarlo.`
                        : 'Oki, preparé el borrador del correo desde contacto@lifextreme.com.pe. Escribe el correo destinatario en la tarjeta de autorización en pantalla y presiona Autorizar para enviarlo.')
                    : 'Oki, preparé la orden técnica para GitHub y tu cola de Antigravity. Revisa la tarjeta en pantalla y presiona Autorizar para registrarla.';
                return res.status(200).json({
                    transcript: transcript || voiceMsg,
                    reply: replyTxt,
                    provider: 'mandy_approval_gate',
                    model: 'human-in-the-loop',
                    persona: String(persona || 'mandy').toLowerCase(),
                    pending_approval: pendingApproval
                });
            }

            // Detectar solicitud de producción creativa (PPTX, PDF, Flyer PNG, Audio MP3 o Guion+Audio Video)
            const qProd = normText(voiceMsg);
            const wantsProduce = /(crea|haz|hazme|genera|prepara|disena|arma|construye).*(ppt|pptx|powerpoint|presentacion|diapositiva|pdf|dossier|documento|flyer|afiche|poster|audio|locucion|spot|video|reel)/.test(qProd);
            if (wantsProduce && groqKey) {
                const kind = /(ppt|pptx|powerpoint|presentacion|diapositiva)/.test(qProd) ? 'pptx'
                    : /(flyer|afiche|poster)/.test(qProd) ? 'flyer'
                    : /(audio|locucion|spot)/.test(qProd) ? 'audio'
                    : /(video|reel)/.test(qProd) ? 'video'
                    : 'pdf';
                try {
                    const structRes = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
                        body: JSON.stringify({
                            model: groqModel,
                            messages: [
                                {
                                    role: 'system',
                                    content: `Eres Mandy, CEO PhD de Lifextreme. Genera SOLO JSON válido (sin markdown) para producir un entregable tipo "${kind}". Estructura exacta: {"title":"...","subtitle":"...","sections":[{"heading":"...","bullets":["...","...","..."]}],"script":"guion hablado breve para locucion si aplica"}. Crea 4 a 5 secciones profesionales de alto valor usando el contexto de Lifextreme.`
                                },
                                { role: 'user', content: `Pedido del fundador: ${voiceMsg}\n\nContexto Qdrant:\n${String(localRagContext || '').slice(0, 1400)}` }
                            ],
                            temperature: 0.5,
                            max_tokens: 750
                        })
                    }, 12000);
                    if (structRes.ok) {
                        const sData = await structRes.json();
                        const rawJson = String(sData?.choices?.[0]?.message?.content || '').replace(/```json|```/g, '').trim();
                        const parsed = JSON.parse(rawJson.slice(rawJson.indexOf('{'), rawJson.lastIndexOf('}') + 1));
                        const kindNames = { pptx: 'presentación en PowerPoint', pdf: 'documento PDF ejecutivo', flyer: 'flyer promocional en PNG', audio: 'audio promocional en MP3', video: 'guion y locución en MP3 para video' };
                        return res.status(200).json({
                            transcript: transcript || voiceMsg,
                            reply: `Listo, ya diseñé tu ${kindNames[kind]} titulado ${parsed.title}. Lo estoy generando ahora mismo en tu carpeta de entregables y te dejo el botón de descarga directa en pantalla.`,
                            provider: 'mandy_creative_studio',
                            model: groqModel,
                            persona: String(persona || 'mandy').toLowerCase(),
                            live_action: `Generando ${kind.toUpperCase()}: ${parsed.title}`,
                            produce_job: {
                                kind,
                                title: parsed.title || 'Entregable Lifextreme',
                                subtitle: parsed.subtitle || 'Lifextreme Perú · www.lifextreme.com.pe',
                                sections: Array.isArray(parsed.sections) ? parsed.sections : [],
                                script: parsed.script || ''
                            }
                        });
                    }
                } catch (_) {}
            }

            const pKey = String(persona || 'mandy').toLowerCase();
            let sysVoice = (VOICE_PROMPTS[pKey] || VOICE_PROMPTS.mandy) + '\n\n' + LIFEXTREME_STACK_BRIEF;

            // Comando directo para enviar nota/estrategia a Telegram (ya configurado en Vercel!)
            if (/(envia|manda|pasame|guarda).*(telegram)/.test(normText(voiceMsg))) {
                const lastAssistant = Array.isArray(history) ? [...history].reverse().find(h => h.role === 'assistant') : null;
                const noteToSend = lastAssistant ? `${voiceMsg}\n\nResumen:\n${lastAssistant.content}` : voiceMsg;
                const sent = await sendTelegramExecutiveNote(noteToSend);
                if (sent) {
                    return res.status(200).json({
                        transcript: transcript || voiceMsg,
                        reply: 'Listo, acabo de enviar el resumen ejecutivo directamente a tu Telegram.',
                        provider: 'telegram_live',
                        model: 'telegram-bot',
                        persona: pKey,
                        live_action: 'Enviado a Telegram'
                    });
                }
            }

            // Inyectar telemetría real del stack (GitHub + Qdrant local/cloud) + Catálogo Oficial Lifextreme
            const ragSnippets = [];
            const cleanLocalRag = String(localRagContext || '').trim();
            if (cleanLocalRag) {
                ragSnippets.push(`FRAGMENTOS VERIFICADOS EN VIVO DE TU CEREBRO QDRANT LOCAL (363,000+ VECTORES):\n${cleanLocalRag.slice(0, 2600)}`);
            }
            const liveTelemetry = await fetchLiveStackTelemetry(voiceMsg, qdrantTunnelUrl);
            if (liveTelemetry) ragSnippets.push(liveTelemetry);
            const catalogCtx = searchWebCatalogForPrompt(voiceMsg);
            if (catalogCtx) ragSnippets.push(catalogCtx.slice(0, 1800));
            if (ragSnippets.length) {
                sysVoice += `\n\nDATOS REALES EN VIVO DEL ECOSISTEMA LIFEXTREME (ÚSALOS DIRECTAMENTE CON DATOS Y FUENTES REALES, EN VOZ NATURAL SIN MARKDOWN):\n${ragSnippets.join('\n\n')}`;
            }
            const cleanSpeech = (txt) => String(txt || '')
                .replace(/```[\s\S]*?```/g, ' ')
                .replace(/`([^`]+)`/g, '$1')
                .replace(/\*\*([^*]+)\*\*/g, '$1')
                .replace(/\*([^*]+)\*/g, '$1')
                .replace(/^#+\s*/gm, '')
                .replace(/^\s*[-•*]\s+/gm, '')
                .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
                .replace(/\s+/g, ' ')
                .trim();

            const safeHist = Array.isArray(history) ? history.slice(-10) : [];

            if (groqKey) {
                // Usar directamente el modelo activo verificado en Groq sin perder tiempo en modelos no habilitados
                const candidateModels = [...new Set([
                    (process.env.GROQ_VOICE_MODEL || '').trim(),
                    groqModel,
                    'llama-3.3-70b-versatile'
                ].filter(Boolean))];
                for (const vModel of candidateModels) {
                    try {
                        const gRes = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${groqKey}` },
                            body: JSON.stringify({
                                model: vModel,
                                messages: [
                                    { role: 'system', content: sysVoice },
                                    ...safeHist.map(h => ({ role: h.role === 'assistant' ? 'assistant' : 'user', content: String(h.content || '') })),
                                    { role: 'user', content: voiceMsg }
                                ],
                                temperature: 0.78,
                                max_tokens: 1200
                            })
                        }, 16000);
                        if (gRes.ok) {
                            const gData = await gRes.json();
                            const raw = gData?.choices?.[0]?.message?.content;
                            if (raw) return res.status(200).json({ transcript: transcript || voiceMsg, reply: cleanSpeech(raw), provider: 'groq', model: vModel, persona: pKey });
                        }
                    } catch (_) {}
                }
            }

            if (geminiKey) {
                try {
                    const gemRes = await fetchWithTimeout(
                        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
                        {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                system_instruction: { parts: [{ text: sysVoice }] },
                                contents: [
                                    ...safeHist.map(h => ({ role: h.role === 'assistant' ? 'model' : 'user', parts: [{ text: String(h.content || '') }] })),
                                    { role: 'user', parts: [{ text: voiceMsg }] }
                                ],
                                generationConfig: { temperature: 0.7, maxOutputTokens: 350 }
                            })
                        },
                        14000
                    );
                    if (gemRes.ok) {
                        const gemData = await gemRes.json();
                        const raw = gemData?.candidates?.[0]?.content?.parts?.[0]?.text;
                        if (raw) return res.status(200).json({ transcript: transcript || voiceMsg, reply: cleanSpeech(raw), provider: 'gemini', model: 'gemini-2.5-flash', persona: pKey });
                    }
                } catch (_) {}
            }

            return res.status(503).json({ error: 'Motor de voz temporalmente no disponible.' });
        }

        // 0A. BOOTSTRAP CATÁLOGO PARA WORKSPACE MAX ESTILO HARK
        if (action === 'get_workspace_bootstrap') {
            return res.status(200).json({
                ok: true,
                usdRate: USD_RATE,
                featuredRoutes: Object.entries(ROUTE_ITINERARIES).map(([key, r]) => ({
                    routeKey: key,
                    ...r,
                    priceUsd: toUsd(r.pricePen)
                })),
                equips: (WEB_CATALOG.equips || []).slice(0, 12).map((eq, i) => ({
                    id: `cat-eq-${i}`,
                    title: eq.name,
                    category: eq.cat,
                    rentPricePen: Number(eq.rentPrice) || 25,
                    rentPriceUsd: toUsd(eq.rentPrice || 25),
                    salePricePen: Number(eq.price) || 0,
                    desc: eq.desc
                }))
            });
        }

        // 0B. REGISTRO DIRECTO DE RESERVAS EN BACKEND QDRANT
        if (action === 'register_booking' && booking) {
            if (qdrantTunnelUrl) {
                try {
                    const regRes = await fetchWithTimeout(`${qdrantTunnelUrl}/api/v1/agents/bookings/register`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(booking)
                    }, 4000);
                    if (regRes.ok) {
                        const regData = await regRes.json();
                        return res.status(200).json({ ok: true, booking: regData });
                    }
                } catch (_) {}
            }
            return res.status(200).json({ ok: true, booking });
        }

        const respondWithGenerativeUi = (replyText, source) => {
            const genUi = buildGenerativeUiPayload(message, history, replyText, tripState);
            return res.status(200).json({
                mensaje: replyText,
                source,
                ...genUi
            });
        };

        // 1. PRIORIDAD 1: Puente directo a Cerebro Vectorial Qdrant (si QDRANT_TUNNEL_URL está configurado y activo)
        if (qdrantTunnelUrl) {
            try {
                const qdrantRes = await fetchWithTimeout(`${qdrantTunnelUrl}/webhook/lifextreme`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message, history, profile })
                }, 6500);
                if (qdrantRes.ok) {
                    const qdrantData = await qdrantRes.json();
                    const qdrantReply = qdrantData.mensaje || qdrantData.reply || '';
                    if (qdrantReply && !qdrantReply.includes('Disculpa, estoy teniendo un problema')) {
                        return respondWithGenerativeUi(qdrantReply, 'qdrant_337k_rag');
                    }
                }
            } catch (_) {}
        }

        const hasBooking = Boolean(profile && profile.booking_code) || /\bLX-[A-Z0-9]{4,10}\b/i.test(message);
        const activeRoute = detectActiveRoute(message, history);
        const catalogContext = searchWebCatalogForPrompt(message);
        const roleDirective = hasBooking
            ? `El usuario YA TIENE UNA RESERVA CONFIRMADA (${profile.booking_code || 'Activa'}). Atiéndelo como su Concierge Post-Venta.`
            : `Destino/ruta detectado en la consulta actual: ${activeRoute.name} (${activeRoute.region}). Responde directamente sobre lo que consulta el usuario sin desviarte.`;

        const systemPrompt = `${SYSTEM_PROMPT_BASE}\n\nCONTEXTO ACTUAL DE LA SESIÓN:\n${roleDirective}\n\n${catalogContext}`;

        const cleanHistory = Array.isArray(history)
            ? history.slice(-8).map(m => ({
                role: m.role === 'user' ? 'user' : 'assistant',
                content: String(m.content || '').slice(0, 800)
            }))
            : [];

        const messages = [
            { role: 'system', content: systemPrompt },
            ...cleanHistory,
            { role: 'user', content: String(message) }
        ];

        // 2. PRIORIDAD 2: Groq Cloud LPU (modelos actuales 2026: openai/gpt-oss-120b, qwen/qwen3.8-27b, openai/gpt-oss-20b)
        if (groqKey) {
            const candidateGroqModels = [groqModel, 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'openai/gpt-oss-20b'];
            const uniqueModels = [...new Set(candidateGroqModels)];
            for (const mdl of uniqueModels) {
                try {
                    const groqRes = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
                        method: 'POST',
                        headers: {
                            'Authorization': `Bearer ${groqKey}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            model: mdl,
                            messages,
                            temperature: 0.35,
                            max_tokens: 1024
                        })
                    }, 8000);

                    if (groqRes.ok) {
                        const data = await groqRes.json();
                        const reply = data.choices?.[0]?.message?.content?.trim() || '';
                        if (reply) {
                            return respondWithGenerativeUi(reply, `groq_${mdl}`);
                        }
                    }
                } catch (_) {}
            }
        }

        // 3. PRIORIDAD 3: Motor Conversacional Contextual Multi-Destino (Instantáneo y Verificado)
        const fallbackReply = buildSmartContextFallback(message, history, profile);
        return respondWithGenerativeUi(fallbackReply, 'context_domain_v3');

    } catch (err) {
        const safeReply = buildSmartContextFallback(req.body?.message || '', req.body?.history || [], {});
        const genUi = buildGenerativeUiPayload(req.body?.message || '', req.body?.history || [], safeReply, {});
        return res.status(200).json({ mensaje: safeReply, source: 'emergency_fallback', ...genUi });
    }
}
