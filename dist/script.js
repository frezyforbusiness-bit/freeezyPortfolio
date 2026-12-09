document.documentElement.classList.add("js");

const menuButton = document.querySelector(".menu-toggle");
const siteNav = document.querySelector(".site-nav");
const navLinks = [...document.querySelectorAll('.site-nav a[href^="#"]')];
const homeLinks = document.querySelectorAll('a[href="#top"]');
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

homeLinks.forEach((link) => link.addEventListener("click", () => {
  document.querySelector("#top")?.focus({ preventScroll: true });
}));

if (menuButton && siteNav) {
  const closeMenu = () => {
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Open navigation");
    siteNav.classList.remove("is-open");
  };

  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
    siteNav.classList.toggle("is-open", !isOpen);
  });

  navLinks.forEach((link) => link.addEventListener("click", () => {
    closeMenu();
    const destination = document.querySelector(link.getAttribute("href"));
    destination?.focus({ preventScroll: true });
  }));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuButton.getAttribute("aria-expanded") === "true") {
      closeMenu();
      menuButton.focus();
    }
  });
  document.addEventListener("click", (event) => {
    if (!siteNav.contains(event.target) && !menuButton.contains(event.target)) closeMenu();
  });
}

const header = document.querySelector(".site-header");
const updateHeader = () => header?.classList.toggle("is-scrolled", window.scrollY > 24);
updateHeader();
window.addEventListener("scroll", updateHeader, { passive: true });

const revealItems = document.querySelectorAll(".reveal");
if (reducedMotion.matches || !("IntersectionObserver" in window)) {
  revealItems.forEach((item) => item.classList.add("is-visible"));
} else {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -30px 0px" });
  revealItems.forEach((item) => revealObserver.observe(item));
}

const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());


// Event-driven pointer effects: no idle animation loop, no touch tracking.
const finePointer = window.matchMedia("(hover: hover) and (pointer: fine) and (min-width: 761px)");
let removePointerMotion = () => {};
function configurePointerMotion() {
  removePointerMotion();
  if (reducedMotion.matches || !finePointer.matches) return;
  const cleanups = [];
  function track(element, render, reset) {
    let frame = 0;
    let point = null;
    const move = (event) => {
      if (event.pointerType && event.pointerType !== "mouse") return;
      point = { x: event.clientX, y: event.clientY };
      if (!frame) frame = requestAnimationFrame(() => {
        frame = 0;
        const rect = element.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        render(point.x - rect.left, point.y - rect.top, rect);
      });
    };
    const leave = () => { cancelAnimationFrame(frame); frame = 0; reset(); };
    element.addEventListener("pointermove", move, { passive: true });
    element.addEventListener("pointerleave", leave);
    element.addEventListener("blur", leave, true);
    window.addEventListener("blur", leave);
    window.addEventListener("scroll", leave, { passive: true });
    cleanups.push(() => {
      leave();
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerleave", leave);
      element.removeEventListener("blur", leave, true);
      window.removeEventListener("blur", leave);
      window.removeEventListener("scroll", leave);
    });
  }
  const clear = (element, names) => names.forEach(name => element.style.removeProperty(name));
  const hero = document.querySelector(".hero");
  if (hero) track(hero, (x, y, rect) => {
    document.body.style.setProperty("--fabric-x", `${(x / rect.width - .5) * 12}px`);
    document.body.style.setProperty("--fabric-y", `${(y / rect.height - .5) * 8}px`);
  }, () => clear(document.body, ["--fabric-x", "--fabric-y"]));
  document.querySelectorAll(".hero-link, .contact-link").forEach(button => {
    track(button, (x, y, rect) => {
      button.style.setProperty("--magnet-x", `${(x / rect.width - .5) * 12}px`);
      button.style.setProperty("--magnet-y", `${(y / rect.height - .5) * 10}px`);
    }, () => clear(button, ["--magnet-x", "--magnet-y"]));
  });
  document.querySelectorAll(".project-image").forEach(preview => {
    const card = preview.closest(".project-card");
    if (!card) return;
    // Track the stationary link, using the image’s untransformed layout size.
    track(card, (x, y, cardRect) => {
      const rect = { width: preview.offsetWidth, height: preview.offsetHeight };
      if (!rect.width || !rect.height) return;
      x = Math.max(0, Math.min(x, rect.width));
      y = Math.max(0, Math.min(y, rect.height));
      preview.style.setProperty("--tilt-x", `${-(y / rect.height - .5) * 5}deg`);
      preview.style.setProperty("--tilt-y", `${(x / rect.width - .5) * 5}deg`);
      preview.style.setProperty("--shine-x", `${x / rect.width * 100}%`);
      preview.style.setProperty("--shine-y", `${y / rect.height * 100}%`);
      // Keep the label inside its card while making it follow the pointer.
      const badge = preview.querySelector(".project-open");
      if (badge) {
        const targetX = Math.max(12, Math.min(x - badge.offsetWidth / 2, rect.width - badge.offsetWidth - 12));
        const targetY = Math.max(12, Math.min(y + 18, rect.height - badge.offsetHeight - 12));
        preview.style.setProperty("--badge-x", `${targetX - (rect.width - badge.offsetWidth - 16)}px`);
        preview.style.setProperty("--badge-y", `${targetY - (rect.height - badge.offsetHeight - 16)}px`);
      }
    }, () => clear(preview, ["--tilt-x", "--tilt-y", "--shine-x", "--shine-y", "--badge-x", "--badge-y"]));
  });
  removePointerMotion = () => cleanups.forEach(cleanup => cleanup());
}
configurePointerMotion();
reducedMotion.addEventListener("change", configurePointerMotion);
finePointer.addEventListener("change", configurePointerMotion);
