import { vehicles } from "./data.js";
import { money, icon } from "./ui.js";
const form = document.querySelector("#booking-form");
const fields = form.elements;
const dateFormat = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const today = dateFormat.format(new Date()).slice(0, 10);
const day = 86400000;
function dateAfter(days) {
  return new Date(Date.parse(today + "T12:00:00Z") + days * day)
    .toISOString()
    .slice(0, 10);
}
// Resolve New York wall time across daylight-saving transitions. At a repeated hour use the first occurrence.
function instant(date, time) {
  if (!date || !time) return NaN;
  const wall = Date.parse(date + "T" + time + "Z");
  for (const hours of [4, 5]) {
    const ms = wall + hours * 3600000;
    if (Number.isFinite(ms) && dateFormat.format(ms) === date + " " + time)
      return ms;
  }
  return NaN;
}
fields.vehicle.replaceChildren(
  ...vehicles.map((v) => new Option(v.name, v.id)),
);
const requested = new URLSearchParams(location.search).get("id");
fields.vehicle.value = vehicles.some((v) => v.id === requested)
  ? requested
  : "porsche-911-gt3";
fields.startDate.min = today;
fields.startDate.value = dateAfter(1);
fields.endDate.value = dateAfter(2);
const layout = document.querySelector(".booking-layout");
const review = document.querySelector("#review");
function estimate() {
  const car = vehicles.find((v) => v.id === fields.vehicle.value);
  const start = instant(fields.startDate.value, fields.startTime.value);
  const end = instant(fields.endDate.value, fields.endTime.value);
  fields.endDate.min = fields.startDate.value || today;
  fields.startTime.setCustomValidity(
    !Number.isFinite(start)
      ? "Choose a valid New York pickup time."
      : start < Date.now()
        ? "Choose a future pickup."
        : "",
  );
  fields.endTime.setCustomValidity(
    !Number.isFinite(end)
      ? "Choose a valid New York return time."
      : end <= start
        ? "Return must be after pickup."
        : "",
  );
  const days =
    start >= Date.now() && end > start ? Math.ceil((end - start) / day) : 0;
  const delivery = fields.delivery.checked ? 75 : 0;
  const driver = fields.driver.checked ? 25 * days : 0;
  const lines = days
    ? `<div><dt>${days} day${days === 1 ? "" : "s"} × ${money(car.price)}</dt><dd>${money(days * car.price)}</dd></div>${delivery ? "<div><dt>Vehicle delivery</dt><dd>" + money(delivery) + "</dd></div>" : ""}${driver ? "<div><dt>Additional driver</dt><dd>" + money(driver) + "</dd></div>" : ""}<div class="total"><dt>Demo total</dt><dd>${money(days * car.price + delivery + driver)}</dd></div>`
    : "<div><dt>Select valid dates to see an estimate.</dt></div>";
  document.querySelector("#summary").innerHTML =
    `<img src="${car.image}" alt="${car.name}"><p class="eyebrow">Reservation estimate</p><h3>${car.name}</h3><dl class="bill">${lines}</dl><small>Illustrative USD pricing. No charge or booking is processed.</small>`;
  return { car, lines };
}
form.addEventListener("input", estimate);
function focusReview() {
  review.tabIndex = -1;
  review.focus();
  review.scrollIntoView({ block: "start" });
}
form.addEventListener("submit", (event) => {
  event.preventDefault();
  const { car, lines } = estimate();
  if (!form.reportValidity()) return;
  layout.hidden = true;
  review.hidden = false;
  review.innerHTML = `<p class="eyebrow ruled">Reservation review</p><h2>${car.name}</h2><p>Pickup · ${fields.pickupLocation.value}, ${fields.startDate.value} at ${fields.startTime.value}</p><p>Return · ${fields.returnLocation.value}, ${fields.endDate.value} at ${fields.endTime.value}</p><small>New York local time</small><dl class="bill">${lines}</dl><div class="actions"><button id="confirm" class="btn ink">Confirm demo reservation ${icon("arrow")}</button><button id="edit" class="text-link">Edit itinerary</button></div>`;
  focusReview();
  document.querySelector("#edit").onclick = () => {
    review.hidden = true;
    layout.hidden = false;
    fields.vehicle.focus();
  };
  document.querySelector("#confirm").onclick = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(4));
    const reference =
      "UNY-" +
      Array.from(bytes, (v) => v.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
    review.innerHTML = `<p class="eyebrow ruled">Demonstration complete</p><h2>Your drive is <em>planned.</em></h2><p>${car.name} · Reference <strong>${reference}</strong></p><p>This is a local demonstration. No vehicle has been reserved, no payment taken and no email sent.</p><a class="text-link" href="fleet.html">Return to the fleet ${icon("up")}</a>`;
    focusReview();
  };
});
estimate();
