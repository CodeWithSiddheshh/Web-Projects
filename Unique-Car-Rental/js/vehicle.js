import { vehicles } from "./data.js";
import { money, icon, controls, gestures, setupTrack } from "./ui.js";
const id = new URLSearchParams(location.search).get("id") || "porsche-911-gt3";
const car = vehicles.find((v) => v.id === id);
const page = document.querySelector("#vehicle-content");
if (!car) {
  page.innerHTML =
    '<div class="section"><h1>Vehicle unavailable</h1><p>This model is outside the current collection.</p><a class="text-link" href="fleet.html">Explore the fleet</a></div>';
} else {
  document.title = car.name + " | Unique New York";
  document.querySelector("meta[name=description]").content = car.description;
  document.querySelector('meta[property="og:title"]').content = document.title;
  document.querySelector('meta[property="og:description"]').content =
    car.description;
  document.querySelector('meta[property="og:image"]').content = car.image;
  const specs = [
    ["Engine", car.engine],
    ["Power", car.power],
    ["Transmission", car.transmission],
    ["Seats", car.seats],
    ["Acceleration", car.acceleration],
  ];
  page.innerHTML = `<div class="vehicle-hero"><img src="${car.id === "porsche-911-gt3" ? "assets/images/hero/porsche-911.webp" : car.image}" alt="${car.name} exterior"><div><p class="eyebrow ruled">${car.brand} / ${car.category}</p><h1>${car.name}</h1></div></div><div class="section vehicle-layout"><div><p class="eyebrow ruled">${car.trim}</p><h2>Inside the <em>${car.name}.</em></h2><p>${car.description}</p><div class="gallery" tabindex="0" aria-label="Vehicle photographs"><img id="gallery-image" alt=""><button id="expand" aria-label="Open fullscreen gallery">${icon("expand")}</button></div><div class="gallery-nav"><button id="exterior">Exterior</button><button id="interior">Interior</button><span class="photo-count"></span><div class="gallery-nav" id="gallery-controls"></div></div><h2>Specifications</h2><dl class="specs">${specs.map(([k, v]) => "<div><dt>" + k + "</dt><dd>" + v + "</dd></div>").join("")}</dl><p class="fine"><a href="${car.source}" target="_blank" rel="noopener">Manufacturer specifications</a> · Images are illustrative.</p><h2>Vehicle highlights</h2><ul>${car.highlights.map((h) => "<li>" + h + "</li>").join("")}</ul><h2>Rental conditions</h2><p>Daily demo rates apply per started 24-hour period. For a real rental, confirm eligibility, insurance, deposit and mileage terms with the provider.</p></div><aside class="panel summary"><p class="eyebrow">Daily demo rate</p><h3>${money(car.price)} <small>/ day</small></h3><p>${car.name} · ${car.seats} seats</p><a class="btn ink" href="booking.html?id=${car.id}">Plan this drive ${icon("up")}</a></aside></div><div class="section"><p class="eyebrow ruled">The collection</p><div class="section-head"><h2>Other ways to <em>drive.</em></h2></div><div class="track" tabindex="0" id="related" aria-label="Related vehicles"></div><div class="track-tools" data-track="related"></div></div>`;
  const gallery = [
    [car.image, "Front exterior"],
    [car.alternateImage || car.image, "Alternate exterior"],
    [car.interior, "Cockpit"],
  ];
  const dialog = document.querySelector("#lightbox");
  let index = 0;
  function show(value) {
    index = (value + gallery.length) % gallery.length;
    for (const img of [
      document.querySelector("#gallery-image"),
      dialog.querySelector("img"),
    ]) {
      img.src = gallery[index][0];
      img.alt = car.name + " · " + gallery[index][1];
    }
    document
      .querySelector("#exterior")
      .setAttribute("aria-pressed", index !== 2);
    document
      .querySelector("#interior")
      .setAttribute("aria-pressed", index === 2);
    document.querySelector(".photo-count").textContent =
      index + 1 + " / " + gallery.length;
  }
  for (const box of [
    document.querySelector("#gallery-controls"),
    dialog.querySelector(".light-tools"),
  ])
    controls(
      box,
      () => show(index - 1),
      () => show(index + 1),
      "photograph",
    );
  for (const el of [dialog, document.querySelector(".gallery")])
    gestures(el, (dir) => show(index + dir));
  document.querySelector("#exterior").onclick = () => show(0);
  document.querySelector("#interior").onclick = () => show(2);
  document.querySelector("#expand").onclick = () => dialog.showModal();
  dialog.querySelector(".light-close").onclick = () => dialog.close();
  dialog.onclick = (e) => {
    if (e.target === dialog) dialog.close();
  };
  show(0);
  setupTrack(
    document.querySelector("#related"),
    vehicles
      .filter((v) => car.id !== v.id)
      .sort(
        (a, b) =>
          Number(b.category === car.category) -
          Number(a.category === car.category),
      ),
  );
}
