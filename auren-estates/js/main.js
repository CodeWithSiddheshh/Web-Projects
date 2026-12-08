import { createJourney } from "./animation.js";
import { connectInteractions } from "./interactions.js";
import { createShowroom, prepareInterface } from "./showroom.js";

const canvas = document.getElementById("world");
const loading = document.getElementById("loading");
const bar = document.getElementById("load-progress");
const label = document.getElementById("load-label");
const inspection = document.querySelector(".inspection");
const notice = document.getElementById("render-notice");
const navs = [...document.querySelectorAll(".main-nav a")];
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const chapterIds = [
  "home",
  "architecture",
  "interiors",
  "lifestyle",
  "property",
];
let world;
let journey;
let loadingRun = 0;
const tools = document.querySelector(".showroom-tools");
const dock = document.querySelector(".journey-dock");
const header = document.querySelector(".site-header");
const homeCopy = document.querySelector("#home .editorial");
const propertyCopy = document.querySelector("#property .editorial");
const inspectionControls = inspection.querySelector(".inspection-controls");
const overview = document.getElementById("explorer");
const portrait = matchMedia("(max-width: 900px) and (orientation: portrait)");
let layoutFrame = 0;

function layout() {
  layoutFrame = 0;
  const top = tools.getBoundingClientRect().bottom;
  const bottom = dock.getBoundingClientRect().top;
  const stage = canvas.getBoundingClientRect();
  const gutter = header.getBoundingClientRect().left;
  const style = document.documentElement.style;
  style.setProperty("--tools-edge", Math.ceil(top) + "px");
  style.setProperty("--dock-size", Math.ceil(stage.height - bottom) + "px");
  style.setProperty(
    "--property-copy-edge",
    Math.round(stage.height - propertyCopy.getBoundingClientRect().top + 12) +
      "px",
  );
  function frame(copy, mode = "tour") {
    const box = copy?.getBoundingClientRect();
    const compared = box && box.height > 0;
    const controls =
      copy === propertyCopy && !inspection.hidden
        ? inspectionControls.getBoundingClientRect()
        : null;
    if (portrait.matches) {
      let end = compared ? box.top - 10 : stage.height * 0.58;
      if (controls?.height) end = Math.min(end, controls.top - 5);
      return [gutter, top + 8, stage.width - gutter, end];
    }
    const left = compared ? box.right + 16 : stage.width * 0.43;
    let end = (mode === "tour" ? bottom : stage.height) - 15;
    if (controls?.height && controls.right > left)
      end = Math.min(end, controls.top - 5);
    return [left, top + 10, stage.width - gutter, end];
  }
  const frames = {
    home: frame(homeCopy),
    property: frame(propertyCopy),
    overview: frame(overview, "overview"),
  };
  world?.setLayout(frames);
}

function queueLayout() {
  if (!layoutFrame) layoutFrame = requestAnimationFrame(layout);
}

const observer = new ResizeObserver(queueLayout);
for (const node of [
  canvas,
  tools,
  dock,
  header,
  homeCopy,
  propertyCopy,
  overview,
  inspectionControls,
])
  observer.observe(node);
window.visualViewport?.addEventListener("resize", queueLayout, {
  passive: true,
});
const showroom = createShowroom({
  reduced,
  world: () => world,
  draw: (state) => world?.apply(state),
  journey: () => journey,
  onDockChange: layout,
});

journey = createJourney({
  initialRoute: showroom.itinerary,
  reduced,
  onState: showroom.onCursor,
  onChange(index) {
    document.body.dataset.scene = String(index);
    showroom.onChapter(index);
    for (const anchor of navs) {
      if (anchor.hash === `#${chapterIds[index]}`)
        anchor.setAttribute("aria-current", "location");
      else anchor.removeAttribute("aria-current");
    }
  },
});
const openLocation = connectInteractions(
  { go: showroom.goChapter, pause: showroom.pause, resume: showroom.resume },
  () => world,
  () => showroom.selected.name,
);

const actions = document.getElementById("load-actions");
const retry = document.getElementById("load-retry");
const illustrated = document.getElementById("load-illustrated");
const weights = {
  engine: 8,
  interface: 6,
  models: 28,
  materials: 16,
  environments: 14,
  architecture: 12,
  shaders: 8,
  gpu: 6,
  frame: 2,
};
const messages = {
  engine: "Preparing the viewer",
  interface: "Preparing materials and models",
  models: "Preparing materials and models",
  materials: "Preparing materials and models",
  environments: "Preparing light and reflections",
  architecture: "Assembling The Coastal Residence",
  shaders: "Preparing the 3D views",
  gpu: "Preparing the 3D views",
  frame: "Load complete",
};
const ui = [...document.body.children].filter(
  (node) => node !== loading && !node.matches("script,noscript"),
);
let illustratedSelected = false;

function paint() {
  return new Promise((resolve) => {
    if (document.hidden) setTimeout(resolve, 0);
    else requestAnimationFrame(() => setTimeout(resolve, 0));
  });
}

function showLoader() {
  for (const dialog of document.querySelectorAll("dialog[open]"))
    dialog.close();
  loading.hidden = false;
  actions.hidden = true;
  bar.hidden = false;
  bar.value = 0;
  label.textContent = "Preparing the viewer · 0%";
  document.documentElement.classList.add("initializing");
  for (const node of ui) node.inert = true;
}

function createProgress(token) {
  const finished = new Map();
  return (task, done, total) => {
    if (token !== loadingRun) return;
    finished.set(task, (weights[task] * done) / total);
    const sum = [...finished.values()].reduce(
      (amount, part) => amount + part,
      0,
    );
    const percent =
      task === "frame" ? 100 : Math.min(99, Math.floor(sum + 1e-8));
    if (percent <= bar.value) return;
    bar.value = percent;
    label.textContent = `${messages[task]} · ${percent}%`;
  };
}

function reveal() {
  document.documentElement.classList.remove("initializing");
  for (const node of ui) node.inert = false;
  loading.hidden = true;
  journey.refresh();
  openLocation();
}

function showFailure(
  error,
  message = "The 3D experience could not be prepared.",
) {
  loadingRun++;
  world?.dispose();
  world = undefined;
  document.documentElement.classList.remove("has-webgl");
  inspection.hidden = true;
  showLoader();
  bar.hidden = true;
  label.textContent = message;
  actions.hidden = false;
  if (error)
    console.warn("Auren Estates could not prepare the walkthrough.", error);
}

async function start() {
  const token = ++loadingRun;
  world?.dispose();
  world = undefined;
  illustratedSelected = false;
  performance.mark("auren:startup");
  showLoader();
  const progress = createProgress(token);
  try {
    // Gate the experience on interface readiness and the complete resident scene.
    const [, renderer] = await Promise.all([
      prepareInterface((done, total) => progress("interface", done, total)),
      import("./scene.js").then(async ({ createScene }) => {
        if (token !== loadingRun) return null;
        performance.mark("auren:engine-module");
        const context = canvas.getContext("webgl2", {
          antialias: true,
          alpha: false,
          powerPreference: "high-performance",
        });
        if (!context || context.isContextLost()) {
          showFailure(null, "The 3D viewer is unavailable on this browser.");
          return null;
        }
        performance.mark("auren:context-ready");
        const renderer = createScene(canvas, reduced, context);
        world = renderer;
        progress("engine", 1, 1);
        await renderer.prepare(showroom.selected, progress);
        return renderer;
      }),
    ]);
    if (token !== loadingRun) return;
    inspection.hidden = false;
    notice.hidden = true;
    showroom.refresh();
    layout();
    renderer.apply(showroom.state);
    renderer.renderNow();
    await renderer.syncGPU();
    if (token !== loadingRun) return;
    performance.mark("auren:hero-live");
    document.documentElement.classList.add("has-webgl");
    progress("frame", 1, 1);
    await paint();
    if (token === loadingRun) {
      reveal();
      performance.mark("auren:revealed");
    }
  } catch (error) {
    if (token === loadingRun) showFailure(error);
  }
}

retry.addEventListener("click", start);
illustrated.addEventListener("click", async () => {
  const token = ++loadingRun;
  illustratedSelected = true;
  showLoader();
  try {
    await prepareInterface(
      (done, total) => {
        if (token !== loadingRun) return;
        const percent = Math.floor((done * 100) / total);
        bar.value = percent;
        label.textContent = `Preparing the illustrated walkthrough · ${percent}%`;
      },
      { illustrated: true },
    );
    if (token !== loadingRun) return;
    notice.hidden = false;
    showroom.refresh();
    reveal();
  } catch (error) {
    if (token === loadingRun)
      showFailure(error, "The illustrated walkthrough could not be prepared.");
  }
});
canvas.addEventListener("webglcontextlost", (event) => {
  event.preventDefault();
  if (!illustratedSelected)
    showFailure(
      null,
      "The 3D viewer was interrupted. Try again once it reconnects.",
    );
});
canvas.addEventListener("webglcontextrestored", () => {
  if (!illustratedSelected) start();
});
start();
