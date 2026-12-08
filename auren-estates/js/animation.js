import Lenis from "./vendor/lenis.module.js";

const chapterIds = [
  "home",
  "architecture",
  "interiors",
  "lifestyle",
  "property",
];

export function createJourney({ initialRoute, onChange, onState, reduced }) {
  const track = document.getElementById("journey");
  const sections = chapterIds.map((id) => document.getElementById(id));
  const progress = document.querySelector(".journey-progress span");
  const gsap = window.gsap;
  const route = initialRoute;
  let chapter = -1;
  let lenis;
  let ticker;
  let paused = false;
  let drawn = -1;
  let limit = 1;
  let changed = true;
  let scrollFrame = 0;
  let layoutFrame = 0;
  let viewportWidth = window.innerWidth;
  let viewportHeight = window.innerHeight;
  const touch = matchMedia("(pointer: coarse)");

  function measure() {
    const next = Math.max(1, track.offsetHeight - window.innerHeight);
    const heightOnly =
      viewportWidth === window.innerWidth &&
      viewportHeight !== window.innerHeight;
    viewportWidth = window.innerWidth;
    viewportHeight = window.innerHeight;
    if (next !== limit) {
      limit = next;
      lenis?.resize();
      if (touch.matches && heightOnly && drawn >= 0) {
        const y = Math.round(drawn * next);
        if (Math.abs(window.scrollY - y) > 1) {
          if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
          else window.scrollTo({ top: y, behavior: "instant" });
        }
      }
    }
    changed = true;
  }

  function update(fraction) {
    const position = Math.min(1, Math.max(0, fraction));
    if (position === drawn) return;
    drawn = position;
    const sample = route.sample(position, reduced.matches);
    const index = chapterIds.indexOf(sample.stop.section);
    if (index !== chapter) {
      chapter = index;
      sections.forEach((section, i) => {
        section.classList.toggle("is-active", i === index);
        section.querySelector(".chapter-content").inert = i !== index;
      });
      onChange(index);
    }
    progress.style.setProperty("--progress", String(position));
    onState(position, sample);
  }

  function flushScroll() {
    if (!changed) return;
    changed = false;
    update((lenis?.animatedScroll ?? window.scrollY) / limit);
  }

  function queueScroll() {
    changed = true;
    if (!lenis && !scrollFrame)
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        flushScroll();
      });
  }

  function queueLayout() {
    if (layoutFrame) return;
    layoutFrame = requestAnimationFrame(() => {
      layoutFrame = 0;
      measure();
      queueScroll();
    });
  }

  function positionSections() {
    const runway = route.extent - 100;
    track.style.setProperty("--journey-span", runway + "svh");
    for (const section of sections) {
      const stop = route.sections.get(section.id);
      section.style.setProperty(
        "--chapter-offset",
        runway * stop.fraction + "svh",
      );
    }
  }

  function refresh() {
    drawn = -1;
    measure();
    flushScroll();
  }

  function setup() {
    if (lenis) {
      gsap.ticker.remove(ticker);
      lenis.destroy();
      lenis = undefined;
    }
    if (gsap && !reduced.matches) {
      lenis = new Lenis({
        lerp: 0.2,
        smoothWheel: true,
        syncTouch: false,
        anchors: false,
        autoRaf: false,
        autoResize: false,
        prevent: (node) =>
          node.matches?.(".cinematic .editorial") &&
          node.scrollHeight > node.clientHeight + 1,
      });
      lenis.on("scroll", queueScroll);
      ticker = () => {
        lenis.raf(performance.now());
        flushScroll();
      };
      gsap.ticker.add(ticker);
      if (paused) lenis.stop();
    }
    refresh();
  }

  positionSections();
  document.documentElement.classList.add("cinematic");
  setup();
  reduced.addEventListener("change", setup);
  window.addEventListener(
    "scroll",
    () => {
      if (!lenis) queueScroll();
    },
    { passive: true },
  );
  window.addEventListener("resize", queueLayout, { passive: true });
  new ResizeObserver(queueLayout).observe(track);

  function go(id, instant = false, focus = false) {
    const stop =
      route.sections.get(id) || route.stops.find((item) => item.key === id);
    if (!stop) return;
    measure();
    const y = Math.min(limit, Math.ceil(stop.fraction * limit));
    const immediate =
      instant || reduced.matches || Math.abs(window.scrollY - y) < 1;
    const complete = () => {
      changed = true;
      flushScroll();
      if (focus)
        document
          .getElementById(stop.section)
          ?.querySelector("h1,h2")
          .focus({ preventScroll: true });
    };
    if (lenis)
      lenis.scrollTo(y, {
        immediate,
        duration: 0.85,
        onComplete: complete,
        force: true,
      });
    else {
      window.scrollTo({ top: y, behavior: immediate ? "instant" : "smooth" });
      if (immediate) complete();
      else window.addEventListener("scrollend", complete, { once: true });
    }
  }

  return {
    go,
    refresh,
    pause() {
      paused = true;
      lenis?.stop();
    },
    resume() {
      paused = false;
      lenis?.start();
    },
  };
}
