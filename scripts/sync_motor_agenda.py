import json, os, re, urllib.request
from datetime import datetime, timezone

TODAY = datetime.now(timezone.utc).strftime("%Y-%m-%d")

def fetch_events():
    events = []
    for url in ["https://todocircuito.com", "https://todocircuito.com"]:
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "RoadCrewAgendaBot/1.0"})
            html = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", errors="ignore")
            plain = re.sub(r"<[^>]+>", " ", html)
            pattern = re.compile(r"((?:Tandas|Rodada|Curso|Pista abierta)[^.\n]{6,120})\.\s*Organizador:\s*([A-Za-z0-9ÁÉÍÓÚÑáéíóúñ ._-]{2,45}?)\s+el\s+(\d{1,2})\.(\d{1,2})\.(\d{4})", re.I)
            for m in pattern.finditer(plain):
                date_str = f"{m.group(5)}-{int(m.group(4)):02d}-{int(m.group(3)):02d}"
                if date_str < TODAY:
                    continue
                raw_title, org = m.group(1).strip(), m.group(2).strip()
                slug = re.sub(r"[^a-z0-9]+", "-", f"{date_str}-{raw_title}-{org}".lower())[:52]
                events.append({"id": f"bot-{slug}", "title": f"🏁 {raw_title} · {org}", "dateStr": date_str, "locationName": "Espanya / Europa", "description": f"Organitzat per {org}.", "url": url, "latitude": 41.57, "longitude": 2.2611, "category": "Trackday", "vehicleType": "Motos", "source": "github-bot"})
        except Exception as e:
            print("Warn:", e)
    return events

def main():
    items = fetch_events()
    print(f"[{TODAY}] Esdeveniments trobats: {len(items)}")
    sa_json = os.environ.get("FIREBASE_SERVICE_ACCOUNT", "").strip()
    if not sa_json:
        print("Mode simulació OK (afegeix FIREBASE_SERVICE_ACCOUNT als Secrets de GitHub per sincronitzar Firestore).")
        return
    import firebase_admin
    from firebase_admin import credentials, firestore
    firebase_admin.initialize_app(credentials.Certificate(json.loads(sa_json)))
    db = firestore.client()
    col = db.collection("motor_events")
    for snap in col.stream():
        d_str = str((snap.to_dict() or {}).get("dateStr") or "")
        if d_str and d_str < TODAY:
            snap.reference.delete()
    for ev in items[:80]:
        col.document(ev["id"]).set(ev, merge=True)

if __name__ == "__main__":
    main()
