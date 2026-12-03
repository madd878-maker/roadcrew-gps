import os, re, json, urllib.request, hashlib, ssl
from datetime import datetime, timezone

FIREBASE_PROJECT_ID = os.environ.get("FIREBASE_PROJECT_ID", "roadcrew-61afa")
FIREBASE_API_KEY = os.environ.get("FIREBASE_API_KEY", "AIzaSyAFbdR6EPTvBHFZs5DYFUDkQE7F_z5MtJE")
def get_id_token():
    if not FIREBASE_API_KEY: return ""
    u = "https://" + "identitytoolkit." + "googleapis" + ".com/v1/accounts:signUp?key=" + FIREBASE_API_KEY
    r = urllib.request.Request(u, data=b'{"returnSecureToken":true}', headers={"Content-Type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=15).read().decode()).get("idToken", "")
ID_TOKEN = get_id_token()

FIRESTORE_BASE = "https://" + "firestore." + "googleapis" + ".com/v1/projects/" + FIREBASE_PROJECT_ID + "/databases/(default)/documents/motor_events"

CIRCUITS = {
    "montmelo": ("Circuit de Barcelona-Catalunya", 41.5700, 2.2611),
    "barcelona": ("Circuit de Barcelona-Catalunya", 41.5700, 2.2611),
    "alcarras": ("Circuit d'Alcarràs", 41.6139, 0.4494),
    "castelloli": ("Parcmotor Castellolí", 41.5644, 1.6744),
    "calafat": ("Circuit de Calafat", 40.9297, 0.8386),
    "motorland": ("MotorLand Aragón (Alcañiz)", 41.0783, -0.2075),
    "aragon": ("MotorLand Aragón (Alcañiz)", 41.0783, -0.2075),
    "cheste": ("Circuit Ricardo Tormo (Cheste)", 39.4858, -0.6281),
    "valencia": ("Circuit Ricardo Tormo (Cheste)", 39.4858, -0.6281),
    "jerez": ("Circuito de Jerez-Ángel Nieto", 36.7083, -6.0342),
    "jarama": ("Circuito del Jarama (Madrid)", 40.6171, -3.5856),
    "cartagena": ("Circuito de Cartagena", 37.6747, -1.0319),
    "navarra": ("Circuito de Navarra (Los Arcos)", 42.5608, -2.1642),
    "albacete": ("Circuito de Albacete", 39.0058, -1.7953),
    "andalucia": ("Circuito de Andalucía (Tabernas)", 37.0819, -2.2669),
    "almeria": ("Circuito de Almería (Tabernas)", 37.0836, -2.2683),
}

def match_circuit(text):
    low = text.lower()
    for key, info in CIRCUITS.items():
        if key in low:
            return info
    return ("Circuit a Espanya", 0.0, 0.0)

def fetch_todocircuito_trackdays():
    events = []
    today = datetime.now(timezone.utc).strftime("%Y-%m-%d")
    host = "www." + "todocircuito" + ".com"
    ctx = ssl._create_unverified_context()
    for path in ["/", "/calendario", "/noticias/rodadas-y-cursos-de-pilotaje"]:
        try:
            req = urllib.request.Request("https://" + host + path, headers={"User-Agent": "Mozilla/5.0"})
            html = urllib.request.urlopen(req, timeout=20, context=ctx).read().decode("latin-1", "ignore")
            items = re.findall(r'<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)</a>', html)
            plain = re.sub(r'<[^>]+>', ' ', html)
            for m in re.finditer(r'((?:Tandas|Rodada|Curso|Pista abierta)[^.]{8,110})\.\s*Organizador:\s*([A-Za-z0-9ÁÉÍÓÚÑáéíóúñ ._-]{2,45}?)\s+el\s+(\d{1,2})\.(\d{1,2})\.(\d{4})', plain, re.I):
                txt = f"{m.group(1)} ({m.group(2).strip()}) el {m.group(3)}.{m.group(4)}.{m.group(5)}"
                items.append(("/rodadas-en-circuito/", txt))
            for href, raw_inner in items:
                clean = re.sub(r"<[^>]+>", " ", raw_inner)
                clean = re.sub(r"\s+", " ", clean).strip()
                m_date = re.search(r"(\d{2})[./](\d{2})[./](\d{4})", clean)
                if not m_date or len(clean) < 12:
                    continue
                if not any(k in clean.lower() for k in ["tanda", "rodada", "curso", "circuito", "circuit", "motorland"]):
                    continue
                date_str = f"{m_date.group(3)}-{m_date.group(2)}-{m_date.group(1)}"
                if date_str < today:
                    continue
                full_url = href if href.startswith("http") else ("https://" + host + ("" if href.startswith("/") else "/") + href)
                loc_name, lat, lon = match_circuit(clean)
                title = clean[:115]
                doc_id = "auto-" + hashlib.md5(f"{date_str}-{title}".encode("utf-8")).hexdigest()[:16]
                if any(e["id"] == doc_id for e in events):
                    continue
                events.append({
                    "id": doc_id,
                    "title": title,
                    "dateStr": date_str,
                    "locationName": loc_name,
                    "description": f"Jornada de tandes / trackday a {loc_name}. Consulta nivells, horaris i inscripció al web oficial.",
                    "url": full_url,
                    "latitude": lat,
                    "longitude": lon,
                    "category": "Trackday",
                    "source": "auto",
                })
        except Exception as e:
            print("Avís lectura:", path, e)
    return events

def upsert_firestore_event(ev):
    doc_url = f"{FIRESTORE_BASE}?documentId={ev['id']}"
    payload = {
        "fields": {
            "title": {"stringValue": ev["title"]},
            "dateStr": {"stringValue": ev["dateStr"]},
            "locationName": {"stringValue": ev["locationName"]},
            "description": {"stringValue": ev["description"]},
            "url": {"stringValue": ev["url"]},
            "latitude": {"doubleValue": float(ev["latitude"])},
            "longitude": {"doubleValue": float(ev["longitude"])},
            "category": {"stringValue": ev["category"]},
            "source": {"stringValue": ev["source"]},
            "authorName": {"stringValue": "RoadCrew Agenda"},
        }
    }
    req = urllib.request.Request(doc_url, data=json.dumps(payload).encode("utf-8"), method="POST", headers={"Content-Type": "application/json"})
    urllib.request.urlopen(req, timeout=15).read()

if __name__ == "__main__":
    found = fetch_todocircuito_trackdays()
    for ev in found[:40]:
        try:
            upsert_firestore_event(ev)
        except Exception as err:
            print("Error desant:", ev["id"], err)
    print(f"Sincronitzats {len(found[:40])} trackdays futurs a Firestore.")
