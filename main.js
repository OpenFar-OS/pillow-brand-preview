/* Brand: IQCradle wordmark is inline SVG in index.html (header and footer). */

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasGsap = typeof window.gsap !== "undefined";
if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

/* ---------- loader ---------- */
const loader = document.getElementById("loader");
function hideLoader(){ loader.classList.add("done"); }
const imgsReady = Promise.all([...document.querySelectorAll(".p-img")].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
Promise.race([imgsReady, new Promise(r => setTimeout(r, 2500))]).then(() => { hideLoader(); intro(); });

/* ---------- nav ---------- */
const nav = document.getElementById("nav");
const onScrollNav = () => nav.classList.toggle("scrolled", window.scrollY > 24);
window.addEventListener("scroll", onScrollNav, { passive: true }); onScrollNav();

const burger = document.getElementById("burger");
const menu = document.getElementById("menu");
function setMenu(open){
  menu.classList.toggle("open", open);
  menu.setAttribute("aria-hidden", String(!open));
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.style.overflow = open ? "hidden" : "";
}
burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
menu.querySelectorAll("a,button").forEach(el => el.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", e => { if (e.key === "Escape") setMenu(false); });

/* smooth anchor scrolling that accounts for pinned sections */
function scrollToEl(sel){
  const el = document.querySelector(sel);
  if (!el) return;
  let y;
  if (hasGsap && window.ScrollTrigger) {
    const st = ScrollTrigger.getAll().find(t => t.trigger === el && t.pin);
    y = st ? st.start : el.getBoundingClientRect().top + window.scrollY;
  } else y = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: Math.max(0, y - (sel === "#pillows" || sel === "#top" ? 0 : 60)), behavior: reduce ? "auto" : "smooth" });
}
document.querySelectorAll('a[href^="#"], [data-go]').forEach(a => {
  a.addEventListener("click", e => {
    const sel = a.getAttribute("data-go") || a.getAttribute("href");
    if (!sel || sel === "#" || sel.length < 2) return;
    e.preventDefault();
    setMenu(false);
    setTimeout(() => scrollToEl(sel), 10);
    const n = a.getAttribute("data-nav");
    if (n === "insoles" || n === "braces") highlightCat(n);
  });
});
function highlightCat(n){
  const c = document.querySelector('.cat[data-cat="' + n + '"]');
  if (!c) return;
  setTimeout(() => { c.classList.remove("flash"); void c.offsetWidth; c.classList.add("flash"); }, 700);
}

/* ---------- toast & preview buttons ---------- */
const toast = document.getElementById("toast");
let toastT;
function showToast(msg){
  toast.textContent = msg; toast.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("show"), 3200);
}
document.querySelectorAll("[data-preview]").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.preview === "shop") showToast("Preview only — checkout isn't connected yet.");
  else if (b.dataset.preview === "guide") showToast("Preview only — the measurement guide for insoles isn't connected yet.");
  else if (b.dataset.preview === "fitting") showToast("Preview only — professional fitting appointments aren't connected yet.");
  else showToast("Preview only — we'll let you know when " + (b.dataset.catName || "this") + " launches.");
}));

/* ---------- hero intro ---------- */
const cards = gsap.utils ? gsap.utils.toArray("[data-card]") : [...document.querySelectorAll("[data-card]")];
let introDone = false;
function intro(){
  if (introDone) return; introDone = true;
  if (!hasGsap || reduce) {
    document.querySelectorAll(".reveal").forEach(r => { r.style.opacity = 1; r.style.transform = "none"; });
    if (reduce) { document.querySelector(".p-closed").style.opacity = 0; document.querySelector(".p-open").style.opacity = 1; }
    setupScroll();
    return;
  }
  const tl = gsap.timeline({ defaults: { ease: "power3.out" } });
  tl.from(".nav", { y: -30, opacity: 0, duration: .8 })
    .from(".hero-title .line-in", { yPercent: 110, duration: 1.1, stagger: .12 }, "-=.4")
    .from(".hero-anim", { y: 22, opacity: 0, duration: .8, stagger: .1 }, "-=.75")
    .from(".stage", { opacity: 0, scale: .92, y: 30, duration: 1.2 }, "-=1.1")
    .from(".fx", { opacity: 0, duration: 1 }, "-=.6")
    // cover opens during the intro to reveal the lattice
    .addLabel("open", "-=.3")
    .to(".p-open", { opacity: 1, duration: 1.4, ease: "power2.inOut" }, "open")
    .to(".p-closed", { opacity: 0, duration: 1.4, ease: "power2.inOut" }, "open")
    .fromTo(".p-closed", { clipPath: "inset(0 0 0 0)" }, { clipPath: "inset(0 0 0 0)" }, "open");
  // cards fly in one after another
  const from = [
    { x: -90, y: 40, rotation: -10 },
    { x: 90, y: -60, rotation: 8 },
    { x: 70, y: 80, rotation: 6 }
  ];
  cards.forEach((c, i) => {
    tl.from(c, { ...from[i], opacity: 0, scale: .7, duration: .95, ease: "back.out(1.4)" }, "open+=" + (0.55 + i * 0.28));
  });
  tl.add(() => {
    // gentle continuous float
    gsap.to("#pillow", { y: -18, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
    startHeroRotation();
    cards.forEach((c, i) => gsap.to(c, { y: i % 2 ? 8 : -8, duration: 2.6 + i * .4, ease: "sine.inOut", yoyo: true, repeat: -1 }));
    setupScroll();
  });
}

/* pointer tilt on desktop */
if (!reduce && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
  const stage = document.getElementById("stage");
  const tilt = document.getElementById("pillowTilt");
  stage.addEventListener("pointermove", e => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    gsap.to(tilt, { rotationY: "+=" + 0, x: x * 18, rotateX: -y * 8, duration: .8, ease: "power2.out", overwrite: "auto" });
  });
  stage.addEventListener("pointerleave", () => gsap.to(tilt, { x: 0, rotateX: 0, duration: 1, ease: "power2.out" }));
}


/* ---------- larger rotation of the approved pillow (perspective turn + swing) ---------- */
const ROT = { auto: null, drag: 0, dragging: false, idle: null };
function startHeroRotation(){
  if (!hasGsap || reduce) return;
  const stage = document.getElementById("stage");
  const spin = document.getElementById("pillowSpin");
  const shadow = document.querySelector(".stage-shadow");
  const hint = document.getElementById("rotHint");
  gsap.set(spin, { transformPerspective: 900, transformOrigin: "50% 55%" });
  stage.classList.add("rot-on");
  // a wide, clearly visible turn: swings from one side to the other and rocks in the picture plane
  ROT.auto = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut", duration: 3.4 } });
  gsap.set(spin, { rotationY: -34, rotationX: 8, rotationZ: -13 });
  ROT.auto.to(spin, { rotationY: 36, rotationX: -9, rotationZ: 15 });
  // light sweep that follows the turn
  gsap.fromTo(".sheen", { backgroundPosition: "130% 0", opacity: .0 }, { backgroundPosition: "-30% 0", opacity: 1, duration: 3.4, ease: "sine.inOut", repeat: -1, yoyo: true });
  gsap.to(shadow, { scaleX: 1.08, x: 14, duration: 3.4, ease: "sine.inOut", repeat: -1, yoyo: true });
  // once per cycle the cover closes and opens again, so the turn shows both states
  const cover = gsap.timeline({ repeat: -1, repeatDelay: 5.2, delay: 4 });
  cover.to(".p-closed", { opacity: 1, duration: 1.1, ease: "power2.inOut" })
       .to(".p-open", { opacity: 0, duration: 1.1, ease: "power2.inOut" }, "<")
       .to({}, { duration: 1.6 })
       .to(".p-open", { opacity: 1, duration: 1.2, ease: "power2.inOut" })
       .to(".p-closed", { opacity: 0, duration: 1.2, ease: "power2.inOut" }, "<");
  ROT.cover = cover;
  setTimeout(() => hint.classList.add("show"), 600);

  // drag to rotate
  let sx = 0, sy = 0, base = 0, moved = false, pid = null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  spin.addEventListener("pointerdown", e => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    pid = e.pointerId; sx = e.clientX; sy = e.clientY; moved = false;
    base = gsap.getProperty(spin, "rotationY");
  });
  spin.addEventListener("pointermove", e => {
    if (pid !== e.pointerId) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (!moved) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(dy)) return; // keep vertical swipes for scrolling
      moved = true; ROT.dragging = true; stage.classList.add("dragging");
      try { spin.setPointerCapture(pid); } catch (_) {}
      ROT.auto.pause(); cover.pause();
      hint.classList.remove("show");
    }
    const ry = clamp(base + dx * 0.32, -62, 62);
    gsap.set(spin, { rotationY: ry, rotationZ: ry * 0.36, rotationX: -ry * 0.18 });
  });
  const end = e => {
    if (pid !== e.pointerId) return;
    pid = null;
    if (!moved) return;
    ROT.dragging = false; stage.classList.remove("dragging");
    clearTimeout(ROT.idle);
    ROT.idle = setTimeout(() => {
      // glide back to the nearest point of the automatic swing, then continue
      const ry = gsap.getProperty(spin, "rotationY");
      const pr = Math.max(0, Math.min(1, (ry + 34) / 70));
      const k = pr * pr * (3 - 2 * pr); // sine.inOut easing of the swing
      gsap.to(spin, { rotationY: -34 + 70 * k, rotationZ: -13 + 28 * k, rotationX: 8 - 17 * k, duration: .9, ease: "power2.inOut",
        onComplete: () => { ROT.auto.pause(); ROT.auto.progress(pr); ROT.auto.play(); cover.play(); } });
    }, 1800);
  };
  spin.addEventListener("pointerup", end);
  spin.addEventListener("pointercancel", end);
}

/* ---------- scroll animations ---------- */
function setupScroll(){
  if (!hasGsap || !window.ScrollTrigger || reduce) {
    document.querySelectorAll(".reveal").forEach(r => { r.style.opacity = 1; r.style.transform = "none"; });
    document.querySelectorAll(".feat").forEach(f => f.classList.add("active"));
    document.body.classList.add("reduced");
    // static view: keep the airflow lines, hide the shower and the sleeper overlays
    const air = document.querySelector(".fv-air"); air.style.opacity = 1; air.classList.add("on");
    return;
  }
  const mm = gsap.matchMedia();

  // hero: pillow drifts and turns slightly as you scroll away; cards leave
  gsap.to("#pillow", {
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: .8 },
    rotation: -6, scale: .92, ease: "none"
  });
  gsap.to(".hero-copy", {
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom 30%", scrub: .6 },
    y: -60, opacity: .15, ease: "none"
  });
  gsap.to(".stage", {
    scrollTrigger: { trigger: ".hero", start: "40% top", end: "bottom top", scrub: .8 },
    y: 80, opacity: 0, ease: "none"
  });

  // features: pinned, three states driven by scroll
  const feats = [...document.querySelectorAll(".feat")];
  const bars = [...document.querySelectorAll(".feat-progress span")];
  const panels = { wash: document.querySelector(".fv-wash"), air: document.querySelector(".fv-air"), neck: document.querySelector(".fv-neck") };
  let current = -1;
  function setFeat(i){
    if (i === current) return; current = i;
    feats.forEach((f, k) => f.classList.toggle("active", k === i));
    bars.forEach((b, k) => b.classList.toggle("on", k <= i));
    [panels.wash, panels.air, panels.neck].forEach((pn, k) => {
      pn.classList.toggle("on", k === i);
      gsap.to(pn, { opacity: k === i ? 1 : 0, duration: .6 });
    });
    // each feature turns the pillow to a clearly different angle
    gsap.set("#fvSpin", { transformPerspective: 900, transformOrigin: "50% 55%" });
    const poses = [
      { rotationY: -16, rotationX: 6, rotationZ: -7, scale: 1.0, y: 0 },
      { rotationY: 32, rotationX: -8, rotationZ: 12, scale: 1.04, y: -6 },
      { rotationY: -6, rotationX: 2, rotationZ: -3, scale: 1.0, y: 6 }
    ];
    gsap.to("#fvSpin", { ...poses[i], duration: 1.5, ease: "power3.inOut", overwrite: "auto" });
    if (i === 0) {
      // cover zips off for rinsing: show the closed cover briefly, then open to the lattice being rinsed
      gsap.killTweensOf([".fv-closed", ".fv-open", ".wet-film"]);
      gsap.timeline()
        .to(".fv-closed", { opacity: 1, duration: .7, ease: "power2.inOut" })
        .to(".fv-open", { opacity: 0, duration: .7, ease: "power2.inOut" }, "<")
        .to({}, { duration: .9 })
        .to(".fv-open", { opacity: 1, duration: 1.0, ease: "power2.inOut" })
        .to(".fv-closed", { opacity: 0, duration: 1.0, ease: "power2.inOut" }, "<")
        .to(".wet-film", { opacity: 1, duration: 1.2 }, "-=.6");
    } else if (i === 1) {
      gsap.killTweensOf([".fv-closed", ".fv-open", ".wet-film"]);
      gsap.to(".fv-open", { opacity: 1, duration: .6 });
      gsap.to(".fv-closed", { opacity: 0, duration: .6 });
      gsap.to(".wet-film", { opacity: 0, duration: .6 });
    } else {
      // neck support: the contoured cover, so the shape that cradles the neck is visible
      gsap.killTweensOf([".fv-closed", ".fv-open", ".wet-film"]);
      gsap.to(".fv-closed", { opacity: 1, duration: .8, ease: "power2.inOut" });
      gsap.to(".fv-open", { opacity: 0, duration: .8, ease: "power2.inOut" });
      gsap.to(".wet-film", { opacity: 0, duration: .6 });
    }
    // neck support is shown on the closed, contoured pillow; the others show the open lattice
    if (i === 2) {
      // the pillow gives a little under the head, then holds
      gsap.fromTo("#fvPillow", { scaleY: 1 }, { keyframes: [{ scaleY: .95, scaleX: 1.015, duration: 1.4 }, { scaleY: 1.01, duration: .6 }, { scaleY: 1, duration: .5 }], delay: 1.6, ease: "sine.inOut", transformOrigin: "50% 85%" });
    }
  }
  ScrollTrigger.create({
    trigger: ".features", start: "top top", end: () => "+=" + window.innerHeight * (window.innerWidth < 981 ? 2.2 : 2.6),
    pin: ".features-pin", pinSpacing: true, scrub: false, anticipatePin: 1,
    onUpdate: self => setFeat(Math.min(2, Math.floor(self.progress * 3))),
    onEnter: () => setFeat(0), onEnterBack: () => setFeat(2),
    onLeaveBack: () => { current = -1; }
  });
  gsap.from(".features-head", { y: 40, opacity: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: ".features", start: "top 70%" } });
  gsap.from(".features-visual", { y: 60, opacity: 0, scale: .94, duration: 1.1, ease: "power3.out", scrollTrigger: { trigger: ".features", start: "top 70%" } });

  // generic reveals via IntersectionObserver (100% immune to pinned-section scroll offset shifts)
  const revealEls = [...document.querySelectorAll(".reveal")];
  const revealEl = el => {
    if (el.dataset.revealed) return;
    el.dataset.revealed = "1";
    gsap.to(el, { opacity: 1, y: 0, duration: .75, ease: "power3.out", overwrite: "auto" });
  };
  if ("IntersectionObserver" in window) {
    const revIO = new IntersectionObserver(entries => {
      entries.forEach(en => {
        if (en.isIntersecting) {
          revealEl(en.target);
          revIO.unobserve(en.target);
        }
      });
    }, { rootMargin: "0px 0px -4% 0px", threshold: 0.01 });
    revealEls.forEach(el => revIO.observe(el));
    // Also immediately reveal anything already above or inside the viewport on scroll
    const checkPassed = () => {
      const vh = window.innerHeight || 800;
      revealEls.forEach(el => {
        if (!el.dataset.revealed && el.getBoundingClientRect().top < vh * 0.98) {
          revealEl(el);
          revIO.unobserve(el);
        }
      });
    };
    window.addEventListener("scroll", checkPassed, { passive: true });
    checkPassed();
  } else {
    revealEls.forEach(revealEl);
  }
  ScrollTrigger.refresh();
}

/* ---------- quiz ---------- */
const QUESTIONS = [
  { q: "How do you usually sleep?", opts: [
    { t: "On my side", s: "Shoulder width matters most", v: "side", ico: "side" },
    { t: "On my back", s: "Neck curve matters most", v: "back", ico: "back" },
    { t: "I switch positions", s: "A balanced profile", v: "mix", ico: "mix" } ] },
  { q: "How firm is your mattress?", opts: [
    { t: "Soft", s: "You sink in a little", v: "soft", ico: "soft" },
    { t: "Medium", s: "Somewhere in between", v: "med", ico: "med" },
    { t: "Firm", s: "Very little sink", v: "firm", ico: "firm" } ] },
  { q: "What feel do you prefer?", opts: [
    { t: "Soft & cushioned", s: "Gentle, cloud-like", v: "plush", ico: "plush" },
    { t: "Balanced", s: "Support with a soft top", v: "bal", ico: "bal" },
    { t: "Firm & supportive", s: "Holds its shape", v: "firmfeel", ico: "firmfeel" } ] }
];
const ICONS = {
  side: '<svg viewBox="0 0 24 24"><circle cx="6" cy="9" r="2.2"/><path d="M9 11h6l3 4h3M4 16h16"/></svg>',
  back: '<svg viewBox="0 0 24 24"><circle cx="12" cy="5.5" r="2.2"/><path d="M12 8v8M8 11h8M9 20l3-4 3 4"/></svg>',
  mix: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.5-5.8L20 8.5M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.5 5.8L4 15.5M4 20v-4.5h4.5"/></svg>',
  soft: '<svg viewBox="0 0 24 24"><path d="M3 14c3-5 6-5 9 0s6 5 9 0"/><path d="M3 18h18"/></svg>',
  med: '<svg viewBox="0 0 24 24"><path d="M3 13c3-3 6-3 9 0s6 3 9 0"/><path d="M3 18h18"/></svg>',
  firm: '<svg viewBox="0 0 24 24"><path d="M3 12h18"/><path d="M3 18h18"/></svg>',
  plush: '<svg viewBox="0 0 24 24"><path d="M7 17a4 4 0 0 1-.5-8A5.5 5.5 0 0 1 17 8a3.5 3.5 0 0 1 .5 9z"/></svg>',
  bal: '<svg viewBox="0 0 24 24"><path d="M12 4v16M5 8h14M7 8l-3 6h6zM17 8l-3 6h6z"/></svg>',
  firmfeel: '<svg viewBox="0 0 24 24"><rect x="4" y="7" width="16" height="10" rx="3"/><path d="M8 7v10M16 7v10"/></svg>'
};
const quizBody = document.getElementById("quizBody");
const quizCount = document.getElementById("quizCount");
const stepBars = [...document.querySelectorAll(".qs")];
let answers = [];
let step = 0;

function animateIn(el){
  if (hasGsap && !reduce) gsap.fromTo(el, { opacity: 0, x: 30 }, { opacity: 1, x: 0, duration: .55, ease: "power3.out" });
}
function renderStep(){
  const Q = QUESTIONS[step];
  quizCount.textContent = "Question " + (step + 1) + " of 3";
  stepBars.forEach((b, i) => b.classList.toggle("active", i <= step));
  quizBody.innerHTML = '<h3 class="q-title">' + Q.q + '</h3><div class="opts">' +
    Q.opts.map((o, i) => '<button class="opt' + (answers[step] === o.v ? " sel" : "") + '" data-i="' + i + '"><span class="opt-ico">' + ICONS[o.ico] + '</span><span><strong>' + o.t + '</strong><small>' + o.s + '</small></span></button>').join("") +
    '</div>' + (step > 0 ? '<button class="quiz-back">← Back</button>' : "");
  quizBody.querySelectorAll(".opt").forEach(b => b.addEventListener("click", () => {
    const o = Q.opts[+b.dataset.i];
    answers[step] = o.v;
    b.classList.add("sel");
    setTimeout(() => { step++; if (step < 3) renderStep(); else renderResult(); }, reduce ? 0 : 260);
  }));
  const back = quizBody.querySelector(".quiz-back");
  if (back) back.addEventListener("click", () => { step--; renderStep(); });
  animateIn(quizBody);
}
function profile(){
  const [pos, mat, feel] = answers;
  let h = { side: 2, mix: 1, back: 0 }[pos] + { soft: -1, med: 0, firm: 1 }[mat];
  h = Math.max(0, Math.min(2, h));
  const height = ["Low", "Mid", "High"][h];
  const firmness = { plush: "Soft", bal: "Medium", firmfeel: "Firm" }[feel];
  const code = "FIT-" + ["L", "M", "H"][h] + { plush: "S", bal: "M", firmfeel: "F" }[feel];
  const hPct = [38, 62, 86][h], fPct = { plush: 32, bal: 58, firmfeel: 84 }[feel];
  const posName = { side: "side sleepers", back: "back sleepers", mix: "combination sleepers" }[pos];
  return { height, firmness, code, hPct, fPct, posName };
}
function renderResult(){
  const p = profile();
  quizCount.textContent = "Your result";
  stepBars.forEach(b => b.classList.add("active"));
  quizBody.innerHTML = '<div class="result">' +
    '<div class="result-code"><div class="code-badge">' + p.code + '</div><div><h3>' + p.height + ' profile · ' + p.firmness + '</h3><div class="sub">Your pillow code, matched for ' + p.posName + '</div></div></div>' +
    '<p class="desc">A ' + p.height.toLowerCase() + ' neck zone keeps your spine aligned in your usual position, with a ' + p.firmness.toLowerCase() + ' lattice feel throughout.</p>' +
    '<div class="bars"><div class="bar"><span>Height</span><i><b data-w="' + p.hPct + '"></b></i><span>' + p.height + '</span></div>' +
    '<div class="bar"><span>Firmness</span><i><b data-w="' + p.fPct + '"></b></i><span>' + p.firmness + '</span></div></div>' +
    '<div class="result-cta"><button class="btn btn-dark" data-preview="shop">Shop my fit</button><button class="btn btn-ghost" id="retake">Retake</button></div>' +
    '</div>';
  requestAnimationFrame(() => quizBody.querySelectorAll(".bar b").forEach(b => b.style.width = b.dataset.w + "%"));
  quizBody.querySelector('[data-preview]').addEventListener("click", () => showToast("Preview only — checkout isn't connected yet. Your code: " + p.code));
  quizBody.querySelector("#retake").addEventListener("click", () => { answers = []; step = 0; renderStep(); });
  animateIn(quizBody);
}
renderStep();

/* ---------- wash: flowing water drawn on canvas ---------- */
(function(){
  const cv = document.getElementById("waterCanvas");
  if (!cv) return;
  const ctx = cv.getContext("2d");
  let W = 0, H = 0, dpr = 1;
  function resize(){
    const r = cv.getBoundingClientRect();
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener("resize", resize);

  // geometry in fractions of the visual box; the shower head sits above
  const streams = [
    { x: .30, w: .022, ph: 0.0, sp: 1.00, end: .40 },
    { x: .365, w: .030, ph: 1.7, sp: 1.15, end: .36 },
    { x: .435, w: .026, ph: 3.1, sp: 0.95, end: .42 },
    { x: .50, w: .034, ph: 0.9, sp: 1.10, end: .35 },
    { x: .565, w: .025, ph: 2.4, sp: 1.05, end: .40 },
    { x: .625, w: .030, ph: 4.0, sp: 0.90, end: .37 },
    { x: .685, w: .020, ph: 5.2, sp: 1.20, end: .42 }
  ];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const drops = [];     // splashes and falling droplets
  const through = [];   // water running down through the lattice
  let last = performance.now(), t = 0, spawn = 0, spawnT = 0;

  function drop(x, y, vx, vy, r, life, kind){ drops.push({ x, y, vx, vy, r, life, age: 0, kind }); }

  function drawStream(s, time){
    const x0 = s.x * W;
    const y0 = -0.005 * H;
    const y1 = s.end * H;
    const w = Math.max(2.2, s.w * W * 0.34);
    const steps = 40;
    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const y = y0 + (y1 - y0) * u;
      const sway = Math.sin(u * 6 - time * 5 * s.sp + s.ph) * w * 0.9 * u;
      pts.push([x0 + sway, y]);
    }
    const path = () => { ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); };
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    // soft outer glow of the falling stream
    const gg = ctx.createLinearGradient(0, y0, 0, y1);
    gg.addColorStop(0, "rgba(120,180,228,.22)");
    gg.addColorStop(1, "rgba(100,165,220,.30)");
    path(); ctx.strokeStyle = gg; ctx.lineWidth = w * 2.6; ctx.stroke();
    // translucent water core
    const g = ctx.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(0, "rgba(95,165,220,.55)");
    g.addColorStop(1, "rgba(80,150,210,.72)");
    path(); ctx.strokeStyle = g; ctx.lineWidth = w; ctx.stroke();
    // thin bright highlight
    ctx.save(); ctx.translate(-w * 0.22, 0);
    path(); ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = Math.max(0.8, w * 0.28); ctx.stroke();
    ctx.restore();
    // beads of water travelling down the stream, which reads as flowing water
    for (let k = 0; k < 5; k++) {
      const u = ((time * 0.85 * s.sp + k / 5 + s.ph * 0.13) % 1);
      const y = y0 + (y1 - y0) * u;
      const sway = Math.sin(u * 6 - time * 5 * s.sp + s.ph) * w * 0.9 * u;
      const al = Math.min(1, u * 6) * 0.85;
      ctx.fillStyle = "rgba(235,246,255," + al + ")";
      ctx.beginPath(); ctx.ellipse(x0 + sway, y, w * 0.62, w * 1.15, 0, 0, Math.PI * 2); ctx.fill();
    }
    return [x0, y1];
  }

  function drawDrop(d){
    const a = Math.max(0, 1 - d.age / d.life);
    const r = d.r;
    const g = ctx.createRadialGradient(d.x - r * .35, d.y - r * .4, r * .1, d.x, d.y, r * 1.25);
    g.addColorStop(0, "rgba(255,255,255," + (0.95 * a) + ")");
    g.addColorStop(.45, "rgba(165,210,240," + (0.8 * a) + ")");
    g.addColorStop(1, "rgba(70,140,200," + (0.55 * a) + ")");
    ctx.fillStyle = g;
    ctx.beginPath();
    if (d.kind === "fall") { ctx.ellipse(d.x, d.y, r * .8, r * 1.25, 0, 0, Math.PI * 2); }
    else ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function frame(now){
    requestAnimationFrame(frame);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const panel = cv.parentElement;
    const visible = panel.classList.contains("on") && !reduce;
    if (!visible) { if (cv.dataset.cleared !== "1") { ctx.clearRect(0, 0, W, H); cv.dataset.cleared = "1"; } return; }
    cv.dataset.cleared = "0";
    const rr = cv.getBoundingClientRect();
    if (Math.abs(rr.width - W) > 1 || Math.abs(rr.height - H) > 1) resize();
    t += dt;
    ctx.clearRect(0, 0, W, H);

    const impacts = streams.map(s => drawStream(s, t));

    // splashes where streams hit the pillow
    spawn += dt;
    if (spawn > 0.036) {
      spawn -= 0.036;
      const [x, y] = impacts[Math.floor(Math.random() * impacts.length)];
      const dir = Math.random() < .5 ? -1 : 1;
      drop(x + rnd(-4, 4), y, dir * rnd(24, 104), -rnd(46, 146), rnd(1.8, 4.0), rnd(.55, .9), "splash");
    }
    spawnT += dt;
    if (spawnT > 0.22) {
      spawnT = 0;
      // water running through the lattice and dripping off the bottom
      through.push({ x: rnd(.40, .62) * W, y: rnd(.46, .52) * H, v: rnd(70, 120), r: rnd(2.2, 3.6), age: 0 });
      if (Math.random() < .7) drop(rnd(.30, .68) * W, .80 * H, rnd(-6, 6), rnd(20, 40), rnd(3, 5), 1.1, "fall");
      // beads running down the cover on the left
      if (Math.random() < .6) drop(rnd(.20, .32) * W, rnd(.48, .56) * H, rnd(-14, -4), rnd(30, 50), rnd(2.6, 4.2), 1.6, "bead");
    }

    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.age += dt;
      if (d.age > d.life) { drops.splice(i, 1); continue; }
      d.vy += (d.kind === "splash" ? 380 : 160) * dt;
      d.x += d.vx * dt; d.y += d.vy * dt;
      drawDrop(d);
    }
    for (let i = through.length - 1; i >= 0; i--) {
      const d = through[i];
      d.age += dt; d.y += d.v * dt; d.x += Math.sin(d.age * 6 + i) * 6 * dt;
      if (d.y > .80 * H) { through.splice(i, 1); continue; }
      const a = Math.min(1, d.age * 4) * Math.min(1, (.80 * H - d.y) / 30 + .2);
      const g = ctx.createLinearGradient(0, d.y - 16, 0, d.y + 6);
      g.addColorStop(0, "rgba(120,185,230,0)");
      g.addColorStop(1, "rgba(80,155,215," + (0.85 * a) + ")");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(d.x, d.y - 5, d.r * .7, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(210,235,250," + (0.8 * a) + ")";
      ctx.beginPath(); ctx.arc(d.x, d.y + 4, d.r, 0, Math.PI * 2); ctx.fill();
    }
  }
  requestAnimationFrame(frame);
})();


/* ---------- IQCradle: philosophy and product-line motion ---------- */
(function(){
  if (!hasGsap || reduce) { document.body.classList.add("no-motion"); return; }

  // philosophy: a measuring pulse travels from IQ to Cradle, then the ideas light up in turn
  const philo = document.querySelector(".philo");
  if (philo && window.ScrollTrigger) {
    const dot = philo.querySelector(".mj-dot");
    const scan = philo.querySelector(".mw-scan");
    const cells = [...philo.querySelectorAll(".iq-grid i")];
    const glow = philo.querySelector(".mw-curve-glow");
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 1.2, paused: true, defaults: { ease: "sine.inOut" } });
    if (scan) tl.fromTo(scan, { xPercent: -120, opacity: 0 }, { opacity: 1, duration: .3 }, 0)
                .to(scan, { xPercent: 120, duration: 1.4 }, .3)
                .to(scan, { opacity: 0, duration: .3 }, 1.4);
    if (cells.length) tl.fromTo(cells, { opacity: .12, scale: .6 }, { opacity: .9, scale: 1, duration: .5, stagger: { each: .025, from: "random" } }, .2)
                        .to(cells, { opacity: .28, duration: .9, stagger: { each: .012, from: "random" } }, 1.9);
    if (dot) tl.fromTo(dot, { attr: { cx: 4 }, opacity: 0 }, { opacity: 1, duration: .3 }, 1.5)
               .to(dot, { attr: { cx: 116 }, duration: 1.3 }, 1.6)
               .to(dot, { opacity: 0, duration: .3 }, 2.8);
    if (glow) tl.fromTo(glow, { strokeDashoffset: 100, opacity: 0 }, { opacity: 1, duration: .2 }, 2.6)
                .to(glow, { strokeDashoffset: -100, duration: 1.6 }, 2.6)
                .to(glow, { opacity: 0, duration: .3 }, 4.0);
    ScrollTrigger.create({ trigger: philo, start: "top 80%", end: "bottom 10%",
      onToggle: self => self.isActive ? tl.play() : tl.pause() });

    // measurement -> calculation -> 3D print
    const steps = [...philo.querySelectorAll(".pl-step")];
    const links = [...philo.querySelectorAll(".pl-link i")];
    if (steps.length) {
      const pt = gsap.timeline({ repeat: -1, repeatDelay: .8, paused: true });
      steps.forEach((st, i) => {
        pt.to(st, { duration: .01, onStart: () => st.classList.add("lit"), onReverseComplete: () => st.classList.remove("lit") }, i * 1.1);
        if (links[i]) pt.fromTo(links[i], { scaleX: 0 }, { scaleX: 1, duration: .9, ease: "power1.inOut" }, i * 1.1 + .2);
      });
      pt.to({}, { duration: 1.4 });
      pt.add(() => { steps.forEach(st => st.classList.remove("lit")); });
      pt.set(links, { scaleX: 0 });
      ScrollTrigger.create({ trigger: ".pipeline", start: "top 90%", end: "bottom 5%",
        onToggle: self => self.isActive ? pt.play() : pt.pause() });
    }
  }

  // product cards animation activation handled uniformly below
  // gentle pointer parallax on the product photos (desktop only)
  if (window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".cat-photo .pm-stage").forEach(st => {
      const img = st.querySelector("img");
      st.parentElement.addEventListener("pointermove", e => {
        const r = st.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        gsap.to(img, { x: x * 14, y: y * 10, rotationY: x * 6, rotationX: -y * 5, transformPerspective: 900, duration: .9, ease: "power2.out", overwrite: "auto" });
      });
      st.parentElement.addEventListener("pointerleave", () => gsap.to(img, { x: 0, y: 0, rotationY: 0, rotationX: 0, duration: 1.1, ease: "power2.out", overwrite: "auto" }));
    });
  }
})();



/* ---------- IQCradle Expanded Ecosystem, IQ Lab, Filters & Clinical Motion ---------- */
(function(){
  const grid = document.getElementById("iqLattice");
  const desc = document.getElementById("iqLabDesc");
  const metA = document.getElementById("iqMetA");
  const metB = document.getElementById("iqMetB");
  const metC = document.getElementById("iqMetC");
  const labA = document.getElementById("iqLabA");
  const labB = document.getElementById("iqLabB");
  const labC = document.getElementById("iqLabC");
  const modes = {
    sleep: {
      desc: "A softer open-cell cradle under the head transitions seamlessly into a higher-density neck bolster — printed as one continuous structure with zero glue seams.",
      a: "Soft", la: "Head cradle zone",
      b: "Firm", lb: "Cervical bolster",
      c: "Open", lc: "Breathable lattice",
      density: (c, r) => {
        if (c >= 7) return 0.92 - Math.abs(r - 2.5) * 0.08;
        if (c >= 5) return 0.58;
        return 0.25 + Math.abs(r - 2.5) * 0.05;
      }
    },
    arch: {
      desc: "Plantar pressure mapping concentrates resilient load-bearing cells beneath the medial arch while keeping heel strike cushioned and forefoot cells flexible.",
      a: "Cushioned", la: "Heel strike zone",
      b: "Structured", lb: "Medial arch core",
      c: "Flexible", lc: "Forefoot relief",
      density: (c, r) => {
        const distArch = Math.hypot((c - 5.5) / 2.6, (r - 2.5) / 2.0);
        return Math.max(0.22, Math.min(0.95, 1.0 - distArch * 0.42));
      }
    },
    seat: {
      desc: "Balanced load rings support the sit bones while a ventilated central relief channel stays plush and open for continuous thermal airflow.",
      a: "Balanced", la: "Sit-bone rings",
      b: "Plush", lb: "Tailbone channel",
      c: "Open", lc: "Thermal airflow",
      density: (c, r) => {
        const edge = Math.abs(c - 5.5) / 5.5;
        return Math.max(0.18, Math.min(0.9, 0.2 + edge * 0.72));
      }
    }
  };
  if (grid) {
    const cells = [];
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 12; c++) {
        const el = document.createElement("span");
        el.className = "iq-cell";
        el.dataset.c = c;
        el.dataset.r = r;
        grid.appendChild(el);
        cells.push(el);
      }
    }
    function applyMode(key) {
      const m = modes[key] || modes.sleep;
      if (desc) desc.textContent = m.desc;
      if (metA) metA.textContent = m.a;
      if (metB) metB.textContent = m.b;
      if (metC) metC.textContent = m.c;
      if (labA) labA.textContent = m.la;
      if (labB) labB.textContent = m.lb;
      if (labC) labC.textContent = m.lc;
      cells.forEach(el => {
        const c = +el.dataset.c, r = +el.dataset.r;
        const d = m.density(c, r);
        const scale = 0.62 + d * 0.38;
        const alpha = (0.08 + d * 0.56).toFixed(2);
        const br = Math.round(10 - d * 6) + "px";
        el.style.transform = "scale(" + scale.toFixed(2) + ")";
        el.style.background = "rgba(16,127,166," + alpha + ")";
        el.style.borderColor = d > 0.68 ? "#102B43" : "rgba(16,127,166,.55)";
        el.style.borderRadius = br;
      });
    }
    applyMode("sleep");
    document.querySelectorAll(".iq-mode").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".iq-mode").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        applyMode(btn.dataset.mode);
      });
    });
  }

  const filterBtns = document.querySelectorAll(".cf-btn");
  const cards = document.querySelectorAll(".cat-grid-expanded .cat");
  filterBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const f = btn.dataset.filter;
      filterBtns.forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      cards.forEach(card => {
        const match = f === "all" || card.dataset.group === f;
        card.classList.toggle("is-hidden", !match);
        if (match && window.gsap) gsap.to(card, { opacity: 1, y: 0, duration: .4, overwrite: "auto" });
      });
      if (window.ScrollTrigger) ScrollTrigger.refresh();
    });
  });

  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const stages = [...document.querySelectorAll(".clin-card .pm-stage, .cat-photo .pm-stage")];
    if ("IntersectionObserver" in window) {
      const pmIO = new IntersectionObserver(entries => {
        entries.forEach(en => en.target.classList.toggle("run", en.isIntersecting));
      }, { rootMargin: "80px 0px 80px 0px", threshold: 0.01 });
      stages.forEach(st => pmIO.observe(st));
    } else {
      stages.forEach(st => st.classList.add("run"));
    }
  }

  const ecoPipe = document.querySelector(".eco-pipeline");
  if (ecoPipe && window.gsap && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const steps = [...ecoPipe.querySelectorAll(".pl-step")];
    const links = [...ecoPipe.querySelectorAll(".pl-link i")];
    const vertical = () => window.matchMedia("(max-width: 860px)").matches;
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.9, paused: true });
    steps.forEach((st, i) => {
      tl.to(st, { duration: 0.01, onStart: () => st.classList.add("lit") }, i * 0.95);
      if (links[i]) {
        tl.fromTo(links[i],
          vertical() ? { scaleY: 0 } : { scaleX: 0 },
          vertical() ? { scaleY: 1, duration: 0.75, ease: "power1.inOut" } : { scaleX: 1, duration: 0.75, ease: "power1.inOut" },
          i * 0.95 + 0.18
        );
      }
    });
    tl.to({}, { duration: 1.5 });
    tl.add(() => steps.forEach(s => s.classList.remove("lit")));
    tl.set(links, { scaleX: 0, scaleY: 0 });
    if ("IntersectionObserver" in window) {
      const ecoIO = new IntersectionObserver(entries => {
        entries.forEach(en => en.isIntersecting ? tl.play() : tl.pause());
      }, { threshold: 0.1 });
      ecoIO.observe(ecoPipe);
    } else {
      tl.play();
    }
  }

  const extraMsgs = {
    "insole-guide": "Preview only — plantar measurement guide for IQCradle Custom 3D Insoles.",
    "cushion-guide": "Preview only — ergonomic seating fit guide for IQCradle Seat Cushions.",
    "cushions": "Preview only — IQCradle Zoned Lattice Seat Cushion details.",
    "clinical": "Preview only — institutional clinical dossier requests will connect at launch."
  };
  document.querySelectorAll("[data-preview]").forEach(btn => {
    const k = btn.dataset.preview;
    if (extraMsgs[k]) {
      btn.addEventListener("click", e => {
        e.stopImmediatePropagation();
        const t = document.getElementById("toast");
        if (t) {
          t.textContent = extraMsgs[k];
          t.classList.add("show");
          clearTimeout(window.__iqToast);
          window.__iqToast = setTimeout(() => t.classList.remove("show"), 3200);
        }
      }, true);
    }
  });
})();
