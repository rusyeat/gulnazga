const $ = id => document.getElementById(id);
const ask = $("ask"), question = $("question"), yes = $("yes"), no = $("no");
const letter = $("letter"), line = $("line"), again = $("again");

// lockNo: «Жоқ» қашып кетеді, басылмайды
const STEPS = [
  { q: "Сіз Гүлназсыз ба?", lockNo: true },
  { q: "Сіз Русланның қызысыз ба?", lockNo: true },
  { q: "Сіз Русланға ренжіп отырсыз ба?" },
  { q: "Сізге Русланның айтары бар", yes: "Тыңдау" }
];
let step = 0, dodges = 0, busy = false;
const wait = ms => new Promise(r => setTimeout(r, ms));

const audio = VOICE.audio ? new Audio(VOICE.audio) : null;
if (audio) audio.preload = "auto";

function show() {
  const s = STEPS[step];
  question.textContent = s.q;
  yes.textContent = s.yes || "Ия";
  yes.style.transform = "";
  no.hidden = !!s.yes;
  no.classList.remove("loose");
  no.style.transform = "";
  no.tabIndex = s.lockNo ? -1 : 0;
  dodges = 0;
  Flower.stage(step);
}

async function next() {
  if (busy) return;
  busy = true;
  if (step === STEPS.length - 1) play();      // дыбыс тікелей басудан іске қосылуы керек
  ask.classList.add("away");
  await wait(450);
  if (++step < STEPS.length) { show(); ask.classList.remove("away"); }
  else ask.hidden = true;
  busy = false;
}

function dodge(e) {
  if (!STEPS[step] || !STEPS[step].lockNo) return;
  if (e) e.preventDefault();
  if (busy) return;
  const r = no.getBoundingClientRect(), y = yes.getBoundingClientRect();
  if (!no.classList.contains("loose")) {
    no.classList.add("loose");
    no.style.transition = "none";
    no.style.transform = `translate(${r.left}px,${r.top}px)`;
    no.offsetWidth;
    no.style.transition = "";
  }
  const px = e && e.clientX != null ? e.clientX : r.left + r.width / 2;
  const py = e && e.clientY != null ? e.clientY : r.top + r.height / 2;
  const m = 16, W = innerWidth - r.width - m, H = innerHeight - r.height - m;
  let x, t, i = 0;
  do {
    x = m + Math.random() * Math.max(0, W - m);
    t = m + Math.random() * Math.max(0, H - m);
    const far = Math.hypot(x + r.width / 2 - px, t + r.height / 2 - py) > 170;
    const clear = x > y.right + 20 || x + r.width < y.left - 20 || t > y.bottom + 20 || t + r.height < y.top - 20;
    if (far && clear) break;
  } while (++i < 60);
  no.style.transform = `translate(${x}px,${t}px)`;
  yes.style.transform = `scale(${1 + Math.min(++dodges, 6) * 0.05})`;
}

yes.addEventListener("click", next);
no.addEventListener("click", e => STEPS[step].lockNo ? dodge(e) : next());
no.addEventListener("pointerenter", dodge);
no.addEventListener("pointerdown", dodge);
no.addEventListener("touchstart", dodge, { passive: false });
addEventListener("resize", () => { no.classList.remove("loose"); no.style.transform = ""; });

let run = 0;
async function play() {
  const id = ++run;
  again.hidden = true;
  line.textContent = "";
  let useAudio = !!audio, t0 = performance.now();
  if (audio) {
    audio.currentTime = 0;
    audio.play().catch(() => { useAudio = false; t0 = performance.now(); });
  }
  Flower.stage(4);
  letter.hidden = false;
  let shown = -1;
  (function tick() {
    if (id !== run) return;
    const t = useAudio ? audio.currentTime : (performance.now() - t0) / 1000 - 1;
    let i = -1;
    while (i + 1 < VOICE.lines.length && VOICE.lines[i + 1].t <= t) i++;
    if (i !== shown) {
      shown = i;
      line.classList.add("away");
      setTimeout(() => {
        if (id !== run || i < 0) return;
        line.textContent = VOICE.lines[i].text;
        line.classList.remove("away");
      }, i ? 300 : 0);
    }
    if (useAudio ? audio.ended : t > VOICE.end) { again.hidden = false; return; }
    requestAnimationFrame(tick);
  })();
}
again.addEventListener("click", play);
show();
