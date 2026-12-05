/* Hi Tech Sofa: shared site script (home + gallery) */
document.documentElement.classList.add("js");

const SUPABASE_URL = "https://efobfvnvkpciavnszxtq.supabase.co";
const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVmb2Jmdm52a3BjaWF2bnN6eHRxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODA1Mzg5MzQsImV4cCI6MjA5NjExNDkzNH0.23L0TKA7pVPvaIEvOr1xiXTCvSDj3MYatDH0IS-kc3A";
const GALLERY_TABLE = "Sofa Gallary";

/* Friendly names for database categories (database values stay unchanged) */
const CATEGORY_LABELS = {
  "Sofa": "Sofas",
  "Beds": "Beds",
  "Dining Table": "Dining Tables",
  "Bedroom Chair": "Bedroom Chairs",
  "Making Sofa": "Custom-Made Sofas"
};

function categoryLabel(category) {
  return CATEGORY_LABELS[category] || category;
}

function getSupabase() {
  if (!window.supabase || !window.supabase.createClient) return null;
  if (!window.__sb) window.__sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  return window.__sb;
}

/* ---------- Footer year ---------- */
const yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Header: scrolled state + mobile menu ---------- */
const header = document.getElementById("siteHeader");
const navToggle = document.getElementById("navToggle");

function onScroll() {
  if (header) header.classList.toggle("is-scrolled", window.scrollY > 10);
}
window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

function setNav(open) {
  document.body.classList.toggle("nav-open", open);
  if (navToggle) {
    navToggle.setAttribute("aria-expanded", String(open));
    navToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
  }
}

if (navToggle) {
  navToggle.addEventListener("click", () => setNav(!document.body.classList.contains("nav-open")));
  document.querySelectorAll(".site-nav a").forEach((a) => a.addEventListener("click", () => setNav(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") setNav(false); });
}

/* ---------- Active nav link while scrolling (home) ---------- */
const sectionLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
if (sectionLinks.length && "IntersectionObserver" in window) {
  const linkFor = new Map(sectionLinks.map((a) => [a.getAttribute("href").slice(1), a]));
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      sectionLinks.forEach((a) => a.classList.remove("active"));
      const link = linkFor.get(entry.target.id);
      if (link) link.classList.add("active");
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  linkFor.forEach((_, id) => {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  });
}

/* ---------- Scroll reveal ---------- */
function initReveal(root = document) {
  const items = root.querySelectorAll(".reveal:not(.is-visible)");
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

  items.forEach((el) => {
    // Stagger siblings that are part of a grid
    const siblings = [...el.parentElement.children].filter((c) => c.classList.contains("reveal"));
    const i = siblings.indexOf(el);
    if (i > 0) el.style.setProperty("--d", `${Math.min(i, 6) * 0.08}s`);
    io.observe(el);
  });
}
initReveal();

/* ---------- Hero slideshow (Ken Burns crossfade) ---------- */
const HERO_IMAGES = [
  `${SUPABASE_URL}/storage/v1/object/public/Sofa%20Gallary/Sofa/sofa28.jpg`,
  `${SUPABASE_URL}/storage/v1/object/public/Sofa%20Gallary/Making%20Sofa/making_sofa103.jpg`,
  `${SUPABASE_URL}/storage/v1/object/public/Sofa%20Gallary/Beds/bed_back14.jpg`,
  `${SUPABASE_URL}/storage/v1/object/public/Sofa%20Gallary/Dining%20Table/dining_table12.jpg`,
  `${SUPABASE_URL}/storage/v1/object/public/Sofa%20Gallary/Bedroom%20Chair/bedroom_chair14.jpg`
];
const SLIDE_MS = 6000;

(function initHero() {
  const slidesEl = document.getElementById("heroSlides");
  const dotsEl = document.getElementById("heroDots");
  if (!slidesEl) return;

  slidesEl.parentElement.style.setProperty("--slide-ms", `${SLIDE_MS}ms`);

  const slides = HERO_IMAGES.map((src) => {
    const slide = document.createElement("div");
    slide.className = "hero-slide";
    slide.dataset.src = src;
    slidesEl.appendChild(slide);
    return slide;
  });

  const dots = HERO_IMAGES.map((_, i) => {
    if (!dotsEl) return null;
    const dot = document.createElement("button");
    dot.className = "hero-dot";
    dot.type = "button";
    dot.setAttribute("aria-label", `Show image ${i + 1}`);
    dot.addEventListener("click", () => { show(i); restart(); });
    dotsEl.appendChild(dot);
    return dot;
  });

  function load(slide) {
    if (slide.dataset.src) {
      slide.style.backgroundImage = `url("${slide.dataset.src}")`;
      delete slide.dataset.src;
    }
  }

  let current = -1;
  let timer;

  function show(i) {
    load(slides[i]);
    load(slides[(i + 1) % slides.length]); // preload next
    slides.forEach((s, n) => s.classList.toggle("is-active", n === i));
    dots.forEach((d, n) => {
      if (!d) return;
      d.classList.remove("is-active");
      if (n === i) { void d.offsetWidth; d.classList.add("is-active"); }
    });
    current = i;
  }

  function restart() {
    clearInterval(timer);
    timer = setInterval(() => show((current + 1) % slides.length), SLIDE_MS);
  }

  show(0);
  restart();

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) clearInterval(timer); else restart();
  });
})();

/* ---------- Open / closed badge ---------- */
(function initOpenStatus() {
  const el = document.getElementById("openStatus");
  if (!el) return;
  // Showroom time is IST (UTC+5:30)
  const now = new Date();
  const ist = new Date(now.getTime() + (now.getTimezoneOffset() + 330) * 60000);
  const day = ist.getDay(); // 0 = Sunday
  const mins = ist.getHours() * 60 + ist.getMinutes();
  const open = day !== 0 && mins >= 600 && mins < 1200;
  el.textContent = open ? "Open now" : "Closed now";
  el.classList.add(open ? "is-open" : "is-closed");
})();

/* ---------- Collection cards: fill any missing image from the gallery ---------- */
window.addEventListener("load", async () => {
  const cards = document.querySelectorAll(".collection-card[data-category] img:not([src]), .collection-card[data-category] img[src='']");
  if (!cards.length) return;
  const sb = getSupabase();
  if (!sb) return;
  const { data } = await sb.from(GALLERY_TABLE).select("category,image_url").order("id", { ascending: false }).limit(400);
  if (!data) return;
  cards.forEach((img) => {
    const cat = img.closest(".collection-card").dataset.category;
    const match = data.find((row) => row.category === cat);
    if (match) img.src = match.image_url;
  });
});

/* ---------- Enquiry form (FormSubmit, free) ---------- */
(function initContactForm() {
  const form = document.getElementById("contactForm");
  if (!form) return;
  const statusEl = document.getElementById("formStatus");
  const btn = document.getElementById("submitBtn");

  function setStatus(msg, type) {
    statusEl.textContent = msg;
    statusEl.className = `form-status ${type || ""}`;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    let valid = true;
    form.querySelectorAll("[required]").forEach((input) => {
      const ok = input.value.trim() !== "" && input.checkValidity();
      input.closest(".field").classList.toggle("has-error", !ok);
      if (!ok) valid = false;
    });
    if (!valid) {
      setStatus("Please fill in your name, phone and a valid email.", "error");
      return;
    }

    btn.disabled = true;
    const original = btn.textContent;
    btn.textContent = "Sending…";
    setStatus("");

    try {
      const response = await fetch("https://formsubmit.co/ajax/sales.hitechsofa@gmail.com", {
        method: "POST",
        headers: { Accept: "application/json" },
        body: new FormData(form)
      });
      const result = await response.json();
      if (String(result.success) === "true") {
        form.reset();
        setStatus("Thank you! We've received your enquiry and will contact you soon.", "success");
      } else {
        throw new Error(result.message || "Submission failed");
      }
    } catch (err) {
      console.error(err);
      setStatus("Something went wrong. Please call or WhatsApp us on +91 93748 90120.", "error");
    } finally {
      btn.disabled = false;
      btn.textContent = original;
    }
  });

  form.querySelectorAll("input").forEach((input) =>
    input.addEventListener("input", () => input.closest(".field")?.classList.remove("has-error"))
  );
})();

/* ---------- Discourage casual image saving ---------- */
document.addEventListener("contextmenu", (e) => {
  if (e.target.tagName === "IMG") e.preventDefault();
});
