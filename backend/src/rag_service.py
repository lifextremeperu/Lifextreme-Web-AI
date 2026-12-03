"""
rag_service.py - Buscador Hibrido: Catalogo Oficial Web (js/data.js) + Qdrant (336,869 vectores)
Combina en tiempo real:
  1. Catalogo exacto publicado en www.lifextreme.com.pe (40 Tours, 28 Eventos Running/Trail, 164 Parques de Aventura, 4 Guias, 15 Equipos).
  2. Conocimiento profundo vectorial en Qdrant (Lifextreme_Knowledge + Lifextreme_FQSA_Knowledge).
"""
import os
import json
import asyncio
import unicodedata
import httpx
from pathlib import Path
from dotenv import load_dotenv
from typing import Optional
from qdrant_client import AsyncQdrantClient
from qdrant_client.http.models import Filter, FieldCondition, MatchValue, MatchAny

load_dotenv(override=True)

QDRANT_URL  = os.getenv("QDRANT_URL", "http://localhost:6333")
OLLAMA_URL  = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")
EMBED_MODEL = "nomic-embed-text"

qdrant_client = AsyncQdrantClient(url=QDRANT_URL, timeout=5.0)
_http_client  = httpx.AsyncClient(timeout=15.0)

# Cargar catalogo oficial de la web (extraido de js/data.js)
_CATALOG_PATH = Path(__file__).parent / "web_catalog.json"
WEB_CATALOG = {"tours": [], "events": [], "parks": [], "guides": [], "equips": []}
if _CATALOG_PATH.exists():
    try:
        WEB_CATALOG = json.loads(_CATALOG_PATH.read_text(encoding="utf-8"))
    except Exception as e:
        print(f"[-] Error cargando web_catalog.json: {e}")


def _norm(text: str) -> str:
    """Normaliza texto sin tildes y en minusculas para cruce rapido."""
    if not text:
        return ""
    return "".join(
        c for c in unicodedata.normalize("NFD", str(text).lower())
        if unicodedata.category(c) != "Mn"
    )


def search_web_catalog(query: str) -> str:
    """
    Busca instantaneamente en el catalogo oficial publicado en www.lifextreme.com.pe:
    - 40 Tours oficiales
    - 28 Eventos (Trail Running, Maratones, Festivales)
    - 164 Parques de Aventura verificados en Peru
    - Guias y Equipos
    """
    q = _norm(query)
    sections = []

    # Detectar region mencionada (incluyendo sinonimos como selva -> iquitos/amazonas)
    REGION_MAP = {
        "cusco": ["cusco", "cuzco", "machu", "salkantay", "inca", "ausangate", "choquequirao", "valle sagrado", "humantay", "vinicunca", "colores", "quellccaya", "lares"],
        "huaraz": ["huaraz", "ancash", "cordillera blanca", "huascaran", "santa cruz", "laguna 69", "pastoruri", "ishinca", "escalada"],
        "iquitos": ["iquitos", "selva", "amazonas", "amazonia", "pacaya", "samiria", "caimanes", "ayahuasca", "jungle", "manu"],
        "arequipa": ["arequipa", "colca", "misti", "chachani", "chili"],
        "ica": ["ica", "paracas", "huacachina", "nazca", "buggies", "sandboard"],
        "piura": ["piura", "mancora", "organos", "cabo blanco", "sechura", "kitesurf", "surf"],
        "puno": ["puno", "titicaca", "sillustani", "llachon", "juli"],
        "lima": ["lima", "molina", "pachacamac", "lunahuana", "marcahuasi"],
    }
    detected_depts = set()
    for dept, kws in REGION_MAP.items():
        if any(kw in q for kw in kws):
            detected_depts.add(dept)

    # 1. ¿Pregunta por Eventos / Running / Trail / Competencias / Maratones?
    is_event_query = any(w in q for w in ["evento", "running", "trail", "maraton", "carrera", "competencia", "festival", "calendario"])
    if is_event_query or "evento" in q:
        ev_list = WEB_CATALOG.get("events", [])
        matched_ev = [
            e for e in ev_list
            if not detected_depts or _norm(e.get("dept", "")) in detected_depts
        ]
        if not matched_ev:
            matched_ev = ev_list[:8]
        ev_lines = [
            f"  • {e['title']} ({e.get('dept')}) — Fecha: {e.get('date')} {e.get('month')} 2026 | Categoría: {e.get('cat')} | Inscripción: S/ {e.get('price')} | {e.get('detail', '')}"
            for e in matched_ev[:8]
        ]
        if ev_lines:
            sections.append("EVENTOS OFICIALES PUBLICADOS EN WWW.LIFEXTREME.STORE (SECCIÓN EVENTOS):\n" + "\n".join(ev_lines))

    # 2. ¿Pregunta por Parques de Aventura / Escalada en Roca / Zipline / Canopy / Via Ferrata?
    is_park_query = any(w in q for w in ["parque", "escalada", "roca", "tirolesa", "zipline", "canopy", "ferrata", "puente", "rapel", "infraestructura"])
    if is_park_query:
        parks = WEB_CATALOG.get("parks", [])
        matched_parks = []
        for p in parks:
            p_text = _norm(f"{p.get('nombre_infraestructura','')} {p.get('region','')} {p.get('tipo','')} {p.get('descripcion','')}")
            if detected_depts and not any(d in p_text for d in detected_depts):
                continue
            matched_parks.append(p)
        if not matched_parks:
            matched_parks = parks[:8]
        p_lines = [
            f"  • {p.get('nombre_infraestructura')} ({p.get('region')}) — Tipo: {p.get('tipo')} | Dificultad: {p.get('nivel_dificultad')} | Precio est.: S/ {p.get('precio_estimado')} | {p.get('descripcion', '')[:140]}"
            for p in matched_parks[:7]
        ]
        if p_lines:
            sections.append("PARQUES DE AVENTURA VERIFICADOS EN PERÚ (DIRECTORIO LIFEXTREME):\n" + "\n".join(p_lines))

    # 3. ¿Pregunta por Equipos de Montaña (Venta o Alquiler)?
    is_equip_query = any(w in q for w in [
        "equipo", "equipos", "alquiler", "alquilar", "renta", "rentar", "carpa", "tienda",
        "sleeping", "bolsa de dormir", "saco de dormir", "matra", "casaca", "parka", "pantalon",
        "piolet", "crampon", "casco", "arnes", "mochila", "baston", "bastones", "gps", "garmin"
    ])
    equips = WEB_CATALOG.get("equips", [])
    if is_equip_query and equips:
        matched_eq = []
        for eq in equips:
            eq_text = _norm(f"{eq.get('name','')} {eq.get('cat','')} {eq.get('destinos','')} {eq.get('desc','')}")
            if any(w in eq_text for w in q.split() if len(w) >= 4):
                matched_eq.append(eq)
        if not matched_eq:
            matched_eq = equips
        eq_lines = [
            f"  • {eq.get('name')} ({eq.get('cat')}) — Venta: S/ {eq.get('price')} | Alquiler: S/ {eq.get('rentPrice')}/día | Destinos: {eq.get('destinos')} | {eq.get('desc', '')[:120]}"
            for eq in matched_eq[:10]
        ]
        if eq_lines:
            sections.append("EQUIPAMIENTO TÉCNICO OFICIAL (VENTA Y ALQUILER EN WWW.LIFEXTREME.COM.PE):\n" + "\n".join(eq_lines))

    # 4. ¿Pregunta por Guías Oficiales?
    is_guide_query = any(w in q for w in ["guia", "guias", "instructor", "uiagm", "agmp", "idioma", "idiomas", "quien guia"])
    guides = WEB_CATALOG.get("guides", [])
    if is_guide_query and guides:
        g_lines = [
            f"  • {g.get('name')} ({g.get('region')}) — {g.get('specialty')} | Exp: {g.get('exp')} | Cert: {g.get('cert')} | Idiomas: {', '.join(g.get('languages', []))}"
            for g in guides
        ]
        sections.append("GUÍAS CERTIFICADOS OFICIALES LIFEXTREME:\n" + "\n".join(g_lines))

    # 5. Tours Oficiales del Catalogo Web (filtrados por region/palabras clave, o catalogo completo compacto)
    tours = WEB_CATALOG.get("tours", [])
    matched_tours = []
    q_words = [w for w in q.split() if len(w) >= 4 and w not in {"para", "como", "cual", "quiero", "busco", "tour", "tours", "peru", "reservar", "precio", "precios", "cuanto", "todos", "catalogo"}]

    for t in tours:
        t_norm = _norm(f"{t.get('title','')} {t.get('dept','')} {t.get('detail','')}")
        dept_norm = _norm(t.get("dept", ""))
        if detected_depts and dept_norm in detected_depts:
            matched_tours.append(t)
        elif any(w in t_norm for w in q_words):
            matched_tours.append(t)

    is_catalog_overview = any(w in q for w in ["todos", "catalogo", "lista", "que tours", "cuales son", "rutas", "precios"])
    if matched_tours:
        t_lines = [
            f"  • [ID {t['id']}] {t['title']} ({t['dept']}) — Precio: S/ {t['price']} por persona | Duración: {t.get('duration')} | Dificultad: {t.get('difficulty')} | {t.get('detail')}"
            for t in matched_tours[:12]
        ]
        sections.append("CATÁLOGO OFICIAL DE TOURS EN WWW.LIFEXTREME.COM.PE:\n" + "\n".join(t_lines))
    elif is_catalog_overview or not sections:
        t_lines = [
            f"  • [ID {t['id']}] {t['title']} ({t['dept']}) — S/ {t['price']} | {t.get('duration')} | {t.get('difficulty')}"
            for t in tours
        ]
        sections.append("CATÁLOGO COMPLETO OFICIAL (40 TOURS EN WWW.LIFEXTREME.COM.PE):\n" + "\n".join(t_lines))

    return "\n\n".join(sections)


def find_matching_catalog_item(text: str) -> Optional[dict]:
    """
    Busca si en el texto de respuesta o consulta se menciona un Tour o Evento oficial
    para adjuntar su boton de carrito garantizado.
    """
    t_norm = _norm(text)
    for t in WEB_CATALOG.get("tours", []):
        title_norm = _norm(t["title"])
        # Coincidencia por titulo completo o palabras clave principales del titulo
        key_parts = [w for w in title_norm.split() if len(w) >= 5 and w not in {"trekking", "expedicion", "circuito", "ascenso"}]
        if title_norm in t_norm or (key_parts and all(kp in t_norm for kp in key_parts[:2])):
            return {"tour": t["title"], "price_per_pax": int(t["price"])}
    for e in WEB_CATALOG.get("events", []):
        title_norm = _norm(e["title"])
        if title_norm in t_norm:
            return {"tour": f"Evento: {e['title']}", "price_per_pax": int(e["price"])}
    return None


async def get_embedding(text: str) -> list[float]:
    response = await _http_client.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={"model": EMBED_MODEL, "prompt": text, "keep_alive": -1}
    )
    response.raise_for_status()
    return response.json()["embedding"]


async def _query_single_collection(
    collection: str,
    query_vector: list[float],
    query_filter: Optional[Filter],
    limit: int,
    min_similarity: float
) -> list[dict]:
    try:
        search_result = await qdrant_client.query_points(
            collection_name=collection,
            query=query_vector,
            query_filter=query_filter,
            limit=limit,
            score_threshold=min_similarity
        )
        items = []
        for scored_point in search_result.points:
            payload = scored_point.payload or {}
            tier = int(payload.get("tier", 2))
            multiplier = 1.15 if tier == 1 else (1.0 if tier == 2 else 0.85)
            boosted_score = scored_point.score * multiplier

            raw_text = (
                payload.get("text_content")
                or payload.get("respuesta")
                or payload.get("content")
                or payload.get("text")
                or ""
            ).strip()
            if not raw_text:
                continue

            compact_text = raw_text[:550] + ("..." if len(raw_text) > 550 else "")
            items.append({
                "id": scored_point.id,
                "collection": collection,
                "region": payload.get("region", ""),
                "area": payload.get("area", "general"),
                "tier": tier,
                "domain": payload.get("domain", ""),
                "audience_scope": payload.get("audience_scope", ""),
                "verification_status": payload.get("verification_status", ""),
                "source_doc": payload.get("source_doc") or payload.get("source_file") or "",
                "modulo_nombre": payload.get("modulo_nombre") or payload.get("categoria") or payload.get("pillar") or collection,
                "text_content": raw_text[:1050] + ("..." if len(raw_text) > 1050 else ""),
                "similarity": round(boosted_score, 4),
            })
        return items
    except Exception:
        return []


_BRASIL_COLLECTION = "lifextreme_market_brasil_2027"
_BRASIL_MODES = {"brasil_2027", "brasil", "mercado_brasil", "brasil_strategy"}
_BRASIL_KEYWORDS = (
    "brasil", "brazil", "pt-br", "pix", "parcelado", "brl", "reais", "reales",
    "sao paulo", "gru", "reclame aqui", "pisa trekking", "desviantes", "dlocal",
    "rebill", "cadastur", "abav", "wtm", "festuris", "peru week", "indomit",
    "paraty", "selic", "iof", "cdc", "brasileiro", "brasileno", "ebanx", "pagbrasil",
    "lgpd", "anpd", "viacep", "cin", "bem-estar", "bienestar", "wellness", "retiro",
    "q'ero", "qero", "sound healing", "temazcal", "bookyogaretreats",
    "melhores destinos", "latam pass", "mochileiros", "inpi", "esim",
    "ayahuasca", "wachuma", "reveillon",
    "contingencia", "super nino", "el nino", "huayco", "paro", "bloqueo",
    "sutran", "senamhi", "ingemmet", "kill-switch", "spo2", "lake louise", "garmin",
)


def _is_brasil_query(query: str) -> bool:
    """Detecta si una consulta B2B o B2C involucra el mercado Brasil 2027."""
    q_norm = _norm(query)
    return any(kw in q_norm for kw in _BRASIL_KEYWORDS)


async def search_knowledge(
    query: str,
    limit: int = 4,
    region: Optional[str] = None,
    min_similarity: float = 0.28,
    collection: str = "Lifextreme_Knowledge",
    mode: str = "b2c",
    domain: Optional[str] = None,
    audience_scope: Optional[str] = None,
) -> list[dict]:
    """
    Ruteador Tetra-Modal sobre el Cerebro Qdrant:
      - mode="b2c" (MAX Operador Turístico): Filtra áreas ['ventas', 'operaciones', 'general'] + Perplexity_Knowledge.
        Excluye Lifextreme_FQSA_Knowledge, documentos confidenciales B2B, `peru_ai_governance` e `internal_strategy` de Brasil.
        Si la consulta trata de Brasil, solo consulta `lifextreme_market_brasil_2027` con `audience_scope="client_facing_pt_br"`.
      - mode="b2b" (LIFEXTREME-CORE Partners & Proyectos Turísticos): Consulta en paralelo bóvedas B2B +
        `lifextreme_market_brasil_2027` cuando la consulta involucra el mercado Brasil 2027.
      - mode="brasil_2027" (Estrategia Mercado Brasil 2026-2029): Consulta aislada y prioritaria a
        `lifextreme_market_brasil_2027` con filtros opcionales de `domain` y `audience_scope`.
      - mode="govtech_edu" (DIRECTIVA DIR-AG-QDRANT-2026-001 — Educación & Gobernanza IA Perú).
    """
    try:
        query_vector = await get_embedding(query)
        mode_clean = mode.lower().strip()
        is_govtech = (mode_clean in {"govtech_edu", "govtech", "edu", "governance"}) or (collection == "peru_ai_governance")
        is_brasil = (mode_clean in _BRASIL_MODES) or (collection == _BRASIL_COLLECTION)
        is_b2b = (mode_clean == "b2b") or (collection == "Lifextreme_Partners_Vault")

        must_conditions = []
        if region:
            must_conditions.append(FieldCondition(key="region", match=MatchValue(value=region.lower())))

        if is_govtech:
            legal_tech_areas = ["finanzas", "tecnologia"]
            synergy_filter = Filter(must=[FieldCondition(key="area", match=MatchAny(any=legal_tech_areas))])

            tasks = [
                _query_single_collection("peru_ai_governance", query_vector, None, limit=8, min_similarity=0.24),
                _query_single_collection("Lifextreme_Knowledge", query_vector, synergy_filter, limit=3, min_similarity=0.38),
            ]
            results = await asyncio.gather(*tasks)
            combined = []
            for r in results:
                combined.extend(r)
            combined.sort(key=lambda x: x["similarity"], reverse=True)
            return combined[:10]

        elif is_brasil:
            br_conditions = []
            if domain:
                br_conditions.append(FieldCondition(key="domain", match=MatchValue(value=domain.lower().strip())))
            if audience_scope:
                br_conditions.append(FieldCondition(key="audience_scope", match=MatchValue(value=audience_scope.lower().strip())))
            br_filter = Filter(must=br_conditions) if br_conditions else None

            eff_limit = max(limit, 12)
            tasks = [
                _query_single_collection(_BRASIL_COLLECTION, query_vector, br_filter, limit=eff_limit, min_similarity=min(min_similarity, 0.25)),
            ]
            if audience_scope != "client_facing_pt_br":
                tasks.append(
                    _query_single_collection("lifextreme_peru_strategy", query_vector, None, limit=2, min_similarity=0.50)
                )
            results = await asyncio.gather(*tasks)
            combined = []
            for r in results:
                combined.extend(r)
            combined.sort(key=lambda x: x["similarity"], reverse=True)
            return combined[:eff_limit]

        elif is_b2b:
            b2b_areas = ["finanzas", "ceo", "alianzas", "marketing", "tecnologia", "operaciones"]
            b2b_filter = Filter(must=must_conditions + [FieldCondition(key="area", match=MatchAny(any=b2b_areas))])

            tasks = [
                _query_single_collection("Lifextreme_Knowledge", query_vector, b2b_filter, limit=4, min_similarity=min_similarity),
                _query_single_collection("lifextreme_benchmark_best_practices", query_vector, None, limit=3, min_similarity=0.35),
                _query_single_collection("lifextreme_peru_strategy", query_vector, None, limit=3, min_similarity=0.35),
                _query_single_collection("Marketing_PHD_Knowledge", query_vector, None, limit=3, min_similarity=0.20),
                _query_single_collection("Lifextreme_Partners_Vault", query_vector, None, limit=3, min_similarity=0.20),
                _query_single_collection("Perplexity_Knowledge", query_vector, None, limit=2, min_similarity=0.24),
                _query_single_collection("peru_ai_governance", query_vector, None, limit=2, min_similarity=0.36),
            ]
            if _is_brasil_query(query):
                tasks.append(
                    _query_single_collection(_BRASIL_COLLECTION, query_vector, None, limit=4, min_similarity=0.28)
                )
            results = await asyncio.gather(*tasks)
            combined = []
            for r in results:
                combined.extend(r)
            combined.sort(key=lambda x: x["similarity"], reverse=True)
            return combined[:10 if _is_brasil_query(query) else 8]
        else:
            b2c_areas = ["ventas", "operaciones", "general"]
            b2c_filter = Filter(must=must_conditions + [FieldCondition(key="area", match=MatchAny(any=b2c_areas))])

            tasks = [
                _query_single_collection("Lifextreme_Knowledge", query_vector, b2c_filter, limit=limit, min_similarity=min_similarity),
                _query_single_collection("lifextreme_benchmark_best_practices", query_vector, None, limit=2, min_similarity=0.38),
                _query_single_collection("lifextreme_peru_strategy", query_vector, None, limit=2, min_similarity=0.38),
                _query_single_collection("lifextreme_safety_protocols", query_vector, None, limit=1, min_similarity=0.38),
                _query_single_collection("lifextreme_porter_welfare_peru", query_vector, None, limit=1, min_similarity=0.38),
                _query_single_collection("lifextreme_peru_routes", query_vector, None, limit=2, min_similarity=0.38),
                _query_single_collection("Perplexity_Knowledge", query_vector, None, limit=1, min_similarity=0.32),
            ]
            if _is_brasil_query(query):
                client_br_filter = Filter(
                    must=[FieldCondition(key="audience_scope", match=MatchValue(value="client_facing_pt_br"))]
                )
                tasks.append(
                    _query_single_collection(_BRASIL_COLLECTION, query_vector, client_br_filter, limit=3, min_similarity=0.32)
                )
            results = await asyncio.gather(*tasks)
            combined = []
            for r in results:
                combined.extend(r)
            combined.sort(key=lambda x: x["similarity"], reverse=True)
            return combined[:6 if _is_brasil_query(query) else 5]
    except Exception as e:
        print(f"[-] Error en Qdrant RAG ({mode}): {e}")
        return []


async def get_qdrant_health() -> dict:
    """Consulta en vivo el estado y cantidad de vectores reales en Qdrant."""
    try:
        cols_resp = await qdrant_client.get_collections()
        collections_info = {}
        total_vectors = 0
        for col in cols_resp.collections:
            try:
                info = await qdrant_client.get_collection(col.name)
                pts = int(getattr(info, "points_count", 0) or 0)
                collections_info[col.name] = pts
                total_vectors += pts
            except Exception:
                collections_info[col.name] = 0
        return {
            "online": True,
            "qdrant_url": QDRANT_URL,
            "total_vectors": total_vectors,
            "collections": collections_info,
        }
    except Exception as e:
        return {
            "online": False,
            "qdrant_url": QDRANT_URL,
            "total_vectors": 0,
            "collections": {},
            "error": str(e)[:150],
        }


async def get_rag_context(
    query: str,
    region: Optional[str] = None,
    collection: str = "Lifextreme_Knowledge",
    mode: str = "b2c",
    domain: Optional[str] = None,
    audience_scope: Optional[str] = None,
) -> str:
    """
    Combina el Catalogo Oficial de www.lifextreme.com.pe (0ms, solo en B2C/B2B) + Busqueda Vectorial en Qdrant (~80ms).
    En mode="govtech_edu", omite el catálogo turístico y entrega contexto normativo puro (peru_ai_governance + legal).
    En mode="brasil_2027", entrega conocimiento aislado del mercado Brasil 2027 con guardrail anti-alucinación.
    """
    mode_clean = mode.lower().strip()
    is_govtech = (mode_clean in {"govtech_edu", "govtech", "edu", "governance"}) or (collection == "peru_ai_governance")
    is_brasil = (mode_clean in _BRASIL_MODES) or (collection == _BRASIL_COLLECTION)
    is_b2b = (mode_clean == "b2b") or (collection == "Lifextreme_Partners_Vault")

    if is_govtech:
        chunks = await search_knowledge(query, limit=8, region=region, collection="peru_ai_governance", mode="govtech_edu")
        qdrant_parts = []
        for i, chunk in enumerate(chunks, 1):
            sim = chunk.get("similarity", 0)
            col = chunk.get("collection", "peru_ai_governance")
            area = (chunk.get("area") or "govtech_edu").upper()
            mod = chunk.get("modulo_nombre", "Gobernanza IA Perú")
            txt = chunk.get("text_content", "").strip()
            qdrant_parts.append(f"[Vector {i} | Colección: {col} | Área: {area} | Módulo: {mod} | Similitud: {sim:.0%}]\n{txt}")

        qdrant_str = "\n\n".join(qdrant_parts) if qdrant_parts else "Sin fragmentos vectoriales recuperados; aplicar marco base Ley 31814, D.S. 115-2025-PCM y D.S. 016-2024-JUS."
        header_label = "=== BÓVEDA NORMATIVA PERU_AI_GOVERNANCE + SINERGIA LEGAL LIFEXTREME (QDRANT) ==="
        return f"{header_label}\n{qdrant_str}"

    if is_brasil:
        chunks = await search_knowledge(
            query,
            limit=8,
            region=region,
            collection=_BRASIL_COLLECTION,
            mode="brasil_2027",
            domain=domain,
            audience_scope=audience_scope,
        )
        qdrant_parts = []
        for i, chunk in enumerate(chunks, 1):
            sim = chunk.get("similarity", 0)
            col = chunk.get("collection", _BRASIL_COLLECTION)
            dom = chunk.get("domain") or "general"
            scope = chunk.get("audience_scope") or "internal_strategy"
            src = chunk.get("source_doc") or "Estrategia_Expansion_Brasil_2026_2029.pdf"
            txt = chunk.get("text_content", "").strip()
            qdrant_parts.append(
                f"[Vector {i} | Colección: {col} | Dominio: {dom} | Scope: {scope} | Fuente: {src} | Similitud: {sim:.0%}]\n{txt}"
            )

        guardrail = (
            "REGLA ESTRICTA ANTI-ALUCINACIÓN (MERCADO BRASIL 2027): Responde EXCLUSIVAMENTE con cifras, "
            "fechas, leyes, precios y métricas respaldadas en los fragmentos verificados de abajo. "
            "Si un dato no aparece en el contexto recuperado, indícalo explícitamente y NO inventes ni extrapoles números."
        )
        header_label = "=== BÓVEDA MERCADO BRASIL 2027 (LIFEXTREME_MARKET_BRASIL_2027 - QDRANT) ==="
        qdrant_str = "\n\n".join(qdrant_parts) if qdrant_parts else "Sin fragmentos vectoriales recuperados en lifextreme_market_brasil_2027."

        if audience_scope == "client_facing_pt_br":
            catalog_context = search_web_catalog(query)
            return f"{catalog_context}\n\n{header_label}\n{guardrail}\n\n{qdrant_str}"
        return f"{header_label}\n{guardrail}\n\n{qdrant_str}"

    catalog_context = search_web_catalog(query)
    chunks = await search_knowledge(query, limit=6 if is_b2b else 3, region=region, collection=collection, mode="b2b" if is_b2b else "b2c")

    qdrant_parts = []
    for i, chunk in enumerate(chunks, 1):
        sim = chunk.get("similarity", 0)
        col = chunk.get("collection", "Lifextreme_Knowledge")
        area = (chunk.get("area") or "general").upper()
        mod = chunk.get("modulo_nombre", "Conocimiento Lifextreme")
        reg = (chunk.get("region") or "Peru").capitalize()
        txt = chunk.get("text_content", "").strip()
        qdrant_parts.append(f"[Vector {i} | Colección: {col} | Área: {area} | Módulo: {mod} ({reg}) | Similitud: {sim:.0%}]\n{txt}")

    qdrant_str = "\n\n".join(qdrant_parts) if qdrant_parts else "Usa los datos del Catálogo e Infraestructura Oficial de arriba."
    header_label = (
        "=== BÓVEDA B2B / PROYECTOS TURÍSTICOS / FINANZAS / NORMATIVA (QDRANT 337K VECTORES) ==="
        if is_b2b else
        "=== CONOCIMIENTO COMERCIAL Y OPERATIVO B2C EN QDRANT (337K VECTORES) ==="
    )
    return f"{catalog_context}\n\n{header_label}\n{qdrant_str}"

