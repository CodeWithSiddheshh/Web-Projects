import { vehicles } from "./data.js";
import { card, isSaved } from "./ui.js";
const form = document.querySelector("#filters");
function options(name, values) {
  form.elements[name].replaceChildren(
    ...values.map(([value, label]) => new Option(label, value)),
  );
}
for (const [name, all] of [
  ["category", "All categories"],
  ["brand", "All brands"],
  ["transmission", "Any transmission"],
  ["seats", "Any seating"],
]) {
  const values = [...new Set(vehicles.map((v) => v[name]))].sort();
  options(name, [
    ["", all],
    ...values.map((v) => [v, name === "seats" ? v + " seats" : v]),
  ]);
}
options("price", [
  ["", "Any daily rate"],
  [300, "Up to $300"],
  [400, "Up to $400"],
  [500, "Up to $500"],
  [900, "Up to $900"],
]);
options("sort", [
  ["", "Featured"],
  ["low", "Price · low to high"],
  ["high", "Price · high to low"],
  ["name", "Vehicle name · A–Z"],
]);
form.elements.saved.checked =
  new URLSearchParams(location.search).get("saved") === "1";
const results = document.querySelector("#results");
const normalize = (value) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
function render() {
  const data = Object.fromEntries(new FormData(form));
  const rows = vehicles.filter(
    (v) =>
      normalize(v.name).includes(normalize(data.search.trim())) &&
      ["brand", "category", "transmission", "seats"].every(
        (k) => !data[k] || String(v[k]) === data[k],
      ) &&
      (!data.price || v.price <= Number(data.price)) &&
      (!data.saved || isSaved(v.id)),
  );
  const sorts = {
    low: (a, b) => a.price - b.price,
    high: (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name),
  };
  if (sorts[data.sort]) rows.sort(sorts[data.sort]);
  document.querySelector("#count").textContent =
    rows.length + " of " + vehicles.length + " vehicles";
  results.innerHTML = rows.length
    ? rows.map(card).join("")
    : '<div><h3>No matching vehicles</h3><p>Try another search or clear your filters.</p><button class="text-link" id="empty-clear">Clear filters</button></div>';
  document
    .querySelector("#empty-clear")
    ?.addEventListener("click", () => form.reset());
}
form.addEventListener("input", render);
form.addEventListener("reset", () => requestAnimationFrame(render));
document.addEventListener("favouriteschange", () => {
  if (form.elements.saved.checked) render();
});
document.querySelector("#view").onclick = (event) => {
  const list = results.classList.toggle("list");
  event.currentTarget.textContent = list ? "Grid view" : "List view";
};
render();
