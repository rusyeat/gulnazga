#!/usr/bin/env python3
"""ElevenLabs арқылы voice.mp3 пен voice.js жасайды (ffmpeg керек).
Қолдану: ELEVENLABS_API_KEY=... python3 tools/make_voice.py VOICE_ID [МОДЕЛЬ] [ҚАЙ_ПАПКАҒА]
Кілтті репозиторийге ешқашан салмаңыз."""
import array, base64, json, os, pathlib, subprocess, sys, urllib.error, urllib.request

# (эмоция белгісі, сөз). Белгі оқылмайды, тек дауыс мәнерін өзгертеді.
LINES = [
    ("[softly, lovingly]", "Гүлназым."),
    ("[tenderly]", "Махаббатым менің."),
    ("[sighs] [regretful]", "Кешірші мені, өтініш."),
    ("[warmly]", "Жанжүрегің сені қатты жақсы көреді."),
    ("[reassuring, gentle]", "Қорықпа сессиядан."),
    ("[sincere, hopeful]", "Сенің сессиядан аман-есен, жоғары өтуің үшін Алладан күнде сұраймын."),
    ("[confident, caring]", "Қандай қиыншылық болса да, жаныңнан табыламын сенің."),
    ("[voice breaking, pleading]", "Кешірші мені, ботам."),
    ("[emotional, heartfelt]", "Сені өте қатты сүйемін ғой."),
    ("[passionate]", "Әлем қираса да, басқа болса да,"),
    ("[softly, lovingly]", "сенің жаныңнан табыламын әрдайым."),
]
RATE = 44100
PAUSE = 0.6           # сөйлем арасындағы қосымша тыныс, сек


def pace(mp3, spans, path):
    """Әр жол біткен соңғы ең тыныш жерден кесіп, үзіліс қосады. Жаңа бастау уақыттарын қайтарады."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", "pipe:0", "-f", "s16le", "-ac", "1", "-ar", str(RATE), "pipe:1"],
                         input=mp3, stdout=subprocess.PIPE, check=True).stdout
    pcm, win = array.array("h", raw), RATE // 50
    out, times, prev = array.array("h"), [0.0], 0
    for i in range(1, len(spans)):
        end, st = spans[i - 1][1], spans[i][0]
        lo = max(prev, int(min(end - 0.05, st - 0.25) * RATE))
        hi = int(min(end + 0.6, st + 0.03) * RATE)
        cut = min(range(lo, max(lo + 1, hi - win), win // 4), key=lambda a: sum(x * x for x in pcm[a:a + win])) + win // 2
        out.extend(pcm[prev:cut])
        out.extend(array.array("h", bytes(2 * int(RATE * (PAUSE if LINES[i - 1][1].endswith(".") else 0.2)))))
        times.append(len(out) / RATE + max(0, st - cut / RATE - 0.3))
        prev = cut
    out.extend(pcm[prev:])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "s16le", "-ac", "1", "-ar", str(RATE), "-i", "pipe:0",
                    "-b:a", "128k", str(path)], input=out.tobytes(), check=True)
    return times, len(out) / RATE


def main():
    voice, model = sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "eleven_v4"
    root = pathlib.Path(sys.argv[3]) if len(sys.argv) > 3 else pathlib.Path(__file__).resolve().parent.parent
    text, pos = "", []
    for tag, line in LINES:
        text += ("\n" if text else "") + tag + " "
        pos.append((len(text), len(text) + len(line) - 1))
        text += line
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128",
        data=json.dumps({"text": text, "model_id": model}).encode(),
        headers={"Content-Type": "application/json", "xi-api-key": os.environ.get("ELEVENLABS_API_KEY", "placeholder")},
    )
    try:
        res = json.load(urllib.request.urlopen(req, timeout=180))
    except urllib.error.HTTPError as e:
        sys.exit(f"ElevenLabs {e.code}: {e.read().decode()[:500]}")
    al = res["alignment"]
    mp3 = base64.b64decode(res["audio_base64"])
    (root / "raw.json").write_text(json.dumps(al)) if len(sys.argv) > 3 else None
    if "".join(al["characters"]) != text:
        sys.exit("alignment мәтінмен сәйкес емес: " + "".join(al["characters"])[:200])
    spans = [(al["character_start_times_seconds"][a], al["character_end_times_seconds"][b]) for a, b in pos]
    times, total = pace(mp3, spans, root / "voice.mp3")
    lines = [{"t": round(t, 2), "text": l.replace("аман-есен", "аман\u2011есен")} for t, (_, l) in zip(times, LINES)]
    (root / "voice.js").write_text("window.VOICE = " + json.dumps(
        {"audio": "voice.mp3", "end": round(total + 1, 2), "lines": lines}, ensure_ascii=False, indent=2) + ";\n")
    print(model, "дайын:", round(total, 1), "сек")


if __name__ == "__main__":
    main()
