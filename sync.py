import json, re, hashlib
from datetime import timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.parse import urlparse
from xml.etree import ElementTree as ET

FEED = "https://feeds.redcircle.com/1cbfd88e-9c60-4e7f-9168-46e0c7dc7b4a"
APPLE = "https://podcasts.apple.com/us/podcast/dantes-history/id1147372266"
DEST = Path(__file__).parent / "site/archive.js"
PREFIX = "const archive = "

def parse(raw):
    if b"<!DOCTYPE" in raw.upper():
        raise ValueError("Unexpected XML document type")
    entries = {}
    for item in ET.fromstring(raw).findall("./channel/item"):
        audio = item.find("enclosure")
        if audio is None:
            continue
        url = audio.attrib["url"]
        parsed = urlparse(url)
        if parsed.scheme != "https" or not (parsed.hostname or "").endswith(".redcircle.com"):
            raise ValueError("Unexpected audio host")
        title = (item.findtext("title") or "").strip()
        guid = hashlib.sha256((item.findtext("guid") or url).encode()).hexdigest()
        date = parsedate_to_datetime(item.findtext("pubDate")).astimezone(timezone.utc).isoformat()
        match = re.fullmatch(r"(Inferno|Purgatorio|Paradiso)\s*:\s*Canto\s+(\d+)\s*[-–—:]\s*(.+)", title, re.I)
        if match:
            book, canto, title = match.groups()
            book, canto = book.title(), int(canto)
            key = str(canto) if book == "Inferno" else f"{book.lower()}-{canto}"
            label = f"{book} · Canto {canto}"
        else:
            key = "episode-" + guid[:16]
            label = "Special episode"
        if key in entries:
            if entries[key]["guid"] == guid:
                continue
            key = "episode-" + guid[:16]
        if not title:
            raise ValueError("Empty title")
        entries[key] = dict(n=int(key) if key.isdigit() else key, label=label,
                            title=title, audio=url, url=APPLE, date=date, guid=guid)
    return sorted(entries.values(), key=lambda e: e["date"])

if __name__ == "__main__":
    with urlopen(Request(FEED, headers={"User-Agent":"DantesHistoryWebsite/1.0"}), timeout=40) as response:
        data = parse(response.read(8_000_000))
    old = json.loads(DEST.read_text(encoding="utf-8").removeprefix(PREFIX))
    if len(data) < len(old) or not set(range(1,31)).issubset({e["n"] for e in data}):
        raise ValueError("Incomplete RedCircle feed. Keeping the published archive.")
    print(len(data), "episodes. Latest:", data[-1]["title"])
    DEST.write_text(PREFIX + json.dumps(data, indent=2, ensure_ascii=False) + "\n",encoding="utf-8")
