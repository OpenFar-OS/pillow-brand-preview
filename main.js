/* Brand: IQCradle wordmark is inline SVG in index.html (header and footer). */

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const hasGsap = typeof window.gsap !== "undefined";
if (hasGsap && window.ScrollTrigger) gsap.registerPlugin(ScrollTrigger);

/* ---------- loader ---------- */
const loader = document.getElementById("loader");
function hideLoader(){ if (loader) loader.classList.add("done"); }
const imgsReady = Promise.all([...document.querySelectorAll(".p-img")].map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
Promise.race([imgsReady, new Promise(r => setTimeout(r, 2500))]).then(() => { hideLoader(); intro(); });

/* ---------- nav ---------- */
const nav = document.getElementById("nav");
const onScrollNav = () => { if (nav) nav.classList.toggle("scrolled", window.scrollY > 24); };
window.addEventListener("scroll", onScrollNav, { passive: true }); onScrollNav();

const burger = document.getElementById("burger");
const menu = document.getElementById("drawer") || document.getElementById("menu");
function setMenu(open){
  if (!menu || !burger) return;
  menu.classList.toggle("open", open);
  menu.setAttribute("aria-hidden", String(!open));
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.style.overflow = open ? "hidden" : "";
}
if (burger && menu) burger.addEventListener("click", () => setMenu(!menu.classList.contains("open")));
(menu ? menu.querySelectorAll("a,button") : []).forEach(el => el.addEventListener("click", () => setMenu(false)));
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

/* ---------- toast & note buttons ---------- */
const toast = document.getElementById("toast");
let toastT;
function showToast(msg){
  if (!toast) return;
  toast.textContent = msg; toast.classList.add("show");
  clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove("show"), 3200);
}
document.querySelectorAll("[data-note]").forEach(b => b.addEventListener("click", () => {
  if (b.dataset.note === "shop") showToast("To order, our team is happy to help — email sales@iqcradle.com.");
  else if (b.dataset.note === "guide") showToast("For a personal insole measurement, email support@iqcradle.com.");
  else if (b.dataset.note === "fitting") showToast("To book a professional fitting, email support@iqcradle.com.");
  else showToast("For details on " + (b.dataset.catName || "this product") + ", email info@iqcradle.com.");
}));

/* ---------- hero intro ---------- */
const cards = (hasGsap && gsap.utils) ? gsap.utils.toArray("[data-card]") : [...document.querySelectorAll("[data-card]")];
var introDone = false;
function intro(){
  if (introDone) return; introDone = true;
  if (!document.querySelector(".hero")) {
    if (hasGsap && !reduce) gsap.from(".nav", { y: -30, opacity: 0, duration: .8, clearProps: "all" });
    setupScroll();
    return;
  }
  if (!hasGsap || reduce) {
    document.querySelectorAll(".reveal").forEach(r => { r.style.opacity = 1; r.style.transform = "none"; });
    if (reduce) { const pc = document.querySelector(".p-closed"), po = document.querySelector(".p-open"); if (pc) pc.style.opacity = 0; if (po) po.style.opacity = 1; }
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
  if (stage && tilt) {
  stage.addEventListener("pointermove", e => {
    const r = stage.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
    gsap.to(tilt, { rotationY: "+=" + 0, x: x * 18, rotateX: -y * 8, duration: .8, ease: "power2.out", overwrite: "auto" });
  });
  stage.addEventListener("pointerleave", () => gsap.to(tilt, { x: 0, rotateX: 0, duration: 1, ease: "power2.out" }));
  }
}


/* ---------- larger rotation of the approved pillow (perspective turn + swing) ---------- */
const ROT = { auto: null, drag: 0, dragging: false, idle: null };
function startHeroRotation(){
  if (!hasGsap || reduce) return;
  if (!document.getElementById("stage") || !document.getElementById("pillowSpin")) return;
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
    const air = document.querySelector(".fv-air"); if (air) { air.style.opacity = 1; air.classList.add("on"); }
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
  if (document.querySelector(".features")) {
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
  }

  // generic reveals via IntersectionObserver (100% immune to pinned-section scroll offset shifts)
  const revealEls = [...document.querySelectorAll(".reveal")];
  const revealEl = el => {
    if (el.dataset.revealed) return;
    el.dataset.revealed = "1";
    gsap.to(el, { opacity: 1, y: 0, duration: .5, ease: "power3.out", overwrite: "auto" });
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


/* ---------- IQCradle Biometric Fit Builder ---------- */
(function(){
  const root = document.getElementById("fitBuilder");
  if (!root) return;
  const stepsEl = document.getElementById("fbSteps");
  const diagram = document.getElementById("fbDiagram");
  const liveSpecs = document.getElementById("fbLiveSpecs");
  const liveHint = document.getElementById("fbLiveHint");
  const liveCode = document.getElementById("fbLiveCode");
  const countEl = document.getElementById("fbCount");
  const revealBtn = document.getElementById("fbReveal");
  const resultEl = document.getElementById("fbResult");
  const dots = [...root.querySelectorAll(".fb-dots i")];
  const tabs = [...root.querySelectorAll(".fb-tab")];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const ic = {
    warm:'<svg viewBox="0 0 48 32"><circle cx="24" cy="16" r="7"/><path d="M24 3v4M24 25v4M11 16h4M33 16h4M15 7l3 3M30 22l3 3M33 7l-3 3M18 22l-3 3"/></svg>',
    cool:'<svg viewBox="0 0 48 32"><path d="M24 3v26M13 9l22 14M35 9L13 23M24 3l-3 3M24 3l3 3M24 29l-3-3M24 29l3-3"/></svg>',
    screen:'<svg viewBox="0 0 48 32"><rect x="13" y="4" width="22" height="16" rx="2"/><path d="M19 26h10M24 20v6"/></svg>',

    side:'<svg viewBox="0 0 48 32"><path d="M4 26h40"/><circle cx="11" cy="17" r="4"/><path d="M15 19c6 1 9-3 15-2 5 1 8 4 14 4"/><path d="M20 22c3 3 8 3 11 0"/></svg>',
    back:'<svg viewBox="0 0 48 32"><path d="M4 26h40"/><circle cx="10" cy="18" r="4"/><path d="M14 21h24l6-3"/></svg>',
    mix:'<svg viewBox="0 0 48 32"><path d="M14 9a12 12 0 0 1 20 0"/><path d="M34 4v5h-5"/><path d="M34 23a12 12 0 0 1-20 0"/><path d="M14 28v-5h5"/></svg>',
    narrow:'<svg viewBox="0 0 48 32"><circle cx="24" cy="7" r="4"/><path d="M19 29v-9c0-4 2-6.5 5-6.5s5 2.5 5 6.5v9"/><path d="M13 18h22M13 15.5v5M35 15.5v5" stroke="#107FA6"/></svg>',
    avg:'<svg viewBox="0 0 48 32"><circle cx="24" cy="7" r="4"/><path d="M15.5 29v-9c0-4 3.8-6.5 8.5-6.5s8.5 2.5 8.5 6.5v9"/><path d="M8 18h32M8 15.5v5M40 15.5v5" stroke="#107FA6"/></svg>',
    broad:'<svg viewBox="0 0 48 32"><circle cx="24" cy="7" r="4"/><path d="M12 29v-9c0-4 5.4-6.5 12-6.5s12 2.5 12 6.5v9"/><path d="M3 18h42M3 15.5v5M45 15.5v5" stroke="#107FA6"/></svg>',
    soft:'<svg viewBox="0 0 48 32"><path d="M6 22c6-12 12-12 18 0s12 12 18 0"/></svg>',
    firm:'<svg viewBox="0 0 48 32"><path d="M6 20c6-5 12-5 18 0s12 5 18 0"/><path d="M6 26h36"/></svg>',
    low:'<svg viewBox="0 0 48 32"><path d="M4 22c10 0 14-2 22-2s12 2 18 2"/><path d="M4 27h40" stroke-dasharray="2 3"/></svg>',
    neutral:'<svg viewBox="0 0 48 32"><path d="M4 24c8 0 10-10 20-10s12 10 20 10"/></svg>',
    high:'<svg viewBox="0 0 48 32"><path d="M4 26c8 0 10-20 20-20s12 20 20 20"/></svg>',
    walk:'<svg viewBox="0 0 48 32"><circle cx="25" cy="5" r="3"/><path d="M25 9l-3 9 6 5 1 7M22 18l-6 5-2 7M24 12l7 4"/></svg>',
    stand:'<svg viewBox="0 0 48 32"><circle cx="24" cy="5" r="3"/><path d="M24 9v12M24 21l-4 9M24 21l4 9M18 13h12"/></svg>',
    sport:'<svg viewBox="0 0 48 32"><circle cx="29" cy="5" r="3"/><path d="M27 9l-6 7 7 4-2 9M21 16l-8 3M26 12l8 3 5-2"/></svg>',
    archpain:'<svg viewBox="0 0 48 32"><path d="M16 3c6 0 8 4 8 9 0 4-2 7-2 11s-2 6-6 6-7-3-7-7 2-6 2-10-1-9 5-9z"/><circle cx="17" cy="16" r="3" class="mk"/></svg>',
    heelpain:'<svg viewBox="0 0 48 32"><path d="M16 3c6 0 8 4 8 9 0 4-2 7-2 11s-2 6-6 6-7-3-7-7 2-6 2-10-1-9 5-9z"/><circle cx="16" cy="25" r="3" class="mk"/></svg>',
    forepain:'<svg viewBox="0 0 48 32"><path d="M16 3c6 0 8 4 8 9 0 4-2 7-2 11s-2 6-6 6-7-3-7-7 2-6 2-10-1-9 5-9z"/><circle cx="17" cy="7" r="3" class="mk"/></svg>',
    allpain:'<svg viewBox="0 0 48 32"><path d="M16 3c6 0 8 4 8 9 0 4-2 7-2 11s-2 6-6 6-7-3-7-7 2-6 2-10-1-9 5-9z"/><path d="M16 7v18" stroke-dasharray="2 3"/></svg>'
  };

  const DATA = {
    pillow: {
      label: "Contour Pillow",
      steps: [
        { key:"posture", title:"Sleep posture", opts:[
          {v:"side", t:"Side sleeper", s:"Shoulder-to-neck gap", ico:"side"},
          {v:"back", t:"Back sleeper", s:"Natural neck curve", ico:"back"},
          {v:"mix", t:"I switch", s:"Back & side modes", ico:"mix"}]},
        { key:"build", title:"Shoulder build", opts:[
          {v:"narrow", t:"Narrow", s:"Lower neck zone", ico:"narrow"},
          {v:"average", t:"Average", s:"Balanced neck zone", ico:"avg"},
          {v:"broad", t:"Broad", s:"Higher neck zone", ico:"broad"}]},
        { key:"feel", title:"Comfort preference", opts:[
          {v:"soft", t:"Soft", s:"Gentle, enveloping", ico:"soft"},
          {v:"firm", t:"Firm", s:"Holds its shape", ico:"firm"}]},
        { key:"climate", title:"Climate & thermal feel", opts:[
          {v:"warm", t:"Warm or humid", s:"Prioritize airflow", ico:"warm"},
          {v:"cool", t:"Cool or dry", s:"Balanced airflow", ico:"cool"},
          {v:"mild", t:"Mild / varies", s:"Adaptable comfort", ico:"mix"}]},
        { key:"strain", title:"Daily neck strain & sleep sensitivity", opts:[
          {v:"screen", t:"Desk & screens", s:"Cervical unloading", ico:"screen"},
          {v:"light", t:"Light sleeper", s:"Softer head cradle", ico:"soft"},
          {v:"heat", t:"Sleep warm", s:"Open-cell airflow", ico:"warm"},
          {v:"steady", t:"Generally settled", s:"Balanced zones", ico:"avg"}]}
      ]
    },
    insole: {
      label: "Custom 3D Insoles",
      steps: [
        { key:"arch", title:"Arch profile", opts:[
          {v:"low", t:"Low / flat", s:"Needs firm arch hold", ico:"low"},
          {v:"neutral", t:"Neutral", s:"Balanced arch", ico:"neutral"},
          {v:"high", t:"High arch", s:"Needs cradled arch", ico:"high"}]},
        { key:"activity", title:"Main activity", opts:[
          {v:"walk", t:"Everyday walking", s:"Daily shoes", ico:"walk"},
          {v:"stand", t:"Long hours standing", s:"Work & travel", ico:"stand"},
          {v:"sport", t:"Sport & running", s:"Higher impact", ico:"sport"}]},
        { key:"focus", title:"Foot comfort focus", opts:[
          {v:"arch", t:"Arch fatigue", s:"Arch support", ico:"archpain"},
          {v:"heel", t:"Heel impact", s:"Shock absorption", ico:"heelpain"},
          {v:"fore", t:"Forefoot pressure", s:"Decompression", ico:"forepain"},
          {v:"all", t:"General comfort", s:"Balanced zones", ico:"allpain"}]},
        { key:"climate", title:"Climate & thermal feel", opts:[
          {v:"warm", t:"Warm or humid", s:"Prioritize ventilation", ico:"warm"},
          {v:"cool", t:"Cool or dry", s:"Balanced ventilation", ico:"cool"},
          {v:"mild", t:"Mild / varies", s:"Adaptable comfort", ico:"mix"}]},
        { key:"quality", title:"Daily routine & sensitivity", opts:[
          {v:"stand", t:"Long hours on feet", s:"Sustained cushioning", ico:"stand"},
          {v:"heat", t:"Feet run warm", s:"Open lattice airflow", ico:"warm"},
          {v:"sens", t:"Sensitive feet", s:"Softer surface feel", ico:"soft"},
          {v:"steady", t:"Generally settled", s:"Balanced zones", ico:"neutral"}]}
      ]
    }
  };

  let product = "pillow";
  const answers = { pillow:{}, insole:{} };

  function total(){ return DATA[product].steps.length; }
  function chosen(){ const A = answers[product]; return DATA[product].steps.filter(s => A[s.key]).length; }

  function renderSteps(){
    const D = DATA[product], A = answers[product];
    stepsEl.innerHTML = D.steps.map((st, i) =>
      '<fieldset class="fb-step' + (A[st.key] ? " done" : "") + '"><legend><span>0' + (i+1) + '</span>' + st.title + '<i class="fb-check" aria-hidden="true">✓</i></legend>' +
      '<div class="fb-opts fb-opts-' + st.opts.length + '" role="radiogroup" aria-label="' + st.title + '">' +
      st.opts.map(o => '<button type="button" class="fb-opt' + (A[st.key] === o.v ? " sel" : "") + '" role="radio" aria-checked="' + (A[st.key] === o.v) + '" data-key="' + st.key + '" data-v="' + o.v + '">' +
        '<span class="fb-ico">' + ic[o.ico] + '</span><strong>' + o.t + '</strong><small>' + o.s + '</small></button>').join("") +
      '</div></fieldset>').join("");
    stepsEl.querySelectorAll(".fb-opt").forEach(b => b.addEventListener("click", () => {
      A[b.dataset.key] = b.dataset.v;
      const fs = b.closest(".fb-step");
      fs.querySelectorAll(".fb-opt").forEach(x => { const on = x === b; x.classList.toggle("sel", on); x.setAttribute("aria-checked", on); });
      fs.classList.add("done");
      b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop");
      updateLive();
      if (chosen() === total()) {
        revealBtn.classList.add("ready");
        if (window.innerWidth <= 900) setTimeout(() => document.getElementById("fbLive").scrollIntoView({behavior: reduce ? "auto" : "smooth", block:"nearest"}), 250);
      }
    }));
  }

  /* ---- live diagram ---- */
  function lattice(x, y, w, h, cols, rows, densityFn, color){
    let out = "";
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const cx = x + (c + .5) * w / cols, cy = y + (r + .5) * h / rows;
      const d = densityFn(c / (cols - 1), r / (rows - 1));
      const rad = Math.max(1.2, (w / cols) * (0.42 - d * 0.22));
      out += '<circle cx="' + cx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="' + rad.toFixed(1) + '" fill="' + color + '" fill-opacity="' + (0.25 + d * 0.7).toFixed(2) + '"/>';
    }
    return out;
  }
  function pillowDiagram(){
    const A = answers.pillow;
    const loftMap = { side: 1, back: -1, mix: 0 };
    const buildMap = { narrow: -1, average: 0, broad: 1 };
    const loft = (A.posture ? loftMap[A.posture] : 0) + (A.build ? buildMap[A.build] : 0);
    const neck = 62 - Math.max(-2, Math.min(2, loft)) * 9; // smaller y = higher
    const firm = A.feel === "firm" ? 1 : A.feel === "soft" ? 0 : .5;
    const sideMode = A.posture === "side" || A.posture === "mix";
    const headDip = A.feel === "soft" ? 84 : 78;
    const path = 'M30 150 C30 118, 40 ' + (neck + 40) + ', 62 ' + neck + ' C 86 ' + (neck - 10) + ', 104 ' + (neck + 6) + ', 128 ' + (neck + 18) +
      ' C 170 ' + (headDip + 10) + ', 230 ' + (headDip + 12) + ', 290 ' + (headDip + 4) + ' C 340 ' + (headDip - 4) + ', 372 110, 372 150 L 372 176 L 30 176 Z';
    const dens = (u) => { const neckZone = u < .38 ? 1 - u / .38 : 0; return Math.min(1, neckZone * .8 + firm * .35); };
    return '<svg viewBox="0 0 400 230" class="dg">' +
      '<defs><clipPath id="pilClip"><path d="' + path + '"/></clipPath></defs>' +
      '<line x1="20" y1="178" x2="380" y2="178" stroke="#102B43" stroke-opacity=".18"/>' +
      '<path d="' + path + '" fill="#fff" stroke="#102B43" stroke-width="2"/>' +
      '<g clip-path="url(#pilClip)">' + lattice(30, 40, 342, 138, 22, 8, dens, "#107FA6") + '</g>' +
      '<path d="' + path + '" fill="none" stroke="#102B43" stroke-width="2" class="dg-contour"/>' +
      (A.posture ? '<g class="dg-body" fill="none" stroke="#102B43" stroke-opacity=".55" stroke-width="2" stroke-linecap="round">' +
        (sideMode ? '<circle cx="206" cy="' + (headDip - 30) + '" r="20"/><path d="M186 ' + (headDip - 22) + ' C 170 ' + (neck + 10) + ', 150 ' + (neck - 2) + ', 134 ' + (neck + 10) + ' L 60 ' + (neck + 34) + '"/>'
                  : '<circle cx="206" cy="' + (headDip - 26) + '" r="20"/><path d="M186 ' + (headDip - 22) + ' C 160 ' + (neck + 16) + ', 140 ' + (neck + 4) + ', 120 ' + (neck + 8) + ' L 40 ' + (neck + 22) + '" transform="translate(0,-6)"/>') + '</g>' : '') +
      '<g class="dg-lbl"><text x="92" y="206">Neck zone · ' + (loft > 0 ? "higher" : loft < 0 ? "lower" : "balanced") + '</text><text x="262" y="206">Head cradle · ' + (A.feel ? A.feel : "—") + '</text></g>' +
      '<path d="M92 ' + (neck - 16) + ' v-' + (loft > 0 ? 0 : 0) + '" />' +
      '</svg>';
  }
  function insoleDiagram(){
    const A = answers.insole;
    const archShift = { low: 10, neutral: 0, high: -12 }[A.arch] || 0;
    const focus = A.focus;
    const impact = A.activity === "sport" ? 1 : A.activity === "stand" ? .6 : .3;
    const outline = 'M120 18 C 168 18, 184 52, 180 92 C 176 130, 166 150, 160 184 C 154 222, 150 262, 132 272 C 110 284, 86 270, 84 240 C 82 206, 92 180, 90 150 C 88 116, 70 96, 72 62 C 74 32, 92 18, 120 18 Z';
    const archEdge = 'M92 150 C 100 ' + (120 + archShift) + ', 104 ' + (100 + archShift) + ', 100 ' + (80 + archShift) + '';
    const zone = (cx, cy, rx, ry, on, col) => '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + col + '" fill-opacity="' + (on ? .55 : .16) + '" class="dg-zone"/>';
    return '<svg viewBox="0 0 250 300" class="dg dg-insole">' +
      '<defs><clipPath id="insClip"><path d="' + outline + '"/></clipPath></defs>' +
      '<path d="' + outline + '" fill="#fff" stroke="#102B43" stroke-width="2"/>' +
      '<g clip-path="url(#insClip)">' + lattice(66, 16, 122, 262, 9, 18, (u, v) => (v > .3 && v < .62 && u < .5 ? .9 : .35), "#2f9a55") +
      zone(126, 62, 50, 34, focus === "fore" || focus === "all", "#107FA6") +
      zone(98, 128 + archShift / 2, 26, 52, focus === "arch" || focus === "all" || A.arch === "low", "#107FA6") +
      zone(120, 236, 40, 32, focus === "heel" || focus === "all" || impact === 1, "#107FA6") + '</g>' +
      '<path d="' + archEdge + '" fill="none" stroke="#102B43" stroke-width="3" stroke-linecap="round" class="dg-contour"/>' +
      '<path d="' + outline + '" fill="none" stroke="#102B43" stroke-width="2"/>' +
      '<g class="dg-lbl"><text x="196" y="66">Forefoot</text><text x="4" y="132">Arch</text><text x="176" y="244">Heel</text></g>' +
      '<g stroke="#102B43" stroke-opacity=".3"><line x1="192" y1="62" x2="172" y2="62"/><line x1="30" y1="128" x2="84" y2="128"/><line x1="172" y1="240" x2="156" y2="238"/></g>' +
      '</svg>';
  }

  const ROOT_PREFIX = document.documentElement.dataset.root || "";

  // Strict 6-SKU Pillow Configuration Matrix (Soft/Firm x Low/Medium/High Loft)
  const PILLOW_SKUS = {
    "IQ-CP-S-LO": { sku: "IQ-CP-S-LO", label: "Soft · Low Loft", loft: "Low Loft", feel: "Soft", summary: "Gentle cranial cradle with lower cervical contour for back sleepers or narrower frames." },
    "IQ-CP-S-MD": { sku: "IQ-CP-S-MD", label: "Soft · Medium Loft", loft: "Medium Loft", feel: "Soft", summary: "Balanced medium contour with plush upper lattice for combination sleepers." },
    "IQ-CP-S-HI": { sku: "IQ-CP-S-HI", label: "Soft · High Loft", loft: "High Loft", feel: "Soft", summary: "Elevated shoulder-gap height with gentler ear and cheek contact for side sleepers." },
    "IQ-CP-F-LO": { sku: "IQ-CP-F-LO", label: "Firm · Low Loft", loft: "Low Loft", feel: "Firm", summary: "Crisp, steady low cervical bolster for back sleepers preferring decisive support." },
    "IQ-CP-F-MD": { sku: "IQ-CP-F-MD", label: "Firm · Medium Loft", loft: "Medium Loft", feel: "Firm", summary: "Structured mid-height cervical bolster with zero mid-night collapse." },
    "IQ-CP-F-HI": { sku: "IQ-CP-F-HI", label: "Firm · High Loft", loft: "High Loft", feel: "Firm", summary: "Maximum lateral clearance and firm cervical stability for broad-shouldered side sleepers." }
  };

  // Strict 6-SKU Insole Configuration Matrix (Cushioned/Structured x Low/Neutral/High Arch)
  const INSOLE_SKUS = {
    "IQ-IN-S-LO": { sku: "IQ-IN-S-LO", label: "Cushioned · Low Arch", arch: "Low Arch", feel: "Cushioned", summary: "Gentle medial lift with plush heel rebound for everyday walking on flat arches." },
    "IQ-IN-S-MD": { sku: "IQ-IN-S-MD", label: "Cushioned · Neutral Arch", arch: "Neutral Arch", feel: "Cushioned", summary: "Balanced all-day cushioning and breathable underfoot ventilation for neutral feet." },
    "IQ-IN-S-HI": { sku: "IQ-IN-S-HI", label: "Cushioned · High Arch", arch: "High Arch", feel: "Cushioned", summary: "Elevated arch contact with softer forefoot & heel relief for high-arched feet." },
    "IQ-IN-F-LO": { sku: "IQ-IN-F-LO", label: "Structured · Low Arch", arch: "Low Arch", feel: "Structured", summary: "Reinforced medial lattice stabilization for flat arches under standing or sport loads." },
    "IQ-IN-F-MD": { sku: "IQ-IN-F-MD", label: "Structured · Neutral Arch", arch: "Neutral Arch", feel: "Structured", summary: "Crisp midfoot control and responsive heel-to-toe energy return for active gait." },
    "IQ-IN-F-HI": { sku: "IQ-IN-F-HI", label: "Structured · High Arch", arch: "High Arch", feel: "Structured", summary: "Firm structural cradle supporting elevated arches during athletic impact." }
  };

  function pillowProfile(){
    const A = answers.pillow;
    const score = (A.posture ? { side: 1, back: -1, mix: 0 }[A.posture] : 0) + (A.build ? { narrow: -1, average: 0, broad: 1 }[A.build] : 0);
    const loftKey = score <= -1 ? "LO" : score >= 1 ? "HI" : "MD";
    const feelKey = A.feel === "firm" ? "F" : "S";
    const skuCode = (A.posture || A.build || A.feel) ? ("IQ-CP-" + feelKey + "-" + loftKey) : "IQ-CP-·-·";
    const skuObj = PILLOW_SKUS[skuCode] || { sku: skuCode, label: "—", loft: loftKey === "LO" ? "Low Loft" : loftKey === "HI" ? "High Loft" : "Medium Loft", feel: A.feel ? (A.feel === "firm" ? "Firm" : "Soft") : "—", summary: "" };
    const mode = { side: "Side-sleep", back: "Back-sleep", mix: "Dual back & side" }[A.posture] || "—";
    return { loft: skuObj.loft, feel: A.feel ? skuObj.feel : "—", mode, code: skuCode, skuObj, l: score };
  }

  function insoleProfile(){
    const A = answers.insole;
    const archKey = { low: "LO", neutral: "MD", high: "HI" }[A.arch] || "MD";
    const isStructured = (A.activity === "sport" || A.focus === "arch" || A.arch === "low");
    const feelKey = isStructured ? "F" : "S";
    const skuCode = (A.arch || A.activity || A.focus) ? ("IQ-IN-" + feelKey + "-" + archKey) : "IQ-IN-·-·";
    const skuObj = INSOLE_SKUS[skuCode] || { sku: skuCode, label: "—", arch: "—", feel: "—", summary: "" };
    const arch = { low: "Firm structural low-arch support", neutral: "Balanced neutral arch support", high: "Cradled high-arch support" }[A.arch] || "—";
    const heel = { sport: "Maximum heel shock absorption", stand: "Sustained heel cushioning", walk: "Everyday heel cushioning" }[A.activity] || "—";
    const fore = { fore: "Extra forefoot decompression", all: "Balanced forefoot rebound", arch: "Forefoot rebound", heel: "Forefoot rebound" }[A.focus] || "—";
    return { arch, heel, fore, code: skuCode, skuObj };
  }

  const FIT_HERO_COPY = {
    pillow: {
      kicker: "Tier 1 Personalized Fit Matching · Contour Pillow",
      h1: "Match your sleep posture to 1 of 6 Precision-Matched Pillow Configurations.",
      lead: "Answer 5 quick questions on sleep posture, shoulder build, firmness preference, bedroom climate, and neck tension to unlock your exact Contour Pillow SKU — ready to order with no 3D scan required.",
      factors: ["01 · Sleep posture", "02 · Shoulder frame", "03 · Lattice firmness", "04 · Bedroom climate", "05 · Neck & rest sensitivity"],
      tier1: "Tier 1 · Personalized Fit Matching — 5-factor sleep assessment mapped strictly to 6 Precision-Matched Contour Pillow SKUs (Soft/Firm × Low/Medium/High loft).",
      tier2: "Tier 2 · Bespoke 1-to-1 3D Scan — Optional clinical or partner cervical contour scan for one-of-one lattice geometry."
    },
    insole: {
      kicker: "Tier 1 Personalized Fit Matching · 3D Arch Insoles",
      h1: "Match your arch & gait to 1 of 6 Precision-Matched Insole Configurations.",
      lead: "Answer 5 quick questions on arch height, daily activity, pressure focus, footwear climate, and foot sensitivity to unlock your exact 3D Insole SKU — ready to order in your shoe size with no 3D foot scan required.",
      factors: ["01 · Arch height", "02 · Daily activity & impact", "03 · Plantar pressure focus", "04 · Footwear climate", "05 · Foot routine & sensitivity"],
      tier1: "Tier 1 · Personalized Fit Matching — 5-factor foot & gait assessment mapped strictly to 6 Precision-Matched Insole SKUs (Cushioned/Structured × Low/Neutral/High arch). No 3D scan required.",
      tier2: "Tier 2 · Bespoke 1-to-1 3D Foot Scan — Optional upgrade for asymmetric arches, clinical foot conditions, or bespoke millimeter-exact plantar geometry via our clinic partner network."
    }
  };

  function syncHeroContext(p){
    const c = FIT_HERO_COPY[p];
    if (!c) return;
    const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    set("fitHeroKicker", c.kicker);
    set("fitHeroH1", c.h1);
    set("fitHeroLead", c.lead);
    set("fitHeroTier1", c.tier1);
    set("fitHeroTier2", c.tier2);
    const fac = document.getElementById("fitHeroFactors");
    if (fac) fac.innerHTML = c.factors.map(f => "<span>" + f + "</span>").join("");
  }

  function updateLive(){
    const n = chosen();
    countEl.textContent = n + " of " + total() + " chosen";
    dots.forEach((d, i) => d.classList.toggle("on", i < n));
    if (product === "pillow") {
      const p = pillowProfile(), A = answers.pillow;
      diagram.innerHTML = pillowDiagram();
      liveCode.textContent = p.code;
      liveSpecs.innerHTML =
        '<div><dt>Matched SKU (6 total)</dt><dd>' + p.code + '</dd></div>' +
        '<div><dt>Cervical loft</dt><dd>' + (A.posture || A.build ? p.loft : "—") + '</dd></div>' +
        '<div><dt>Lattice feel</dt><dd>' + p.feel + '</dd></div>';
    } else {
      const p = insoleProfile();
      diagram.innerHTML = insoleDiagram();
      liveCode.textContent = p.code;
      liveSpecs.innerHTML =
        '<div><dt>Matched SKU (6 total)</dt><dd>' + p.code + '</dd></div>' +
        '<div><dt>Arch zone</dt><dd>' + p.arch + '</dd></div>' +
        '<div><dt>Heel &amp; gait</dt><dd>' + p.heel + '</dd></div>';
    }
    revealBtn.disabled = n < total();
    liveHint.textContent = n < total() ? (n === 0 ? "Tap the cards — your profile updates instantly." : (total() - n) + " more tap" + (total() - n > 1 ? "s" : "") + " to unlock your matched SKU.") : "Your precision-matched SKU is ready.";
    if (n < total()) revealBtn.classList.remove("ready");
    if (!resultEl.hidden && n === total()) renderResult(false);
    if (n < total() && !resultEl.hidden) { resultEl.hidden = true; }
  }

  function specRows(rows){ return '<dl class="bp-specs">' + rows.map(r => '<div><dt>' + r[0] + '</dt><dd>' + r[1] + '</dd></div>').join("") + '</dl>'; }
  function zoneBars(rows){ return '<div class="bp-zones">' + rows.map(r => '<div class="bp-zone"><span>' + r[0] + '</span><i><b style="width:' + r[2] + '%"></b></i><em>' + r[1] + '</em></div>').join("") + '</div>'; }

  function renderResult(scroll){
    const A = answers[product];
    let html = "";
    let matchedSku = "";
    let pdpUrl = ROOT_PREFIX + (product === "pillow" ? "products/contour-pillow/" : "products/insoles/");
    if (product === "pillow") {
      const p = pillowProfile();
      matchedSku = p.code;
      const neckStiff = p.feel === "Firm" ? 88 : 70, headSoft = p.feel === "Soft" ? 28 : 46;
      html = '<div class="bp" data-code="' + p.code + '">' +
        '<div class="bp-top"><div><p class="eyebrow">Tier 1 · Personalized Fit Matching Result</p><h3>' + p.skuObj.label + ' — ' + p.code + '</h3>' +
        '<p class="bp-sub">' + p.skuObj.summary + ' Matched for ' + {side:"side sleepers", back:"back sleepers", mix:"combination sleepers"}[A.posture] + ' with a ' + A.build + ' shoulder frame.</p></div>' +
        '<div class="bp-code"><span>Precision-Matched SKU</span><strong>' + p.code + '</strong></div></div>' +
        '<div class="bp-grid"><div class="bp-visual">' + pillowDiagram() + '</div><div class="bp-detail">' +
        zoneBars([["Neck zone", p.feel === "Firm" ? "Firm support" : "Supportive", neckStiff], ["Head cradle", p.feel === "Soft" ? "Soft cradle" : "Balanced cradle", headSoft], ["Airflow", "Open lattice", 85]]) +
        specRows([
          ["Matched SKU", p.code + " (1 of 6 Precision-Matched Configurations)"],
          ["Delivery tier", "Tier 1 Standard Matched Fit · No 3D scan required"],
          ["Contour & loft", p.mode + " · " + p.loft + " · " + p.feel + " lattice"],
          ["Dimensions & weight", "600 × 400 × 150 mm · 2.2 kg"],
          ["Climate note", {warm:"Warm or humid · open-cell airflow prioritized", cool:"Cool or dry · balanced airflow", mild:"Mild / varies · adaptable comfort"}[A.climate] || "—"],
          ["Pricing & delivery", "Pricing available upon regional launch · Standard return & exchange policy applies"],
          ["Product page", '<a href="' + pdpUrl + '">View Contour Pillow full specifications →</a>']
        ]) +
        '</div></div>';
    } else {
      const p = insoleProfile();
      matchedSku = p.code;
      html = '<div class="bp" data-code="' + p.code + '">' +
        '<div class="bp-top"><div><p class="eyebrow">Tier 1 · Personalized Fit Matching Result</p><h3>' + p.skuObj.label + ' — ' + p.code + '</h3>' +
        '<p class="bp-sub">' + p.skuObj.summary + ' Matched for a ' + {low:"low / flat", neutral:"neutral", high:"high"}[A.arch] + ' arch during ' + {walk:"everyday walking", stand:"long hours standing", sport:"sport &amp; running"}[A.activity] + '.</p></div>' +
        '<div class="bp-code"><span>Precision-Matched SKU</span><strong>' + p.code + '</strong></div></div>' +
        '<div class="bp-grid"><div class="bp-visual bp-visual-insole">' + insoleDiagram() + '</div><div class="bp-detail">' +
        zoneBars([["Arch zone", p.skuObj.arch, A.arch === "low" ? 90 : A.arch === "high" ? 72 : 78], ["Heel zone", p.heel, A.activity === "sport" ? 68 : 54], ["Forefoot", p.fore, A.focus === "fore" ? 32 : 44]]) +
        specRows([
          ["Matched SKU", p.code + " (1 of 6 Precision-Matched Configurations)"],
          ["Delivery tier", "Tier 1 Standard Matched Fit · Ready to order in your shoe size (no 3D foot scan required)"],
          ["Zoning & structure", "Multi-density open TPU lattice · firm arch · cushioned heel · flexible forefoot"],
          ["Skin-contact safety", "Irritation · sensitization · cytotoxicity evaluated"],
          ["Footwear climate", {warm:"Warm or humid · open underside airflow prioritized", cool:"Cool or dry · balanced ventilation", mild:"Mild / varies · adaptable comfort"}[A.climate] || "—"],
          ["Pricing & delivery", "Pricing available upon regional launch · Standard EU/US shoe-size exchange policy applies"],
          ["Product page", '<a href="' + pdpUrl + '">View 3D Custom Insoles full specifications →</a>']
        ]) +
        '</div></div>';
    }
    const tier2Text = product === "insole"
      ? "Have noticeably asymmetric left/right arches, persistent plantar discomfort, or a podiatrist recommendation? Upgrade to Tier 2 Bespoke 1-to-1 3D Plantar Scan Customization through our clinic &amp; specialist partner network."
      : "Want a one-of-one cervical lattice sculpted point-by-point from your own 3D contour scan? Explore Tier 2 Bespoke 1-to-1 3D Scan Customization through our clinic &amp; specialist partner network.";

    html += '<div class="bp-convert">' +
      '<div class="bp-path bp-path-personal"><span class="bp-k">Step 4 · Order Inquiry &amp; Fit Confirmation</span><h4>Reserve ' + matchedSku + ' or request pricing &amp; availability.</h4>' +
        '<form class="bp-form" novalidate><label class="sr-only" for="bpEmail">Email</label><input id="bpEmail" type="email" inputmode="email" autocomplete="email" placeholder="Your email for pricing &amp; availability" required>' +
        '<div class="bp-actions"><button type="submit" class="btn btn-dark" data-intent="reserve">Request pricing &amp; reserve ' + matchedSku + '</button><button type="button" class="btn btn-ghost" data-intent="save">Save my matched SKU</button><a class="btn btn-ghost" href="' + pdpUrl + '">View product details</a></div>' +
        '<p class="bp-msg" role="status"></p></form></div>' +
      '<div class="bp-path bp-path-b2b"><span class="bp-k">Clinic · Retail · Brand Partner</span><h4>Bring IQCradle fitting to your clients.</h4>' +
        '<div class="bp-actions"><a class="btn btn-light" href="' + ROOT_PREFIX + 'partners/#become-partner">Request clinic scanner &amp; sample kit</a><a class="btn btn-outline-light" href="' + ROOT_PREFIX + 'partners/#distributors">Global partner inquiry</a></div></div>' +
      '</div>' +
      '<div class="bp-tier2"><span class="bp-k">Tier 2 · Optional Bespoke Upgrade</span><h4>Need Bespoke 1-to-1 3D Scan Customization?</h4><p>' + tier2Text + '</p><a class="btn btn-dark btn-sm" href="' + ROOT_PREFIX + 'partners/#clinics">Book a 3D scan consultation <span aria-hidden="true">→</span></a></div>' +
      '<div class="bp-foot"><button type="button" class="bp-retake" id="bpRetake">↺ Re-assess fit</button><span>Questions? Visit <a href="' + ROOT_PREFIX + 'support/">Support</a> or email support@iqcradle.com.</span></div>' +
      '</div>';
    resultEl.innerHTML = html;
    resultEl.hidden = false;
    bindResult();
    if (window.IQCradleFitProfile && typeof window.IQCradleFitProfile.saveLocalSummary === "function") {
      window.IQCradleFitProfile.saveLocalSummary(product, matchedSku);
    }
    if (scroll !== false) setTimeout(() => resultEl.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"}), 60);
  }

  function bindResult(){
    const form = resultEl.querySelector(".bp-form");
    const msg = resultEl.querySelector(".bp-msg");
    const input = form.querySelector("input");
    const code = resultEl.querySelector(".bp").dataset.code;
    const ok = () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
    const need = () => { msg.textContent = "Please enter a valid email so we can reach you."; msg.className = "bp-msg err"; input.focus(); };
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (!ok()) return need();
      msg.className = "bp-msg ok";
      msg.innerHTML = "✓ Availability &amp; pricing request logged for <b>" + code + "</b>. We'll contact " + input.value.trim().replace(/[<>&]/g, "") + " with regional delivery details.";
    });
    form.querySelector('[data-intent="save"]').addEventListener("click", () => {
      const lines = ["IQCradle Personalized Fit Matching (Tier 1)", "Product: " + DATA[product].label, "Matched SKU: " + code];
      resultEl.querySelectorAll(".bp-specs div").forEach(d => lines.push(d.querySelector("dt").textContent + ": " + d.querySelector("dd").textContent));
      lines.push("", "The intelligence is in the fit.");
      try {
        const blob = new Blob([lines.join("\n")], { type: "text/plain" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob); a.download = "IQCradle-Matched-SKU-" + code + ".txt";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      } catch (e) {}
      msg.className = "bp-msg ok";
      msg.innerHTML = "✓ Matched SKU summary <b>" + code + "</b> saved to your device.";
    });
    resultEl.querySelector("#bpRetake").addEventListener("click", () => {
      answers[product] = {};
      resultEl.hidden = true;
      renderSteps(); updateLive();
      root.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"});
    });
  }

  revealBtn.addEventListener("click", () => { if (chosen() === total()) renderResult(true); });

  function setProduct(p, scroll){
    if (!DATA[p]) return;
    product = p;
    root.dataset.product = p;
    tabs.forEach(t => { const on = t.dataset.fbProduct === p; t.classList.toggle("active", on); t.setAttribute("aria-selected", on); });
    syncHeroContext(p);
    resultEl.hidden = true;
    renderSteps(); updateLive();
    if (scroll) {
      const target = document.getElementById("fit") || root;
      target.scrollIntoView({behavior: reduce ? "auto" : "smooth", block: "start"});
    }
  }
  tabs.forEach(t => t.addEventListener("click", () => setProduct(t.dataset.fbProduct, false)));

  document.querySelectorAll("[data-fit]").forEach(el => el.addEventListener("click", e => {
    if (!document.getElementById("fitBuilder")) return;
    e.preventDefault();
    setProduct(el.dataset.fit, true);
  }));

  const fitParam = new URLSearchParams(location.search).get("fit");
  const defaultProd = root.dataset.defaultProduct || "pillow";
  setProduct(fitParam && DATA[fitParam] ? fitParam : defaultProd, false);
  window.__iqFit = { setProduct, answers, renderResult, PILLOW_SKUS, INSOLE_SKUS };
})();

/* ---------- wash: fine rain, wet sheen and micro-droplets drawn on canvas (req 36) ---------- */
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
    seed();
  }
  const rnd = (a, b) => a + Math.random() * (b - a);

  // upper surface of the pillow, in fractions of the visual box (x, y)
  const SURF = [[.00,.50],[.08,.44],[.16,.34],[.26,.235],[.36,.175],[.46,.15],[.56,.155],[.66,.19],[.76,.25],[.86,.36],[.93,.46],[1,.56]];
  function surfY(x){
    const f = x / W;
    for (let i = 1; i < SURF.length; i++) {
      if (f <= SURF[i][0]) { const a = SURF[i-1], b = SURF[i]; const u = (f - a[0]) / (b[0] - a[0]); const s = u*u*(3-2*u); return (a[1] + (b[1]-a[1]) * s) * H; }
    }
    return SURF[SURF.length-1][1] * H;
  }
  // lower front rim where water beads and drips off
  const RIM = [[.08,.80],[.18,.86],[.30,.885],[.42,.885],[.54,.86],[.64,.82],[.74,.76],[.84,.68],[.92,.60]];
  function rimPt(u){
    const f = RIM[0][0] + (RIM[RIM.length-1][0]-RIM[0][0]) * u;
    for (let i = 1; i < RIM.length; i++) if (f <= RIM[i][0]) { const a = RIM[i-1], b = RIM[i]; const k = (f-a[0])/(b[0]-a[0]); return [f*W, (a[1]+(b[1]-a[1])*k)*H]; }
    return [RIM[RIM.length-1][0]*W, RIM[RIM.length-1][1]*H];
  }

  const TILT = 0.16; // rain falls slightly angled, like real rain in a light breeze
  let rain = [], beads = [], rimBeads = [], drips = [], splashes = [], ripples = [];
  function mkRain(initial){
    const depth = Math.random();
    const len = rnd(12, 32) * (0.7 + depth * 0.6) * Math.max(.7, W / 640);
    return { x: rnd(-.05, 1.0) * W, y: initial ? rnd(-.05, .6) * H : rnd(-.12, -.02) * H,
      v: rnd(420, 720) * (0.75 + depth * 0.45) * Math.max(.7, H / 520), len,
      a: (0.42 + depth * 0.5), w: (0.8 + depth * 0.9) * Math.max(.8, W / 640) };
  }
  function seed(){
    rain = []; const n = Math.round(Math.max(110, Math.min(230, W / 3.2)));
    for (let i = 0; i < n; i++) rain.push(mkRain(true));
    function bottomY(x){
      const f = x / W;
      if (f <= RIM[0][0]) return RIM[0][1] * H;
      for (let i = 1; i < RIM.length; i++) if (f <= RIM[i][0]) { const a = RIM[i-1], b = RIM[i]; return (a[1] + (b[1]-a[1]) * (f-a[0])/(b[0]-a[0])) * H; }
      return RIM[RIM.length-1][1] * H;
    }
    beads = [];
    // glossy micro-droplet clusters constrained strictly to the pillow's curved upper contour
    for (let i = 0; i < 165; i++) {
      const x = rnd(.16, .82) * W;
      const top = surfY(x) + .025 * H;
      const bot = Math.min(bottomY(x) - .04 * H, top + .34 * H);
      if (bot <= top + 6) continue;
      const y = top + Math.pow(Math.random(), 1.35) * (bot - top);
      beads.push({ x, y, r: rnd(1.4, 3.6) * Math.max(.75, W / 640), tw: rnd(0, 6.28) });
    }
    rimBeads = [];
    for (let i = 0; i < 24; i++) { const [x, y] = rimPt(rnd(.10, .82)); rimBeads.push({ x: x + rnd(-2, 2), y: y + rnd(-4, 1), r: rnd(1.3, 2.9) * Math.max(.75, W / 640), tw: rnd(0, 6.28) }); }
  }
  resize();
  window.addEventListener("resize", resize);

  function droplet(x, y, r, alpha){
    // realistic 3D glossy micro-bead: soft contact shadow + cool-teal refractive dome + crisp top-left specular dot + lower-right bounce
    ctx.fillStyle = "rgba(16,43,67," + (.20 * alpha) + ")";
    ctx.beginPath(); ctx.ellipse(x + r*.24, y + r*.36, r*.95, r*.82, 0, 0, Math.PI*2); ctx.fill();

    const g = ctx.createRadialGradient(x - r*.28, y - r*.30, r*.08, x + r*.12, y + r*.15, r*1.15);
    g.addColorStop(0, "rgba(235,248,255," + (.82 * alpha) + ")");
    g.addColorStop(.38, "rgba(130,196,226," + (.52 * alpha) + ")");
    g.addColorStop(.78, "rgba(28,124,166," + (.46 * alpha) + ")");
    g.addColorStop(1, "rgba(16,68,104," + (.58 * alpha) + ")");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r, r*1.06, 0, 0, Math.PI*2); ctx.fill();

    // delicate lower-right internal caustic bounce
    if (r > 1.5) {
      ctx.fillStyle = "rgba(210,242,255," + (.55 * alpha) + ")";
      ctx.beginPath(); ctx.ellipse(x + r*.28, y + r*.34, r*.36, r*.20, -0.5, 0, Math.PI*2); ctx.fill();
    }
    // crisp top-left pure-white specular highlight dot
    ctx.fillStyle = "rgba(255,255,255," + (.96 * alpha) + ")";
    ctx.beginPath(); ctx.arc(x - r*.32, y - r*.34, Math.max(.55, r*.28), 0, Math.PI*2); ctx.fill();
  }

  let last = performance.now(), t = 0, dripT = 0;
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
    const sc = Math.max(.75, W / 640);

    // wet sheen: glossy highlight following the curved upper contour
    ctx.save();
    ctx.beginPath();
    SURF.forEach((p, i) => i ? ctx.lineTo(p[0]*W, p[1]*H + 2) : ctx.moveTo(p[0]*W, p[1]*H + 2));
    for (let i = SURF.length - 1; i >= 0; i--) ctx.lineTo(SURF[i][0]*W, SURF[i][1]*H + .16*H);
    ctx.closePath(); ctx.clip();
    const sg = ctx.createLinearGradient(0, .14*H, 0, .36*H);
    sg.addColorStop(0, "rgba(255,255,255,.34)"); sg.addColorStop(.45, "rgba(214,236,250,.16)"); sg.addColorStop(1, "rgba(190,224,245,0)");
    ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    // narrow specular band hugging the top edge
    ctx.beginPath();
    SURF.forEach((p, i) => i ? ctx.lineTo(p[0]*W, p[1]*H + 3*sc) : ctx.moveTo(p[0]*W, p[1]*H + 3*sc));
    ctx.strokeStyle = "rgba(255,255,255,.42)"; ctx.lineWidth = 2.2*sc; ctx.filter = "blur(" + (1.6*sc) + "px)"; ctx.stroke(); ctx.filter = "none";
    ctx.restore();

    // fine rain streaks, slightly angled and staggered
    ctx.lineCap = "round";
    for (let i = 0; i < rain.length; i++) {
      const d = rain[i];
      d.y += d.v * dt; d.x += d.v * TILT * dt;
      const hit = surfY(d.x);
      if (d.y >= hit || d.y - d.len > H) {
        if (d.y >= hit && d.x > .08*W && d.x < .92*W) {
          if (splashes.length < 40) splashes.push({ x: d.x, y: hit, age: 0, life: rnd(.25, .45), r: rnd(1.2, 2.6)*sc });
          if (Math.random() < .35 && ripples.length < 24) ripples.push({ x: d.x, y: hit + 1, age: 0, life: rnd(.5, .8) });
        }
        rain[i] = mkRain(false);
        continue;
      }
      const dx = d.len * TILT;
      const g = ctx.createLinearGradient(d.x - dx, d.y - d.len, d.x, d.y);
      g.addColorStop(0, "rgba(150,200,236,0)");
      g.addColorStop(.6, "rgba(70,145,205," + (d.a*.85) + ")");
      g.addColorStop(1, "rgba(40,110,175," + Math.min(1, d.a*1.6) + ")");
      ctx.strokeStyle = g; ctx.lineWidth = d.w;
      ctx.beginPath(); ctx.moveTo(d.x - dx, d.y - d.len); ctx.lineTo(d.x, d.y); ctx.stroke();
    }

    // tiny impact sparkles and ripples on the wet surface
    for (let i = splashes.length - 1; i >= 0; i--) {
      const s = splashes[i]; s.age += dt; if (s.age > s.life) { splashes.splice(i, 1); continue; }
      const u = s.age / s.life, a = 1 - u;
      ctx.strokeStyle = "rgba(225,242,252," + (.7*a) + ")"; ctx.lineWidth = .7*sc;
      for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + k*s.r*1.6*u*2, s.y - s.r*2.2*Math.sin(u*Math.PI)); ctx.stroke(); }
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const s = ripples[i]; s.age += dt; if (s.age > s.life) { ripples.splice(i, 1); continue; }
      const u = s.age / s.life;
      ctx.strokeStyle = "rgba(255,255,255," + (.5*(1-u)) + ")"; ctx.lineWidth = .7*sc;
      ctx.beginPath(); ctx.ellipse(s.x, s.y, (2 + 7*u)*sc, (0.8 + 2.2*u)*sc, 0, 0, Math.PI*2); ctx.stroke();
    }

    // micro-droplets resting on the surface
    for (const b of beads) droplet(b.x, b.y, b.r, .78 + .18 * Math.sin(t*1.3 + b.tw));
    for (const b of rimBeads) droplet(b.x, b.y, b.r, .85 + .12 * Math.sin(t*1.1 + b.tw));

    // small droplets gently beading and dripping off the bottom rim
    dripT += dt;
    if (dripT > .55) {
      dripT = 0;
      const [x, y] = rimPt(rnd(.05, .7));
      drips.push({ x, y, vy: rnd(4, 10), r: rnd(1.6, 2.8)*sc, age: 0, hold: rnd(.5, 1.1) });
    }
    for (let i = drips.length - 1; i >= 0; i--) {
      const d = drips[i]; d.age += dt;
      if (d.age < d.hold) { droplet(d.x, d.y + d.r*.6*Math.min(1, d.age/d.hold), d.r * (.7 + .3*d.age/d.hold), .9); continue; }
      d.vy += 520 * dt; d.y += d.vy * dt;
      if (d.y > .97*H) { drips.splice(i, 1); continue; }
      const a = Math.max(0, 1 - (d.y - .86*H) / (.12*H));
      ctx.fillStyle = "rgba(150,200,235," + (.55*a) + ")";
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r*.75, d.r*1.25, 0, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255," + (.8*a) + ")";
      ctx.beginPath(); ctx.arc(d.x - d.r*.25, d.y - d.r*.3, d.r*.28, 0, Math.PI*2); ctx.fill();
    }
  }
  if (reduce) {
    // static frame for reduced motion
    const draw = () => { cv.parentElement.classList.add("on"); requestAnimationFrame(() => {}); };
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
  const macro = document.getElementById("latticeMacro");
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
  }
  {
    const m0 = modes;
    function applyText(key) {
      const m = modes[key] || modes.sleep;
      if (desc) desc.textContent = m.desc;
      if (metA) metA.textContent = m.a;
      if (metB) metB.textContent = m.b;
      if (metC) metC.textContent = m.c;
      if (labA) labA.textContent = m.la;
      if (labB) labB.textContent = m.lb;
      if (labC) labC.textContent = m.lc;
    }
    applyText("sleep");
    document.querySelectorAll(".iq-mode").forEach(btn => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".iq-mode").forEach(b => { b.classList.remove("active"); b.setAttribute("aria-selected", "false"); });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        applyText(btn.dataset.mode);
      });
    });
  }

  if (macro) {
    const labels = {
      sleep: ["Head cradle · soft relief", "Cervical bolster · firm support"],
      arch: ["Forefoot · flexible relief", "Medial arch · firm support"],
      seat: ["Tailbone channel · soft relief", "Sit-bone rings · firm support"]
    };
    const ls = macro.querySelector(".lm-l-soft"), lf = macro.querySelector(".lm-l-firm");
    document.querySelectorAll(".iq-mode").forEach(btn => {
      btn.addEventListener("click", () => {
        const k = btn.dataset.mode;
        macro.dataset.mode = k;
        if (labels[k]) { ls.textContent = labels[k][0]; lf.textContent = labels[k][1]; }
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
    "insole-guide": "For a personal plantar measurement, email support@iqcradle.com.",
    "cushion-guide": "For an ergonomic seating fit guide, email support@iqcradle.com.",
    "cushions": "For IQCradle Zoned Lattice Seat Cushion details, email info@iqcradle.com.",
    "clinical": "For institutional clinical dossier requests, email sales@iqcradle.com."
  };
  document.querySelectorAll("[data-note]").forEach(btn => {
    const k = btn.dataset.note;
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


/* ---------- Insole zone explorer ---------- */
(function(){
  const zx = document.getElementById("zoneExplorer");
  if (!zx) return;
  const Z = {
    fore: { h:"Forefoot decompression & rebound", p:"A softer forefoot zone cushions push-off and springs back with every step.", m:32 },
    arch: { h:"Arch structural support", p:"A firmer arch zone holds the arch and balances pressure across the foot — ideal for low or flat arches.", m:88 },
    heel: { h:"Heel shock absorption", p:"The heel zone is tuned to absorb landing impact, step after step.", m:55 },
    lattice: { h:"Breathable open-cell TPU lattice", p:"Hollow lattice cells ventilate and wick sweat, cutting stuffiness, odor and slipping — elastic, lightweight and slow to collapse.", m:45 }
  };
  const detail = document.getElementById("zxDetail");
  const meter = document.getElementById("zxMeter");
  function set(z){
    zx.dataset.zone = z;
    zx.querySelectorAll("[data-zone]").forEach(b => { if (b.matches("button.zx-tab,button.zx-hot")) { const on = b.dataset.zone === z; b.classList.toggle("active", on); if (b.classList.contains("zx-tab")) b.setAttribute("aria-selected", on); } });
    detail.innerHTML = "<h4>" + Z[z].h + "</h4><p>" + Z[z].p + "</p>";
    meter.style.width = Z[z].m + "%";
  }
  zx.querySelectorAll("button[data-zone]").forEach(b => b.addEventListener("click", () => set(b.dataset.zone)));
  set("fore");
  // gentle auto-cycle until first interaction
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduce && "IntersectionObserver" in window) {
    const order = ["fore","arch","heel","lattice"]; let i = 0, timer = null, stopped = false;
    zx.addEventListener("pointerdown", () => { stopped = true; clearInterval(timer); });
    new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting && !stopped && !timer) timer = setInterval(() => { if (stopped) return clearInterval(timer); i = (i + 1) % 4; set(order[i]); }, 3200);
      if (!e.isIntersecting && timer) { clearInterval(timer); timer = null; }
    }), { threshold: .4 }).observe(zx);
  }
})();

/* ---------- Partner / inquiry dialog ---------- */
(function(){
  const dlg = document.getElementById("inqDialog");
  if (!dlg) return;
  const form = document.getElementById("inqForm");
  const done = document.getElementById("inqDone");
  const err = document.getElementById("inqErr");
  const typeSel = document.getElementById("inqType");
  const titles = {
    distributor: ["Global Partner Program", "Regional distribution inquiry"],
    retail: ["Global Partner Program", "Retail studio partnership"],
    clinic: ["Clinical & Rehab Partners", "Clinic scanner & sample kit request"],
    oem: ["Brand Partners · OEM / ODM", "OEM / ODM partnership inquiry"],
    wholesale: ["Wholesale", "Wholesale inquiry"]
  };
  function open(kind){
    kind = titles[kind] ? kind : "distributor";
    form.hidden = false; done.hidden = true; err.textContent = "";
    typeSel.value = kind;
    document.getElementById("inqEyebrow").textContent = titles[kind][0];
    document.getElementById("inqTitle").textContent = titles[kind][1];
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    document.documentElement.classList.add("dlg-open");
  }
  function close(){ if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open"); document.documentElement.classList.remove("dlg-open"); }
  document.addEventListener("click", e => {
    const b = e.target.closest("[data-partner]");
    if (!b) return;
    e.preventDefault();
    open(b.dataset.partner);
  });
  dlg.querySelector("#inqClose").addEventListener("click", close);
  dlg.querySelectorAll("[data-inq-close]").forEach(b => b.addEventListener("click", close));
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
  dlg.addEventListener("close", () => document.documentElement.classList.remove("dlg-open"));
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = form.elements.name.value.trim(), email = form.elements.email.value.trim();
    if (!name) { err.textContent = "Please enter your name."; form.elements.name.focus(); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { err.textContent = "Please enter a valid email address."; form.elements.email.focus(); return; }
    err.textContent = "";
    const kind = typeSel.value;
    document.getElementById("inqDoneName").textContent = ", " + name.replace(/[<>&]/g, "");
    document.getElementById("inqDoneText").textContent = (titles[kind] ? titles[kind][1] : "Inquiry") + " received. Our partnerships team will follow up at " + email.replace(/[<>&]/g, "") + ".";
    document.getElementById("inqRef").textContent = "IQC-P-" + String(Math.floor(1000 + Math.random() * 9000));
    form.hidden = true; done.hidden = false;
  });
})();

/* ---------- Scale metrics count-up ---------- */
(function(){
  const els = [...document.querySelectorAll("[data-count]")];
  if (!els.length || !("IntersectionObserver" in window)) return;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fmt = n => n.toLocaleString("en-US");
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; io.unobserve(el);
    const target = +el.dataset.count, suf = el.dataset.suffix || "";
    if (reduce) { el.textContent = fmt(target) + suf; return; }
    const t0 = performance.now(), dur = 1600;
    (function tick(t){
      const k = Math.min(1, (t - t0) / dur), v = Math.round(target * (1 - Math.pow(1 - k, 3)));
      el.textContent = fmt(v) + suf;
      if (k < 1) requestAnimationFrame(tick);
    })(t0);
  }), { threshold: .5 });
  els.forEach(el => io.observe(el));
})();

/* ---------- Global architecture map ---------- */
(function(){
  const map = document.getElementById("globalMap");
  if (!map) return;
  function set(k){
    map.querySelectorAll("[data-hub]").forEach(el => {
      const on = el.dataset.hub === k;
      if (el.classList.contains("gm-node") || el.classList.contains("gm-label")) el.classList.toggle("is-active", on);
      if (el.matches("button")) { el.classList.toggle("active", on); if (el.classList.contains("gm-hit")) el.setAttribute("aria-pressed", on); }
    });
  }
  map.querySelectorAll("button[data-hub]").forEach(b => {
    b.addEventListener("click", () => set(b.dataset.hub));
    b.addEventListener("mouseenter", () => set(b.dataset.hub));
    b.addEventListener("focus", () => set(b.dataset.hub));
  });
  set("sg");
})();

/* ---------- Specs matrix tabs ---------- */
(function(){
  const tabs = [...document.querySelectorAll(".spec-tab")];
  const panels = [...document.querySelectorAll(".spec-panel")];
  if (!tabs.length) return;
  function show(key){
    tabs.forEach(t => { const on = t.dataset.spec === key; t.classList.toggle("active", on); t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; });
    panels.forEach(p => { const on = p.dataset.specPanel === key; p.classList.toggle("active", on); p.hidden = !on; });
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => show(t.dataset.spec));
    t.addEventListener("keydown", e => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const n = tabs[(i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length];
      n.focus(); show(n.dataset.spec);
    });
  });
})();

/* ---------- White paper executive summaries ---------- */
(function(){
  const dlg = document.getElementById("wpDialog");
  if (!dlg) return;
  const fine = '<p class="wpd-fine">IQCradle Research · Singapore. “Zenodo DOI Ready” means this summary is prepared for open-access deposit; no DOI has been assigned yet. Content summarizes engineering documented in IQCradle product literature and is not clinical evidence.</p>';
  const WP = {
    wp01: {
      meta: "WP-01 · Cervical Sleep Architecture",
      title: "Zoned-Lattice Biomechanics & Micro-Climate Airflow in 3D-Printed Ergonomic Pillows",
      html: `
        <section><h4>Abstract</h4><p>The IQCradle Cervical Lattice Pillow combines a softer head-cradle zone with a raised, higher-density cervical zone. Both are printed as one continuous open-cell lattice, so the pillow follows the curve of the neck for side and back sleepers while air moves through the structure.</p></section>
        <section><h4>Biomechanical methodology</h4><ul><li>Head, neck and shoulder geometry is captured by optical 3D scanning or guided ergonomic measurement.</li><li>Parametric design translates that geometry into contour heights and zone-specific lattice density.</li><li>The lattice is produced by additive manufacturing, then covered, with the profile stored for refinement.</li></ul></section>
        <section><h4>Key parameters</h4><dl>
          <div><dt>Dimensions</dt><dd>600 × 400 × 150 mm (L × W × H)</dd></div>
          <div><dt>Weight</dt><dd>2.2 kg</dd></div>
          <div><dt>Firmness</dt><dd>Soft / Firm</dd></div>
          <div><dt>Zones</dt><dd>Soft head cradle · firm cervical bolster · breathable open lattice</dd></div>
          <div><dt>Care</dt><dd>Cover zips off; lattice core rinses under running water</dd></div>
          <div><dt>Durability</dt><dd>Long-term compression &amp; rebound tested</dd></div>
        </dl></section>
        <section><h4>Key findings</h4><ul><li>A raised neck zone and a softer head cradle follow cervical curvature.</li><li>Thousands of open cells keep micro-climate airflow moving, so heat doesn’t get trapped.</li><li>One continuous structure with zero glue seams.</li></ul></section>` + fine
    },
    wp02: {
      meta: "WP-02 · Plantar & Gait Engineering",
      title: "3D Foot Contouring and Multi-Density Lattice Modulation for Custom Orthotic Insoles",
      html: `
        <section><h4>Abstract</h4><p>Custom 3D insoles use the wearer’s 3D plantar contour to set the exact height and position of the arch. Distinct lattice densities across the forefoot, arch and heel balance flex, structural support and cushioning.</p></section>
        <section><h4>Biomechanical methodology</h4><ul><li>Foot data capture and 3D plantar scanning.</li><li>Plantar pressure distribution guides where the lattice flexes and where it holds.</li><li>Custom design, 3D printing in TPU soft rubber, post-processing and finishing.</li></ul></section>
        <section><h4>Key parameters</h4><dl>
          <div><dt>Sizing</dt><dd>Custom, to the individual foot scan</dd></div>
          <div><dt>Forefoot</dt><dd>Decompression &amp; rebound</dd></div>
          <div><dt>Arch</dt><dd>Structural support</dd></div>
          <div><dt>Heel</dt><dd>Shock absorption</dd></div>
          <div><dt>Material</dt><dd>TPU soft rubber, multiple hardness grades</dd></div>
          <div><dt>Skin-safety tests</dt><dd>Skin irritation · skin sensitization · cytotoxicity</dd></div>
          <div><dt>Durability</dt><dd>Flex fatigue test: no cracking</dd></div>
        </dl></section>
        <section><h4>Key findings</h4><ul><li>Arch support where it matters, heel cushioning where impact lands.</li><li>Open lattice cells ventilate and wick sweat.</li><li>Elastic lattice rebounds and resists flattening.</li></ul></section>` + fine
    },
    wp03: {
      meta: "WP-03 · Clinical Additive Orthotics",
      title: "Digital Torso Scanning, Biocompatible Elastomers, and Traceable Custom Spinal & Fixation Bracing",
      html: `
        <section><h4>Abstract</h4><p>Custom spinal bracing starts from the torso’s 3D contour, with every support zone defined point by point. The orthotic shell is modeled to the individual torso with dedicated ventilation ports and strap mounting positions, and is fine-tuned for fit during clinical try-on.</p></section>
        <section><h4>Biomechanical methodology</h4><ul><li>3D optical scanning with 0.5 mm scan precision.</li><li>Parametric 3D reconstruction and zone-specific support definition.</li><li>Industrial additive manufacturing and post-processing.</li><li>Evaluation by orthotic professionals for support requirements and fit.</li></ul></section>
        <section><h4>Key parameters</h4><dl>
          <div><dt>Spinal braces</dt><dd>Patient-specific torso contour · ventilation ports · strap mounts</dd></div>
          <div><dt>External fixation</dt><dd>Rapid 3D scan · lightweight open-lattice shell · wrist, elbow, lower limb</dd></div>
          <div><dt>Traceability</dt><dd>Stored client profiles for refinement and reorders</dd></div>
          <div><dt>Clinical heritage</dt><dd>Surgical guides · 1:1 anatomical models · prosthetic sockets</dd></div>
        </dl></section>
        <section><h4>Key findings</h4><ul><li>A lighter, more breathable brace than bulky standard braces.</li><li>Open-lattice fixation shells allow airflow and straightforward cleaning.</li></ul></section>
        <section><h4>Clinical note</h4><p>Appearance concepts for custom-fit bracing; they do not represent clinical results. Professional clinical assessment and fitting required.</p></section>` + fine
    }
  };
  let last = null;
  function open(id, btn){
    const w = WP[id]; if (!w) return;
    document.getElementById("wpdMeta").textContent = w.meta;
    document.getElementById("wpdTitle").textContent = w.title;
    document.getElementById("wpdContent").innerHTML = w.html;
    last = btn;
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    document.documentElement.classList.add("dlg-open");
  }
  function close(){ if (dlg.open) dlg.close(); document.documentElement.classList.remove("dlg-open"); if (last) last.focus(); }
  document.querySelectorAll(".wp-open").forEach(b => b.addEventListener("click", () => open(b.dataset.wp, b)));
  document.getElementById("wpdClose").addEventListener("click", close);
  dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
  dlg.addEventListener("close", () => document.documentElement.classList.remove("dlg-open"));
})();

/* ---------- contact inquiry form ---------- */
(function(){
  const form = document.getElementById("contactForm");
  if (!form) return;
  const err = document.getElementById("cfErr");
  const ok = document.getElementById("cfOk");
  form.addEventListener("submit", e => {
    e.preventDefault();
    const name = form.elements.name.value.trim();
    const email = form.elements.email.value.trim();
    const msg = form.elements.message.value.trim();
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !msg) {
      if (err) err.textContent = "Please add your name, a valid email and a short message.";
      if (ok) ok.hidden = true;
      return;
    }
    if (err) err.textContent = "";
    if (ok) ok.hidden = false;
  });
})();


/* ---------- v2 Interactive Helpers (PDP gallery, Filters, Regions, B2B/B2C forms) ---------- */
(function(){
  // PDP thumbnail switcher
  document.querySelectorAll(".pdp-thumb").forEach(btn => {
    btn.addEventListener("click", () => {
      const wrap = btn.closest(".pdp-gallery");
      const mainImg = wrap && wrap.querySelector(".pdp-main-img img");
      const thumbImg = btn.querySelector("img");
      if (!mainImg || !thumbImg) return;
      mainImg.src = thumbImg.src;
      mainImg.alt = thumbImg.alt;
      wrap.querySelectorAll(".pdp-thumb").forEach(x => x.classList.toggle("active", x === btn));
    });
  });

  // Guides & White Papers category filters
  document.querySelectorAll(".filter-pills").forEach(bar => {
    const targetSel = bar.dataset.target;
    const cards = targetSel ? [...document.querySelectorAll(targetSel)] : [];
    bar.querySelectorAll(".filter-pill").forEach(pill => {
      pill.addEventListener("click", () => {
        const val = pill.dataset.filter || "all";
        bar.querySelectorAll(".filter-pill").forEach(x => {
          const on = x === pill;
          x.classList.toggle("active", on);
          x.setAttribute("aria-pressed", String(on));
        });
        cards.forEach(card => {
          const cat = card.dataset.cat || "";
          card.hidden = (val !== "all" && cat !== val);
        });
      });
    });
  });

  // Support multi-region policy selector
  const regTabs = [...document.querySelectorAll(".region-tab[data-region]")];
  const regPanels = [...document.querySelectorAll(".region-panel[data-region-panel]")];
  if (regTabs.length && regPanels.length) {
    regTabs.forEach(tab => {
      tab.addEventListener("click", () => {
        const code = tab.dataset.region;
        regTabs.forEach(t => t.classList.toggle("active", t === tab));
        regPanels.forEach(p => { p.hidden = p.dataset.regionPanel !== code; });
      });
    });
  }

  // B2B Partner, B2C Support & Order Tracking forms
  document.querySelectorAll("form[data-channel]").forEach(form => {
    form.addEventListener("submit", e => {
      e.preventDefault();
      const ch = form.dataset.channel;
      const msg = form.querySelector(".v2-form-msg");
      if (!msg) return;
      if (ch === "b2b-partner") {
        msg.textContent = "✓ B2B partner inquiry received. Our Global Partnerships team (sales@iqcradle.com) will respond within 2 business days.";
      } else if (ch === "order-track") {
        msg.textContent = "Order tracking portal activates at regional commercial launch. For existing dispatch inquiries, email support@iqcradle.com.";
      } else {
        msg.textContent = "✓ Support inquiry received. Our Customer Care team (support@iqcradle.com) will reply shortly.";
      }
    });
  });
})();
