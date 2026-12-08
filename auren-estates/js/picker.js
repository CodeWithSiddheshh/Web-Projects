export function createPicker(select, label) {
  const id = select.id + "-options";
  const trigger = document.createElement("button");
  const list = document.createElement("div");
  trigger.type = "button";
  trigger.className = "picker-trigger";
  trigger.setAttribute("aria-haspopup", "listbox");
  trigger.setAttribute("aria-controls", id);
  trigger.setAttribute("aria-expanded", "false");
  list.id = id;
  list.className = "picker-options";
  list.hidden = true;
  list.setAttribute("role", "listbox");
  list.setAttribute("aria-label", label);
  list.setAttribute("data-lenis-prevent", "");
  select.classList.add("picker-backing");
  select.tabIndex = -1;
  select.setAttribute("aria-hidden", "true");
  const labelNode = document.querySelector(`label[for="${select.id}"]`);
  trigger.id = select.id + "-trigger";
  labelNode.htmlFor = trigger.id;
  select.after(trigger);
  document.body.append(list);
  let focused = 0;
  let options = [];

  function close(restore = false) {
    if (list.hidden) return;
    list.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    if (restore) trigger.focus({ preventScroll: true });
  }
  function position() {
    if (list.hidden) return;
    const rect = trigger.getBoundingClientRect();
    const max = Math.min(290, innerHeight - 24);
    const below = innerHeight - rect.bottom - 10;
    const above = rect.top - 10;
    list.style.width = `${rect.width}px`;
    list.style.left = `${rect.left}px`;
    const height = Math.max(56, Math.min(max, Math.max(below, above)));
    list.style.maxHeight = `${height}px`;
    const actual = Math.min(height, list.scrollHeight);
    list.style.top = `${below >= Math.min(actual, max) ? rect.bottom + 6 : Math.max(8, rect.top - actual - 6)}px`;
  }
  function go(index) {
    if (!options.length) return;
    focused = Math.max(0, Math.min(index, options.length - 1));
    options.forEach((button, i) => {
      button.tabIndex = i === focused ? 0 : -1;
    });
    options[focused].focus({ preventScroll: true });
    const item = options[focused].getBoundingClientRect();
    const visible = list.getBoundingClientRect();
    if (item.top < visible.top) list.scrollTop += item.top - visible.top;
    if (item.bottom > visible.bottom)
      list.scrollTop += item.bottom - visible.bottom;
  }
  function selectIndex(index) {
    const value = select.options[index].value;
    close(true);
    if (select.value === value) return;
    select.value = value;
    select.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function refresh() {
    close();
    const value = select.selectedOptions[0]?.textContent || label;
    trigger.textContent = value;
    trigger.setAttribute("aria-label", `${label}, ${value}`);
    trigger.disabled = select.options.length < 2;
    options = [...select.options].map((option, i) => {
      const button = document.createElement("button");
      button.type = "button";
      button.tabIndex = -1;
      button.setAttribute("role", "option");
      button.setAttribute("aria-selected", String(option.selected));
      button.textContent = option.textContent;
      button.addEventListener("click", () => selectIndex(i));
      return button;
    });
    list.replaceChildren(...options);
  }
  function open(direction = 0) {
    if (!options.length) return;
    list.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    position();
    go(Math.max(0, select.selectedIndex) + direction);
  }
  trigger.addEventListener("click", () => (list.hidden ? open() : close()));
  trigger.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp", "Escape"].includes(event.key)) return;
    event.preventDefault();
    if (event.key === "Escape") close(true);
    else open(event.key === "ArrowDown" ? 0 : -1);
  });
  list.addEventListener("keydown", (event) => {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        go(focused + 1);
        break;
      case "ArrowUp":
        event.preventDefault();
        go(focused - 1);
        break;
      case "Home":
        event.preventDefault();
        go(0);
        break;
      case "End":
        event.preventDefault();
        go(options.length - 1);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        selectIndex(focused);
        break;
      case "Escape":
        event.preventDefault();
        close(true);
        break;
      case "Tab":
        close(true);
        break;
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (!trigger.contains(event.target) && !list.contains(event.target))
      close();
  });
  document.addEventListener("focusin", (event) => {
    if (!trigger.contains(event.target) && !list.contains(event.target))
      close();
  });
  window.addEventListener("resize", position, { passive: true });
  window.addEventListener("scroll", position, { capture: true, passive: true });
  return { refresh, focus: () => trigger.focus({ preventScroll: true }) };
}
