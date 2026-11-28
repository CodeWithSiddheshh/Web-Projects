export const icon = (name) =>
  `<svg aria-hidden="true" class="icon"><use href="assets/icons/ui.svg#${name}"></use></svg>`;
export const money = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);
const savedKey = "unique-favourites-v1";
let saved = [];
try {
  const stored = JSON.parse(localStorage.getItem(savedKey));
  if (Array.isArray(stored))
    saved = stored.filter((item) => typeof item === "string");
} catch {}
export const isSaved = (id) => saved.includes(id);
let timer;
export function toast(message) {
  const box = document.querySelector("#toast");
  box.textContent = message;
  clearTimeout(timer);
  timer = setTimeout(() => (box.textContent = ""), 2400);
}
export function toggleFavourite(id) {
  saved = isSaved(id) ? saved.filter((item) => item !== id) : [...saved, id];
  try {
    localStorage.setItem(savedKey, JSON.stringify(saved));
  } catch {}
  toast(isSaved(id) ? "Added to favourites" : "Removed from favourites");
}
export function card(car) {
  const href = "vehicle.html?id=" + car.id;
  return `<article class="car"><a class="car-photo" href="${href}" aria-label="Explore ${car.name}"><img loading="lazy" src="${car.image}" alt="${car.name} exterior"></a><button class="fav" data-fav="${car.id}" aria-label="Favourite ${car.name}" aria-pressed="${isSaved(car.id)}">${icon("heart")}</button><div><div class="car-meta"><span>${car.category}</span><span>${money(car.price)} / day</span></div><h3><a href="${href}">${car.name}</a></h3></div></article>`;
}
export function controls(container, previous, next, label) {
  container.innerHTML = `<button type="button" aria-label="Previous ${label}">${icon("left")}</button><button type="button" aria-label="Next ${label}">${icon("right")}</button>`;
  const [prev, forward] = container.querySelectorAll("button");
  prev.onclick = previous;
  forward.onclick = next;
  return [prev, forward];
}
export function gestures(element, change) {
  element.addEventListener("keydown", (event) => {
    if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
    event.preventDefault();
    change(event.key === "ArrowLeft" ? -1 : 1);
  });
  let start;
  element.addEventListener("pointerdown", (e) => {
    start = [e.clientX, e.clientY];
  });
  element.addEventListener("pointercancel", () => {
    start = null;
  });
  element.addEventListener("pointerup", (e) => {
    if (
      start &&
      Math.abs(e.clientX - start[0]) > 45 &&
      Math.abs(e.clientY - start[1]) < 65
    )
      change(e.clientX < start[0] ? 1 : -1);
    start = null;
  });
}
export function setupTrack(track, cars) {
  track.innerHTML = cars.map(card).join("");
  const box = document.querySelector('[data-track="' + track.id + '"]');
  const distance = () =>
    track.children[1]?.offsetLeft - track.children[0].offsetLeft ||
    track.clientWidth;
  function move(dir) {
    track.scrollBy({
      left: dir * distance(),
      behavior: matchMedia("(prefers-reduced-motion:reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  const buttons = controls(
    box,
    () => move(-1),
    () => move(1),
    "vehicle",
  );
  const status = document.createElement("span");
  box.prepend(status);
  function update() {
    const first = Math.round(track.scrollLeft / distance()) + 1;
    status.textContent = "Vehicle " + first + " of " + cars.length;
    buttons[0].disabled = track.scrollLeft < 3;
    buttons[1].disabled =
      track.scrollWidth - track.clientWidth - track.scrollLeft < 3;
  }
  track.addEventListener("scroll", update, { passive: true });
  let drag;
  let suppressClick = false;
  track.addEventListener("dragstart", (event) => event.preventDefault());
  track.addEventListener("pointerdown", (event) => {
    if (
      event.pointerType !== "mouse" ||
      event.button !== 0 ||
      event.target.closest("button")
    )
      return;
    suppressClick = false;
    drag = { x: event.clientX, left: track.scrollLeft };
  });
  track.addEventListener("pointermove", (event) => {
    if (!drag || !event.buttons) {
      drag = null;
      return;
    }
    const delta = event.clientX - drag.x;
    if (Math.abs(delta) < 6 && !suppressClick) return;
    suppressClick = true;
    track.classList.add("dragging");
    track.setPointerCapture(event.pointerId);
    track.scrollLeft = drag.left - delta;
  });
  function endDrag() {
    drag = null;
    track.classList.remove("dragging");
  }
  track.addEventListener("pointerup", endDrag);
  track.addEventListener("pointercancel", endDrag);
  track.addEventListener(
    "click",
    (event) => {
      if (suppressClick) {
        event.preventDefault();
        suppressClick = false;
      }
    },
    true,
  );
  new ResizeObserver(update).observe(track);
  track.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      move(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
  update();
}
