export function connectInteractions(
  journey,
  scene,
  property = () => "The Coastal Residence",
) {
  const menu = document.querySelector(".menu-toggle");
  const header = document.querySelector(".site-header");
  const nav = document.getElementById("main-nav");
  const menuLabel = menu.querySelector(".menu-label");
  const menuBackdrop = header.querySelector(".menu-backdrop");
  const compactHeader = matchMedia("(max-width:900px)");
  const dialog = document.getElementById("viewing");
  const form = document.getElementById("enquiry-form");
  const result = document.getElementById("enquiry-result");
  const nameField = form.elements.namedItem("name");
  const download = document.getElementById("download-enquiry");
  const status = document.getElementById("enquiry-status");
  const model = document.getElementById("model-drag");
  const gallery = document.querySelector(".inspection");
  let opener;
  let draft = "";
  let drag;
  let draftProperty;

  const menuIsOpen = () => menu.getAttribute("aria-expanded") === "true";

  function showMenu(open, restoreFocus = false) {
    header.classList.toggle("menu-open", open);
    menu.setAttribute("aria-expanded", String(open));
    menuLabel.textContent = open ? "Close" : "Menu";
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    nav.inert = compactHeader.matches && !open;
    if (restoreFocus) menu.focus({ preventScroll: true });
  }

  function resetMenuForViewport() {
    const focusInNav = nav.contains(document.activeElement);
    showMenu(false, compactHeader.matches && focusInNav);
    nav.toggleAttribute("data-lenis-prevent", compactHeader.matches);
  }

  function showViewing(source) {
    if (dialog.open) return;
    showMenu(false);
    opener = source;
    journey.pause();
    const residence = property();
    if (draftProperty !== residence) {
      draftProperty = residence;
      draft = "";
      form.hidden = false;
      result.hidden = true;
    }
    document.getElementById("viewing-property").textContent = residence;
    dialog.showModal();
  }

  resetMenuForViewport();
  compactHeader.addEventListener("change", resetMenuForViewport);
  menu.addEventListener("click", () => showMenu(!menuIsOpen()));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menuIsOpen()) showMenu(false, true);
  });
  document.addEventListener("focusin", (event) => {
    if (menuIsOpen() && !nav.contains(event.target) && event.target !== menu)
      showMenu(false);
  });
  document.addEventListener("click", (event) => {
    if (
      menuIsOpen() &&
      !nav.contains(event.target) &&
      !menu.contains(event.target)
    ) {
      showMenu(false, event.target === menuBackdrop);
    }
  });
  menuBackdrop.addEventListener("wheel", (event) => event.preventDefault(), {
    passive: false,
  });

  let lastLocation;
  const handleLocation = () => {
    if (location.hash === lastLocation) return;
    const id = location.hash.slice(1);
    if (
      id === "viewing" &&
      document.documentElement.classList.contains("initializing")
    )
      return;
    lastLocation = location.hash;
    if (id === "viewing") showViewing(document.querySelector(".viewing-link"));
    else if (id && id !== "home-title") journey.go(id, true);
    else if (!id) journey.go("home", true);
  };

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    )
      return;
    const anchor = event.target.closest('a[href^="#"]');
    if (!anchor) return;
    const id = anchor.hash.slice(1);
    if (id === "home-title") {
      event.preventDefault();
      journey.go("home", true, true);
      if (location.hash !== "#home") history.pushState(null, "", "#home");
      lastLocation = location.hash;
      return;
    }
    if (id === "viewing") {
      event.preventDefault();
      showMenu(false);
      showViewing(anchor);
      return;
    }
    if (!document.getElementById(id)?.classList.contains("chapter")) return;
    event.preventDefault();
    const focusChapter =
      event.detail === 0 || (nav.contains(anchor) && menuIsOpen());
    showMenu(false);
    if (!dialog.open) journey.resume();
    journey.go(id, false, focusChapter);
    if (location.hash !== anchor.hash) history.pushState(null, "", anchor.hash);
    lastLocation = location.hash;
  });

  window.addEventListener("popstate", handleLocation);
  window.addEventListener("hashchange", handleLocation);
  handleLocation();

  dialog.addEventListener("close", () => {
    journey.resume();
    if (location.hash === "#viewing") {
      history.replaceState(null, "", location.pathname + location.search);
      lastLocation = location.hash;
    }
    if (opener?.getClientRects().length) opener.focus({ preventScroll: true });
    opener = undefined;
  });

  nameField.addEventListener("input", () => nameField.setCustomValidity(""));
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const values = new FormData(form);
    const name = String(values.get("name")).trim();
    if (!name) {
      nameField.setCustomValidity("Enter your full name.");
      nameField.reportValidity();
      return;
    }
    if (!form.reportValidity()) return;
    const email = String(values.get("email")).trim();
    const time = String(values.get("time"));
    const message = String(values.get("message")).trim();
    draft = [
      "AUREN ESTATES — PRIVATE VIEWING",
      `Demonstration enquiry for ${property()}. This file has not been sent.`,
      "",
      `Name: ${name}`,
      `Email: ${email}`,
      `Preferred time: ${time}`,
      ...(message ? ["", "Message", message] : []),
      "",
    ].join("\n");
    form.hidden = true;
    result.hidden = false;
    status.focus();
  });
  document.getElementById("edit-enquiry").addEventListener("click", () => {
    draft = "";
    result.hidden = true;
    form.hidden = false;
    nameField.focus();
  });
  download.addEventListener("click", () => {
    if (!draft) return;
    const url = URL.createObjectURL(
      new Blob([draft], { type: "text/plain;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "auren-estates-viewing-enquiry.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  });

  const orbit = (horizontal, vertical = 0) =>
    scene()?.orbit(horizontal, vertical);
  gallery.querySelectorAll("[data-orbit]").forEach((button) => {
    button.addEventListener("click", () => {
      const direction = Number(button.dataset.orbit);
      if (direction) orbit(direction * 0.26);
      else scene()?.resetOrbit();
    });
  });
  model.addEventListener("keydown", (event) => {
    const directions = {
      ArrowLeft: [-0.13, 0],
      ArrowRight: [0.13, 0],
      ArrowUp: [0, -0.1],
      ArrowDown: [0, 0.1],
    };
    if (!directions[event.key]) return;
    event.preventDefault();
    orbit(...directions[event.key]);
  });
  model.addEventListener("pointerdown", (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    model.setPointerCapture(event.pointerId);
    model.classList.add("is-dragging");
  });
  model.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    orbit((drag.x - event.clientX) * 0.006, (drag.y - event.clientY) * 0.004);
    drag.x = event.clientX;
    drag.y = event.clientY;
  });
  model.addEventListener("lostpointercapture", () => {
    drag = undefined;
    model.classList.remove("is-dragging");
  });
  return handleLocation;
}
