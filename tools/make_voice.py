#!/usr/bin/env python3
"""ElevenLabs арқылы voice.mp3 пен voice.js жасайды.
Қолдану: ELEVENLABS_API_KEY=... python3 tools/make_voice.py VOICE_ID
Кілтті репозиторийге ешқашан салмаңыз."""
import base64, json, os, pathlib, sys, urllib.error, urllib.request

LINES = [
    "Гүлназым.",
    "Махаббатым менің.",
    "Кешірші мені, өтініш.",
    "Жанжүрегің сені қатты жақсы көреді.",
    "Қорықпа сессиядан.",
    "Сенің сессиядан аман-есен, жоғары өтуің үшін Алладан күнде сұраймын.",
    "Қандай қиыншылық болса да, жаныңнан табыламын сенің.",
    "Кешірші мені, ботам.",
    "Сені өте қатты сүйемін ғой.",
    "Әлем қираса да, басқа болса да,",
    "сенің жаныңнан табыламын әрдайым.",
]
root = pathlib.Path(__file__).resolve().parent.parent
text = "\n".join(LINES)
req = urllib.request.Request(
    f"https://api.elevenlabs.io/v1/text-to-speech/{sys.argv[1]}/with-timestamps?output_format=mp3_44100_128",
    data=json.dumps({"text": text, "model_id": "eleven_v3"}).encode(),
    headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder")},
)
try:
    res = json.load(urllib.request.urlopen(req, timeout=180))
except urllib.error.HTTPError as e:
    sys.exit(f"ElevenLabs {e.code}: {e.read().decode()[:500]}")

al = res["alignment"]
chars, starts, ends = al["characters"], al["character_start_times_seconds"], al["character_end_times_seconds"]
assert "".join(chars) == text, "alignment мәтінмен сәйкес емес"
out, pos = [], 0
for l in LINES:
    out.append({"t": round(max(0, starts[pos] - 0.3), 2), "text": l.replace("аман-есен", "аман\u2011есен")})
    pos += len(l) + 1
out[0]["t"] = 0
(root / "voice.mp3").write_bytes(base64.b64decode(res["audio_base64"]))
(root / "voice.js").write_text("window.VOICE = " + json.dumps(
    {"audio": "voice.mp3", "end": round(ends[-1] + 1, 2), "lines": out}, ensure_ascii=False, indent=2) + ";\n")
print("дайын:", round(ends[-1], 1), "сек")
