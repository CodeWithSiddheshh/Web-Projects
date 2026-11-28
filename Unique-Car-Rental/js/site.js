import { toggleFavourite, isSaved } from "./ui.js";
const menu = document.querySelector("#menu");
const nav = document.querySelector("#nav");
function closeMenu() {
  nav.classList.remove("open");
  menu.setAttribute("aria-expanded", "false");
  menu.setAttribute("aria-label", "Open menu");
}
menu.onclick = () => {
  if (nav.classList.contains("open")) return closeMenu();
  nav.classList.add("open");
  menu.setAttribute("aria-expanded", "true");
  menu.setAttribute("aria-label", "Close menu");
};
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && nav.classList.contains("open")) {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-fav]");
  if (!button) return;
  toggleFavourite(button.dataset.fav);
  document
    .querySelectorAll('[data-fav="' + button.dataset.fav + '"]')
    .forEach((el) =>
      el.setAttribute("aria-pressed", isSaved(button.dataset.fav)),
    );
  document.dispatchEvent(new Event("favouriteschange"));
});
const contact = document.querySelector("#contact");
if (contact)
  contact.addEventListener("submit", (event) => {
    event.preventDefault();
    const form = new FormData(contact);
    document.querySelector("#enquiry").textContent =
      "Enquiry preview · No message sent\n" +
      form.get("name") +
      " · " +
      form.get("email") +
      "\n" +
      form.get("message");
  });
