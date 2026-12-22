#!/usr/bin/env python3
"""ElevenLabs арқылы voice.mp3 пен voice.js жасайды.
Қолдану: ELEVENLABS_API_KEY=... python3 tools/make_voice.py VOICE_ID
Кілтті репозиторийге ешқашан салмаңыз."""
import array, base64, json, os, pathlib, subprocess, sys, urllib.error, urllib.request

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
RATE = 44100
PAUSE = 0.75          # сөйлем арасындағы қосымша тыныс, сек


def pace(mp3, starts, path):
    """Әр жолдың алдындағы ең тыныш жерден кесіп, үзіліс қосады. Жаңа бастау уақыттарын қайтарады."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", str(RATE), "pipe:1"],
                         input=mp3, stdout=subprocess.PIPE, check=True).stdout
    pcm, win = array.array("h", raw), RATE // 50
    out, times, prev = array.array("h"), [0.0], 0
    for i, st in enumerate(starts[1:], 1):
        lo, hi = max(prev, int((st - 0.4) * RATE)), int((st + 0.06) * RATE)
        cut = min(range(lo, hi - win, win // 4), key=lambda a: sum(x * x for x in pcm[a:a + win])) + win // 2
        out.extend(pcm[prev:cut])
        out.extend(array.array("h", bytes(2 * int(RATE * (PAUSE if LINES[i - 1].endswith(".") else 0.3)))))
        times.append(len(out) / RATE)
        prev = cut
    out.extend(pcm[prev:])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-i", "pipe:0",
                    "-b:a", "128k", str(path)], input=out.tobytes(), check=True)
    return times, len(out) / RATE


def save(mp3, starts):
    times, total = pace(mp3, starts, root / "voice.mp3")
    lines = [{"t": round(t, 2), "text": l.replace("аман-есен", "аман\u2011есен")} for t, l in zip(times, LINES)]
    (root / "voice.js").write_text("window.VOICE = " + json.dumps(
        {"audio": "voice.mp3", "end": round(total + 1, 2), "lines": lines}, ensure_ascii=False, indent=2) + ";\n")
    print("дайын:", round(total, 1), "сек")


root = pathlib.Path(__file__).resolve().parent.parent
def main():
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
    assert "".join(al["characters"]) == text, "alignment мәтінмен сәйкес емес"
    starts, pos = [], 0
    for l in LINES:
        starts.append(al["character_start_times_seconds"][pos])
        pos += len(l) + 1
    save(base64.b64decode(res["audio_base64"]), starts)


if __name__ == "__main__":
    main()
