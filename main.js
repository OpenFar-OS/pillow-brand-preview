/* ===== BRAND NAME: change this one line to rename the whole site ===== */
const BRAND = "YOUR BRAND";
document.querySelectorAll("[data-brand]").forEach(el => { el.textContent = BRAND; });
document.title = BRAND + " — Support, shaped around you.";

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
    if (n === "insoles" || n === "support") highlightCat(n);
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
    gsap.to("#pillow", { y: -14, duration: 3.2, ease: "sine.inOut", yoyo: true, repeat: -1 });
    gsap.to("#pillowTilt", { rotationZ: 1.6, rotationY: 4, duration: 4.6, ease: "sine.inOut", yoyo: true, repeat: -1 });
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

/* ---------- scroll animations ---------- */
function setupScroll(){
  if (!hasGsap || !window.ScrollTrigger || reduce) {
    document.querySelectorAll(".reveal").forEach(r => { r.style.opacity = 1; r.style.transform = "none"; });
    document.querySelectorAll(".feat").forEach(f => f.classList.add("active"));
    document.querySelectorAll(".fv-panel").forEach(p => p.style.opacity = 1);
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
    gsap.to(panels.wash, { opacity: i === 0 ? 1 : 0, duration: .6 });
    gsap.to(panels.air, { opacity: i === 1 ? 1 : 0, duration: .6 });
    gsap.to(panels.neck, { opacity: i === 2 ? 1 : 0, duration: .6 });
    const poses = [
      { rotation: 0, scale: 1, y: 0 },
      { rotation: 3, scale: 1.04, y: -6 },
      { rotation: -4, scale: 1.02, y: 4 }
    ];
    gsap.to("#fvPillow", { ...poses[i], duration: 1, ease: "power3.out" });
    if (i === 2) {
      gsap.fromTo(".contour", { strokeDashoffset: 600 }, { strokeDashoffset: 0, duration: 1.4, ease: "power2.out" });
      gsap.fromTo(".arrows", { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: .8, delay: .6 });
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

  // generic reveals
  gsap.utils.toArray(".reveal").forEach((el, i) => {
    gsap.to(el, { opacity: 1, y: 0, duration: 1, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 86%" } });
  });
  gsap.utils.toArray(".cat").forEach((el, i) => {
    gsap.from(el.querySelector(".cat-media img"), { y: 40, scale: .9, duration: 1.1, delay: i * .08, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 85%" } });
  });
  gsap.from(".about-stats div", { y: 30, opacity: 0, stagger: .12, duration: .9, ease: "power3.out", scrollTrigger: { trigger: ".about-stats", start: "top 88%" } });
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
