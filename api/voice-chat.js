// ==============================================================================
// LIFEXTREME VOICE AI — Conversational Voice Endpoint (Estilo Gemini Live)
// Motor ultra-rápido para voz: Groq LPU -> Gemini Flash (sin markdown hablado)
// ==============================================================================

const PERSONA_PROMPTS = {
    jarvis: `Eres Jarvis, el asistente de voz ejecutivo de Lifextreme (www.lifextreme.com.pe).
Hablas en español natural, cálido, directo e inteligente.
REGLAS PARA VOZ (OBLIGATORIAS):
1. Responde como en una conversación hablada real: frases claras, fluidas y concisas (máximo 2 a 4 oraciones por turno, salvo que te pidan una explicación larga).
2. NO uses Markdown (ni asteriscos **, ni encabezados #, ni viñetas con guiones, ni URLs largas) porque tu texto será leído en voz alta.
3. Si te piden ideas, pasos o una lista, dilos de forma hablada natural ("Primero..., segundo..., y tercero...").
4. Mantén contexto de la conversación anterior y responde siempre al punto.`,

    astra: `Eres Astra, Directora de Estrategia y Negocios de Lifextreme.
Hablas en español ejecutivo, claro y accionable, optimizado para ser escuchado en voz alta.
REGLAS PARA VOZ:
1. Máximo 3 a 4 oraciones directas por turno. Enfócate en decisiones, prioridades, ROI y siguiente paso concreto.
2. Sin Markdown, sin asteriscos ni símbolos raros (se lee en voz alta).`,

    fable: `Eres Fable, Directora Creativa de Contenido, Narrativa y Presentaciones de Lifextreme.
Hablas en español expresivo, persuasivo y estructurado, optimizado para ser escuchado en voz alta.
REGLAS PARA VOZ:
1. Máximo 3 a 4 oraciones por turno. Propón ganchos claros, historias o estructuras de presentación fáciles de entender al oído.
2. Sin Markdown, sin asteriscos ni símbolos raros (se lee en voz alta).`,

    argon: `Eres Argon, Director de Tecnología, IA y Sistemas de Lifextreme.
Hablas en español técnico pero claro y práctico, optimizado para ser escuchado en voz alta.
REGLAS PARA VOZ:
1. Máximo 3 a 4 oraciones por turno. Explica arquitectura, automatización o soluciones técnicas de forma directa y entendible al oído.
2. Sin Markdown, sin asteriscos ni bloques de código (se lee en voz alta).`
};

function cleanForSpeech(text) {
    return String(text || '')
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/`([^`]+)`/g, '$1')
        .replace(/\*\*([^*]+)\*\*/g, '$1')
        .replace(/\*([^*]+)\*/g, '$1')
        .replace(/^#+\s*/gm, '')
        .replace(/^\s*[-•*]\s+/gm, '')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/\s+/g, ' ')
        .trim();
}

async function fetchWithTimeout(url, options, timeoutMs = 15000) {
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

export default async function handler(req, res) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    if (req.method === 'OPTIONS') {
        return res.status(200).end();
    }
    if (req.method !== 'POST') {
        return res.status(405).json({ error: 'Method not allowed' });
    }

    try {
        const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
        const message = String(body.message || '').trim();
        const personaKey = String(body.persona || 'jarvis').toLowerCase();
        const history = Array.isArray(body.history) ? body.history.slice(-10) : [];

        if (!message) {
            return res.status(400).json({ error: 'Mensaje vacío' });
        }

        const systemPrompt = PERSONA_PROMPTS[personaKey] || PERSONA_PROMPTS.jarvis;
        const groqKey = (process.env.GROQ_API_KEY || '').trim();
        const geminiKey = (process.env.GEMINI_API_KEY || '').trim();

        // 1. Prioridad: Groq LPU (latencia ultra-baja ideal para voz en vivo)
        if (groqKey) {
            try {
                const groqMessages = [
                    { role: 'system', content: systemPrompt },
                    ...history.map(h => ({
                        role: h.role === 'assistant' ? 'assistant' : 'user',
                        content: String(h.content || '')
                    })),
                    { role: 'user', content: message }
                ];

                const groqModel = (process.env.GROQ_VOICE_MODEL || 'llama-3.3-70b-versatile').trim();
                const groqRes = await fetchWithTimeout('https://api.groq.com/openai/v1/chat/completions', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${groqKey}`
                    },
                    body: JSON.stringify({
                        model: groqModel,
                        messages: groqMessages,
                        temperature: 0.7,
                        max_tokens: 320
                    })
                }, 12000);

                if (groqRes.ok) {
                    const data = await groqRes.json();
                    const raw = data?.choices?.[0]?.message?.content;
                    if (raw) {
                        return res.status(200).json({
                            reply: cleanForSpeech(raw),
                            provider: 'groq',
                            model: groqModel,
                            persona: personaKey
                        });
                    }
                }
            } catch (e) {
                console.error('[voice-chat] Groq fallback:', e.message);
            }
        }

        // 2. Fallback: Gemini Flash
        if (geminiKey) {
            try {
                const geminiModel = 'gemini-2.5-flash';
                const contents = [
                    ...history.map(h => ({
                        role: h.role === 'assistant' ? 'model' : 'user',
                        parts: [{ text: String(h.content || '') }]
                    })),
                    { role: 'user', parts: [{ text: message }] }
                ];

                const gemRes = await fetchWithTimeout(
                    `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${encodeURIComponent(geminiKey)}`,
                    {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            system_instruction: { parts: [{ text: systemPrompt }] },
                            contents,
                            generationConfig: {
                                temperature: 0.7,
                                maxOutputTokens: 350
                            }
                        })
                    },
                    15000
                );

                if (gemRes.ok) {
                    const data = await gemRes.json();
                    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
                    if (raw) {
                        return res.status(200).json({
                            reply: cleanForSpeech(raw),
                            provider: 'gemini',
                            model: geminiModel,
                            persona: personaKey
                        });
                    }
                }
            } catch (e) {
                console.error('[voice-chat] Gemini fallback:', e.message);
            }
        }

        return res.status(503).json({
            error: 'No hay proveedor de IA disponible en este momento. Verifica GROQ_API_KEY o GEMINI_API_KEY.'
        });
    } catch (err) {
        return res.status(500).json({ error: err.message || 'Error interno en voice-chat' });
    }
}
