import { vehicles } from "./data.js";
import { setupTrack, controls, gestures } from "./ui.js";
const ids = ["porsche-911-gt3", "audi-r8", "mercedes-amg-gt"];
const heroImages = [
  "assets/images/hero/porsche-911.webp",
  "assets/images/hero/audi-r8.webp",
  "assets/images/hero/mercedes-amg.webp",
];
const hero = document.querySelector(".hero");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let slide = 0;
function feature(direction) {
  slide = (slide + direction + ids.length) % ids.length;
  const car = vehicles.find((v) => v.id === ids[slide]);
  const picture = hero.querySelector("picture");
  picture.querySelector("source").srcset = heroImages[slide].replace(
    ".webp",
    "-mobile.webp",
  );
  const img = picture.querySelector("img");
  img.src = heroImages[slide];
  img.alt = car.name + " in a New York architectural setting";
  if (!reduced.matches)
    img.animate(
      [
        { clipPath: "inset(0 15% 0 0)", opacity: 0.6 },
        { clipPath: "inset(0)", opacity: 1 },
      ],
      { duration: 520 },
    );
  const link = document.querySelector("#featured-model");
  link.textContent = car.name;
  link.href = "vehicle.html?id=" + car.id;
  document.querySelector("#hero-page").textContent =
    "0" + (slide + 1) + " / 03";
}
document.querySelector("#hero-prev").onclick = () => feature(-1);
document.querySelector("#hero-next").onclick = () => feature(1);
hero.tabIndex = 0;
gestures(hero, feature);
setupTrack(document.querySelector("#featured-fleet"), [
  ...ids.map((id) => vehicles.find((v) => v.id === id)),
  ...vehicles.filter((v) => !ids.includes(v.id)),
]);
const story = document.querySelector(".story");
const stages = [
  [
    "assets/images/hero/porsche-911.webp",
    "The exterior",
    "A low stance and a fixed wing define the GT3 silhouette.",
  ],
  [
    "assets/images/story/approach.webp",
    "The approach",
    "Follow the line of the front wing towards the cabin.",
  ],
  [
    "assets/images/story/door.webp",
    "At the door",
    "The sculpted flank brings the driver’s side into view.",
  ],
  [
    "assets/images/story/cockpit.webp",
    "The cockpit",
    "Settle behind the wheel, with every control within reach.",
  ],
  [
    "assets/images/story/instruments.webp",
    "The instruments",
    "A closer look at the displays around the driver.",
  ],
  [
    "assets/images/story/stitching.webp",
    "The materials",
    "Trace the stitching across the dark upholstery.",
  ],
  [
    "assets/images/story/cabin.webp",
    "Inside the GT3",
    "Take in the cabin before planning your drive.",
  ],
];
const frames = document.querySelector("#story-frames");
frames.innerHTML = stages
  .map(
    ([image, title], index) =>
      `<img loading="lazy" decoding="async" src="${image}" alt="${title} of the silver Porsche 911 GT3" style="opacity:${index === 0 ? 1 : 0}">`,
  )
  .join("");
const images = [...frames.children];
let current = -1;
function render(progress) {
  const value = Math.min(1, Math.max(0, progress)) * (stages.length - 1);
  const index = Math.round(value);
  images.forEach((img, n) => {
    const distance = value - n;
    img.style.opacity = Math.max(0, 1 - Math.abs(distance));
    img.style.transform = reduced.matches
      ? "none"
      : "scale(" +
        (1 + Math.max(0, Math.min(1, distance + 0.65)) * 0.035) +
        ")";
    img.setAttribute("aria-hidden", n !== index);
  });
  if (index !== current) {
    document.querySelector("#story-caption").textContent =
      stages[index][1] + " — " + stages[index][2];
    document.querySelector("#story-reserve").hidden =
      index !== stages.length - 1;
    current = index;
  }
  document.querySelector(".story-meter b").style.transform =
    "scaleX(" + (value + 1) / stages.length + ")";
}
const step = (dir) =>
  render(
    ((current + dir + stages.length) % stages.length) / (stages.length - 1),
  );
controls(
  document.querySelector("#story-controls"),
  () => step(-1),
  () => step(1),
  "story frame",
);
const stage = story.querySelector(".story-stage");
stage.tabIndex = 0;
gestures(stage, (dir) => {
  if (!story.classList.contains("story-driven")) step(dir);
});
const desktop = matchMedia(
  "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
);
let stop;
function mode() {
  stop?.();
  story.classList.toggle(
    "story-driven",
    desktop.matches && Boolean(window.Motion),
  );
  render(0);
  if (story.classList.contains("story-driven"))
    stop = window.Motion.scroll(render, {
      target: story,
      offset: ["start start", "end end"],
    });
}
function activate() {
  mode();
  if (window.Motion && !reduced.matches) {
    window.Motion.animate(
      ".hero-copy > *",
      { opacity: [0, 1], y: [14, 0] },
      { duration: 0.65, delay: window.Motion.stagger(0.07) },
    );
  }
}
desktop.addEventListener("change", mode);
if (document.readyState === "complete") activate();
else {
  mode();
  window.addEventListener("load", activate, { once: true });
}
