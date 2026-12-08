import { properties, roomList } from "./catalog.js";
import { itineraryFor, tourState, overviewState } from "./tour.js";
import { createPicker } from "./picker.js";
import { descriptor, tourDescriptor, environments } from "./story.js";

const one = (id) => document.getElementById(id);
const nameByScene = ["model", "arrival", "interiors", "terrace", "cutaway"];
const thumbnail = (index) => `./assets/images/thumb-${nameByScene[index]}.webp`;
const bedroomThumbnail = "./assets/images/thumb-bedroom.webp";
const previews = new Map();

async function decodePreview(src) {
  if (previews.has(src)) return;
  const response = await fetch(src);
  if (!response.ok)
    throw new Error(`Could not load the interface image ${src}.`);
  const url = URL.createObjectURL(await response.blob());
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    if (previews.has(src)) URL.revokeObjectURL(url);
    else previews.set(src, image);
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function setPreview(element, src) {
  element.dataset.previewSource = src;
  const image = previews.get(src);
  if (!image) return;
  element.style.backgroundImage = `url("${image.src}")`;
}

export async function prepareInterface(onReady, { illustrated = false } = {}) {
  const images = nameByScene.flatMap((chapter, index) =>
    illustrated
      ? [
          thumbnail(index),
          `./assets/images/${chapter}.webp`,
          `./assets/images/mobile-${chapter}.webp`,
        ]
      : [thumbnail(index)],
  );
  images.push(bedroomThumbnail);
  const fonts = [
    "400 16px Cormorant",
    "italic 400 16px Cormorant",
    "500 16px Manrope",
  ];
  const total = images.length + fonts.length;
  let finished = 0;
  await Promise.all([
    ...fonts.map(async (font) => {
      if (!(await document.fonts.load(font)).length)
        throw new Error("An interface font is missing.");
      onReady(++finished, total);
    }),
    ...images.map(async (src) => {
      await decodePreview(src);
      onReady(++finished, total);
    }),
  ]);
}

function addOption(select, value, text) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = text;
  select.append(option);
}

function headline(element, primary, secondary) {
  const emphasis = document.createElement("em");
  emphasis.textContent = secondary;
  element.replaceChildren(
    document.createTextNode(primary),
    document.createElement("br"),
    emphasis,
  );
}

export function createShowroom({
  reduced,
  world,
  draw,
  journey,
  onDockChange,
}) {
  const body = document.body;
  const floorSelect = one("floor-select");
  const floorPicker = createPicker(floorSelect, "Floor");
  const panel = one("explorer");
  const plan = one("illustrated-plan");
  const orbitZone = one("overview-drag");
  const controlModes = [...document.querySelectorAll("[data-mode-target]")];
  const lightButtons = [...document.querySelectorAll("[data-light]")];
  const chapters = [...document.querySelectorAll(".chapter")];
  const dock = document.querySelector(".journey-dock");
  const sceneNav = dock.querySelector(".scenes");
  const sceneSelect = one("cinematic-stop");
  const sceneChoice = one("cinematic-room");
  const journeyProgress = dock.querySelector(".journey-progress");
  const scenePicker = createPicker(sceneSelect, "Scene in this chapter");
  let mode = "tour";
  const selected = properties.coastal;
  const itinerary = itineraryFor(selected);
  let currentState = tourState(selected, 0);
  let cursor = 0;
  let chapter = 0;
  let overviewFloor = null;
  let exploded = false;
  let motion;
  let activeStory = "";
  let activeGroup = "";
  let storyReveal;
  let environment = "day";

  function compose(state) {
    currentState = state;
    draw({ ...state, mode, environment });
  }

  function updateTone() {
    const active = world() ? environment : "day";
    body.dataset.environment = active;
    body.dataset.tone =
      active === "night" || (mode === "tour" && chapter > 0 && chapter < 4)
        ? "dark"
        : "light";
  }

  function updateStory() {
    const context = descriptor(
      selected,
      overviewFloor,
      null,
      world() ? environment : "day",
    );
    one("story-heading").textContent = context.head;
    one("overview-description").textContent = context.room;
    one("story-light").textContent = context.light;
    const story = one("scene-story");
    if (!reduced.matches && story.animate && !panel.hidden) {
      story.getAnimations().forEach((animation) => animation.cancel());
      story.animate(
        [
          { opacity: 0.28, clipPath: "inset(0 0 20% 0)" },
          { opacity: 1, clipPath: "inset(0)" },
        ],
        { duration: 320, easing: "cubic-bezier(.22,.7,.3,1)" },
      );
    }
  }

  function updateLightControls() {
    for (const button of lightButtons) {
      button.disabled = !world();
      button.title = world() ? "" : "Live lighting needs WebGL";
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.light === (world() ? environment : "day")),
      );
    }
    updateTone();
  }

  function updatePropertyUI() {
    one("explorer-property").textContent = selected.name;
    document.querySelector(".chapter-home .eyebrow").textContent =
      selected.name;
    headline(one("home-title"), ...selected.title);
    chapters[0].querySelector(".chapter-copy").textContent = selected.intro;

    for (let index = 1; index < chapters.length; index++) {
      const [eyebrow, first, second, description] = selected.chapters[index];
      const section = chapters[index];
      section.querySelector(".eyebrow").textContent = eyebrow;
      headline(section.querySelector("h2"), first, second);
      if (description)
        section.querySelector(".chapter-copy").textContent = description;
    }
    document.querySelectorAll(".specs dd").forEach((item, i) => {
      item.textContent = selected.specs[i];
    });
    const previewByGroup = {
      model: 0,
      arrival: 1,
      ground: 2,
      outdoor: 3,
      overview: 4,
    };
    dock.classList.add("journey-resolved");
    sceneNav.replaceChildren(
      ...itinerary.groups.map((group) => {
        const button = document.createElement("button");
        const image = document.createElement("span");
        const label = document.createElement("span");
        const index = previewByGroup[group.id];
        button.type = "button";
        button.className = "scene-preview";
        button.dataset.tourGroup = group.id;
        image.className = "preview-image";
        setPreview(
          image,
          group.id === "private" ? bedroomThumbnail : thumbnail(index),
        );
        label.textContent = group.label;
        button.append(image, label);
        button.addEventListener("click", () => goChapter(group.first.key));
        return button;
      }),
    );
    activeStory = activeGroup = "";
    one("scene-total").textContent = String(itinerary.stops.length).padStart(
      2,
      "0",
    );
    updateTone();
  }

  function updatePlan() {
    plan.hidden = Boolean(world()) || mode === "tour";
    if (plan.hidden) return;
    const floor = overviewFloor || selected.floors[0];
    const rooms = roomList(floor);
    const minX = Math.min(...rooms.map((room) => room.plan[0])) - 0.3;
    const minZ = Math.min(...rooms.map((room) => room.plan[1])) - 0.3;
    const spanX =
      Math.max(...rooms.map((room) => room.plan[0] + room.plan[2])) -
      minX +
      0.3;
    const spanZ =
      Math.max(...rooms.map((room) => room.plan[1] + room.plan[3])) -
      minZ +
      0.3;
    plan.setAttribute(
      "aria-label",
      `${selected.name}, ${floor.name} illustrated plan`,
    );
    const labels = rooms.map((room) => {
      const label = document.createElement("span");
      label.className = "plan-room";
      label.textContent = room.name;
      label.style.left = `${((room.plan[0] - minX) / spanX) * 100}%`;
      label.style.top = `${((room.plan[1] - minZ) / spanZ) * 100}%`;
      label.style.width = `${(room.plan[2] / spanX) * 100}%`;
      label.style.height = `${(room.plan[3] / spanZ) * 100}%`;
      return label;
    });
    plan.replaceChildren(...labels);
  }

  function updatePanel() {
    panel.hidden = mode === "tour";
    for (const button of controlModes)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.modeTarget === mode),
      );
    const modelAvailable = Boolean(world());
    orbitZone.hidden = mode !== "overview" || !modelAvailable;
    one("overview-hint").hidden = orbitZone.hidden;
    document.querySelectorAll(".model-buttons button").forEach((button) => {
      button.disabled = !modelAvailable;
    });
    one("cutaway-toggle").disabled = !modelAvailable || Boolean(overviewFloor);
    one("cutaway-toggle").setAttribute(
      "aria-pressed",
      String(exploded || Boolean(overviewFloor)),
    );
    one("cutaway-toggle").textContent = overviewFloor
      ? "Floor cutaway"
      : exploded
        ? "Complete model"
        : "Exploded model";
    floorSelect.replaceChildren();
    addOption(floorSelect, "", "All floors");
    for (const floor of selected.floors)
      addOption(floorSelect, floor.id, floor.name);
    floorSelect.value = overviewFloor?.id || "";
    floorPicker.refresh();
    updateLightControls();
    updateStory();
    updatePlan();
  }

  function stopMotion() {
    motion?.kill();
    motion = undefined;
  }

  function syncTour(sample) {
    const { stop, index, stair } = sample;
    const groupChanged = stop.group !== activeGroup;
    if (groupChanged) {
      activeGroup = stop.group;
      const active = sceneNav.querySelector(
        "[data-tour-group=" + stop.group + "]",
      );
      for (const button of sceneNav.children) {
        if (button === active) button.setAttribute("aria-current", "step");
        else button.removeAttribute("aria-current");
      }
      if (active) {
        const start = active.offsetLeft - sceneNav.offsetLeft;
        if (
          start < sceneNav.scrollLeft ||
          start + active.offsetWidth >
            sceneNav.scrollLeft + sceneNav.clientWidth
        ) {
          sceneNav.scrollTo({
            left: start - (sceneNav.clientWidth - active.offsetWidth) * 0.5,
            behavior: reduced.matches ? "instant" : "smooth",
          });
        }
      }
      const stops = itinerary.stops.filter((item) => item.group === stop.group);
      sceneSelect.replaceChildren();
      for (const item of stops) addOption(sceneSelect, item.key, item.name);
      const hidden = stops.length < 2;
      if (sceneChoice.hidden !== hidden) {
        sceneChoice.hidden = hidden;
        onDockChange();
      }
    }
    const key = stop.key + (stair ? ":stairs" : "");
    if (key === activeStory) return;
    activeStory = key;
    if (groupChanged || sceneSelect.value !== stop.key) {
      sceneSelect.value = stop.key;
      scenePicker.refresh();
    }
    one("journey-location").textContent = stair
      ? "Stair and landing"
      : stop.floor
        ? stop.floor.name + " " + String.fromCharCode(183) + " " + stop.name
        : stop.name;
    one("scene-number").textContent = String(index + 1).padStart(2, "0");
    const section = document.getElementById(stop.section);
    if (stop.section !== "home" && stop.section !== "property") {
      const story = tourDescriptor(selected, stop, stair, environment);
      section.querySelector(".eyebrow").textContent = story.label;
      section.querySelector("h2").textContent = story.title;
      section.querySelector(".chapter-copy").textContent = story.copy;
      storyReveal?.cancel();
      if (!reduced.matches)
        storyReveal = section.querySelector(".editorial").animate(
          [
            { opacity: 0.72, transform: "translateY(4px)" },
            { opacity: 1, transform: "translateY(0)" },
          ],
          { duration: 200, easing: "ease-out" },
        );
    }
  }

  function onCursor(position, sample) {
    cursor = position;
    if (mode !== "tour") return;
    const toured = String(position > 0.008);
    if (body.dataset.toured !== toured) body.dataset.toured = toured;
    const value = String(Math.round(position * 100));
    if (journeyProgress.getAttribute("aria-valuenow") !== value)
      journeyProgress.setAttribute("aria-valuenow", value);
    syncTour(sample);
    if (sample.state !== currentState) compose(sample.state);
  }

  function onChapter(index) {
    chapter = index;
    updateTone();
  }

  function changeMode(next) {
    if (!["tour", "overview"].includes(next) || next === mode) return;
    stopMotion();
    mode = next;
    body.dataset.mode = mode;
    document.documentElement.classList.toggle("exploring", mode !== "tour");
    journey().refresh();
    world()?.resetOrbit();
    if (mode === "tour") {
      journey().resume();
      const sample = itinerary.sample(cursor, reduced.matches);
      activeStory = "";
      syncTour(sample);
      compose(sample.state);
    } else {
      journey().pause();
      exploded = false;
      compose(overviewState(selected, overviewFloor, exploded));
    }
    updateTone();
    updatePanel();
    one("showroom-status").textContent =
      selected.name +
      ". " +
      controlModes.find((button) => button.dataset.modeTarget === mode)
        .textContent +
      ".";
  }

  for (const button of controlModes)
    button.addEventListener("click", () =>
      changeMode(button.dataset.modeTarget),
    );
  for (const button of lightButtons)
    button.addEventListener("click", () => {
      if (!world() || environment === button.dataset.light) return;
      environment = button.dataset.light;
      updateLightControls();
      updateStory();
      compose(currentState);
      one("showroom-status").textContent =
        `${environments[environment].name} lighting selected.`;
    });
  floorSelect.addEventListener("change", () => {
    stopMotion();
    overviewFloor =
      selected.floors.find((floor) => floor.id === floorSelect.value) || null;
    world()?.resetOrbit();
    updatePanel();
    compose(overviewState(selected, overviewFloor, exploded));
  });
  one("cutaway-toggle").addEventListener("click", () => {
    exploded = !exploded;
    updatePanel();
    const from = currentState;
    const to = overviewState(selected, overviewFloor, exploded);
    stopMotion();
    if (!window.gsap || reduced.matches) {
      compose(to);
      return;
    }
    const blend = { t: 0 };
    motion = window.gsap.to(blend, {
      t: 1,
      duration: 0.55,
      ease: "sine.inOut",
      onUpdate: () =>
        compose({
          ...to,
          cutaway: from.cutaway + (to.cutaway - from.cutaway) * blend.t,
        }),
      onComplete: () => {
        motion = undefined;
      },
    });
  });

  function adjust(action) {
    const renderer = world();
    if (!renderer || mode !== "overview") return;
    if (action === "left") renderer.orbit(-0.25, 0);
    if (action === "right") renderer.orbit(0.25, 0);
    if (action === "in") renderer.zoom(0.85);
    if (action === "out") renderer.zoom(1.18);
    if (action === "reset") renderer.resetOrbit();
  }
  document
    .querySelectorAll(".model-buttons button")
    .forEach((button) =>
      button.addEventListener("click", () => adjust(button.dataset.view)),
    );
  const pointers = new Map();
  let spacing = 0;
  const pinchDistance = () => {
    const [a, b] = pointers.values();
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };
  orbitZone.addEventListener("pointerdown", (event) => {
    if (mode !== "overview" || event.button !== 0 || pointers.size >= 2) return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    spacing = pinchDistance();
    orbitZone.setPointerCapture(event.pointerId);
  });
  orbitZone.addEventListener("pointermove", (event) => {
    const last = pointers.get(event.pointerId);
    if (!last || mode !== "overview") return;
    pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
    if (pointers.size === 2) {
      const next = pinchDistance();
      if (spacing > 3 && next > 3) world()?.zoom(spacing / next);
      spacing = next;
    } else
      world()?.orbit(
        (last.x - event.clientX) * 0.006,
        (last.y - event.clientY) * 0.004,
      );
  });
  const releasePointer = (event) => {
    pointers.delete(event.pointerId);
    spacing = pinchDistance();
  };
  orbitZone.addEventListener("lostpointercapture", releasePointer);
  orbitZone.addEventListener("pointercancel", releasePointer);
  orbitZone.addEventListener(
    "wheel",
    (event) => {
      if (mode !== "overview") return;
      event.preventDefault();
      world()?.zoom(
        Math.exp(Math.max(-90, Math.min(90, event.deltaY)) * 0.0031),
      );
    },
    { passive: false },
  );
  const sceneSurface = document.querySelector(".stage");
  function preventGesture(event) {
    if (event.cancelable) event.preventDefault();
  }
  sceneSurface.addEventListener(
    "wheel",
    (event) => {
      if (event.ctrlKey || event.metaKey) preventGesture(event);
    },
    { passive: false },
  );
  sceneSurface.addEventListener(
    "touchstart",
    (event) => {
      if (event.touches.length > 1) preventGesture(event);
    },
    { passive: false },
  );
  for (const gesture of ["gesturestart", "gesturechange", "dblclick"]) {
    sceneSurface.addEventListener(gesture, preventGesture, { passive: false });
  }
  orbitZone.addEventListener("keydown", (event) => {
    const map = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "in",
      ArrowDown: "out",
      Home: "reset",
    };
    if (!map[event.key]) return;
    event.preventDefault();
    adjust(map[event.key]);
  });

  function goChapter(id, instant, focus) {
    const stop =
      itinerary.sections.get(id) ||
      itinerary.stops.find((item) => item.key === id);
    if (!stop) return;
    if (mode === "tour") {
      journey().go(id, instant, focus);
      return;
    }
    stopMotion();
    mode = "tour";
    exploded = false;
    body.dataset.mode = mode;
    world()?.resetOrbit();
    document.documentElement.classList.remove("exploring");
    journey().refresh();
    journey().resume();
    updateTone();
    updatePanel();
    journey().go(id, instant, focus);
    const sample = itinerary.sample(cursor, reduced.matches);
    syncTour(sample);
    compose(sample.state);
  }

  sceneSelect.addEventListener("change", () => {
    scenePicker.refresh();
    goChapter(sceneSelect.value);
  });
  updatePropertyUI();
  updatePanel();
  syncTour(itinerary.sample(0));
  return {
    get selected() {
      return selected;
    },
    get state() {
      return { ...currentState, mode, environment };
    },
    get itinerary() {
      return itinerary;
    },
    onChapter,
    onCursor,
    goChapter,
    refresh() {
      for (const element of document.querySelectorAll("[data-preview-source]"))
        setPreview(element, element.dataset.previewSource);
      activeStory = "";
      updatePanel();
      if (mode === "tour") syncTour(itinerary.sample(cursor, reduced.matches));
    },
    pause: () => journey().pause(),
    resume: () => {
      if (mode === "tour") journey().resume();
    },
  };
}
