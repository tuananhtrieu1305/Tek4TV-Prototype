"use strict";
(() => {
  const controllers = new Map();
  const ROW_HEIGHT = 40;
  const MAX_OPTIONS = 5;
  const supportsPopover =
    Object.hasOwn(HTMLElement.prototype, "popover") &&
    typeof HTMLElement.prototype.showPopover === "function";
  let active = null;
  let sequence = 0;

  function controlLabel(select) {
    if (select.getAttribute("aria-label"))
      return select.getAttribute("aria-label");
    const labelledBy = select.getAttribute("aria-labelledby");
    if (labelledBy)
      return labelledBy
        .split(/\s+/)
        .map((id) => document.getElementById(id)?.textContent || "")
        .join(" ")
        .trim();
    const label = select.labels?.[0] || select.closest("label");
    if (label) {
      const copy = label.cloneNode(true);
      copy
        .querySelectorAll("select, .search-select, .hint, .required")
        .forEach((node) => node.remove());
      if (copy.textContent.trim()) return copy.textContent.trim();
    }
    return select.title || select.name || "Lựa chọn";
  }

  function close(restoreFocus = false) {
    if (!active) return;
    const current = active;
    active = null;
    if (current.popup.hidePopover && current.popup.matches(":popover-open"))
      current.popup.hidePopover();
    current.popup.hidden = true;
    current.popup.remove();
    current.trigger.setAttribute("aria-expanded", "false");
    current.search.removeAttribute("aria-activedescendant");
    if (restoreFocus && current.trigger.isConnected) current.trigger.focus();
  }

  function position(current) {
    const rect = current.wrapper.getBoundingClientRect();
    const headerRows = current.multiple ? 0 : 1;
    const width = Math.min(Math.max(rect.width, 240), window.innerWidth - 16);
    const expectedHeight =
      ROW_HEIGHT *
        (headerRows + Math.min(current.filtered.length || 1, MAX_OPTIONS)) +
      2;
    const below = window.innerHeight - rect.bottom - 12;
    const above = rect.top - 12;
    const placeAbove = below < expectedHeight && above > below;
    const space = Math.max(ROW_HEIGHT * 2, placeAbove ? above : below);
    const rows = Math.max(
      1,
      Math.min(
        MAX_OPTIONS,
        Math.floor((space - headerRows * ROW_HEIGHT - 2) / ROW_HEIGHT),
      ),
    );
    current.list.style.setProperty("--visible-options", String(rows));
    const height =
      ROW_HEIGHT * (headerRows + Math.min(current.filtered.length || 1, rows)) +
      2;
    Object.assign(current.popup.style, {
      width: width + "px",
      left:
        Math.max(8, Math.min(rect.left, window.innerWidth - width - 8)) + "px",
      top:
        Math.max(8, placeAbove ? rect.top - height - 4 : rect.bottom + 4) +
        "px",
    });
  }

  function highlight(current, index, scroll = true) {
    current.highlighted = index;
    for (const option of current.list.children)
      option.classList.toggle(
        "is-highlighted",
        Number(option.dataset.index) === index,
      );
    const option = current.list.querySelector(`[data-index="${index}"]`);
    if (option) {
      current.search.setAttribute("aria-activedescendant", option.id);
      if (scroll) {
        const top = index * ROW_HEIGHT;
        const height =
          Number(
            current.list.style.getPropertyValue("--visible-options") ||
              MAX_OPTIONS,
          ) * ROW_HEIGHT;
        if (top < current.list.scrollTop) current.list.scrollTop = top;
        else if (top + ROW_HEIGHT > current.list.scrollTop + height)
          current.list.scrollTop = top + ROW_HEIGHT - height;
      }
    } else current.search.removeAttribute("aria-activedescendant");
  }

  function renderOptions(current, preserve = false) {
    const previous = current.filtered[current.highlighted];
    const scrollTop = current.list.scrollTop;
    const query = current.search.value.trim();
    current.filtered = [...current.select.options].filter(
      (option) =>
        !option.hidden &&
        !option.closest("optgroup")?.hidden &&
        Tek.ui.match(option.textContent.toLowerCase(), query.toLowerCase()),
    );
    current.list.replaceChildren();
    current.filtered.forEach((option, index) => {
      const item = document.createElement("div");
      item.id = current.id + "-option-" + index;
      item.className = "search-select-option";
      item.setAttribute("role", "option");
      item.setAttribute("aria-selected", String(option.selected));
      item.setAttribute(
        "aria-disabled",
        String(option.disabled || !!option.closest("optgroup")?.disabled),
      );
      item.dataset.index = String(index);
      item.textContent = option.textContent;
      if (current.multiple) {
        const check = document.createElement("span");
        check.className = "search-select-checkbox";
        check.setAttribute("aria-hidden", "true");
        check.textContent = option.selected ? "✓" : "";
        item.prepend(check);
      }
      item.title = option.textContent;
      current.list.append(item);
    });
    if (!current.filtered.length) {
      const empty = document.createElement("div");
      empty.className = "search-select-empty";
      empty.textContent = "Không tìm thấy lựa chọn phù hợp";
      current.list.append(empty);
    }
    current.list.scrollTop = preserve ? scrollTop : 0;
    const first = current.filtered.findIndex(
      (option) => !option.disabled && !option.closest("optgroup")?.disabled,
    );
    const previousIndex = preserve ? current.filtered.indexOf(previous) : -1;
    highlight(current, previousIndex >= 0 ? previousIndex : first, false);
    current.status.textContent = current.filtered.length + " lựa chọn";
    if (current === active) position(current);
  }

  function sync(current) {
    const { select, trigger, text } = current;
    const label = controlLabel(select);
    if (current.multiple) {
      current.tags.replaceChildren();
      for (const option of select.selectedOptions) {
        const chip = document.createElement("span");
        chip.className = "search-select-chip";
        const name = document.createElement("span");
        name.textContent = option.textContent;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Bỏ chọn " + option.textContent);
        remove.disabled = select.matches(":disabled") || option.disabled;
        remove.addEventListener("click", (event) => {
          event.preventDefault();
          event.stopPropagation();
          setSelected(current, option, false);
        });
        chip.append(name, remove);
        current.tags.append(chip);
      }
      trigger.placeholder = select.selectedOptions.length
        ? "Tìm thêm BTV…"
        : select.dataset.placeholder || "Tìm và chọn…";
      trigger.setAttribute("aria-label", "Tìm kiếm " + label);
      current.wrapper.classList.toggle(
        "is-disabled",
        select.matches(":disabled"),
      );
    } else {
      text.textContent =
        select.selectedOptions[0]?.textContent ||
        select.options[0]?.textContent ||
        "Chọn lựa chọn";
      trigger.setAttribute("aria-label", label + ": " + text.textContent);
      trigger.title = text.textContent;
    }
    trigger.setAttribute("aria-required", String(select.required));
    trigger.disabled = select.matches(":disabled");
    if (current === active) {
      if (trigger.disabled) close();
      else renderOptions(current, true);
    }
  }

  function open(current, query = "") {
    if (current.select.matches(":disabled") || !current.select.isConnected)
      return;
    if (active === current) return;
    close();
    active = current;
    const label = controlLabel(current.select);
    current.popup.setAttribute("aria-label", "Chọn " + label);
    current.search.setAttribute("aria-label", "Tìm kiếm " + label);
    current.list.setAttribute("aria-label", label);
    current.search.value = query;
    // Keep the popup inside the active modal's non-inert subtree. Popover puts it
    // above scrolling/clipped containers; fixed positioning is the offline fallback.
    (current.select.closest("dialog") || document.body).append(current.popup);
    current.popup.hidden = false;
    if (supportsPopover) current.popup.showPopover();
    current.trigger.setAttribute("aria-expanded", "true");
    renderOptions(current);
    current.search.focus({ preventScroll: true });
  }

  function choose(current, index) {
    const option = current.filtered[index];
    if (
      !option ||
      option.disabled ||
      option.closest("optgroup")?.disabled ||
      current.select.matches(":disabled")
    )
      return;
    if (current.multiple) {
      setSelected(current, option, !option.selected);
      return;
    }
    const changed = current.select.selectedIndex !== option.index;
    current.select.selectedIndex = option.index;
    close(true);
    sync(current);
    if (changed) {
      // Keep the native select as the form value and original event target.
      current.select.dispatchEvent(new Event("input", { bubbles: true }));
      current.select.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }

  function setSelected(current, option, selected) {
    if (
      !option ||
      option.disabled ||
      option.closest("optgroup")?.disabled ||
      current.select.matches(":disabled")
    )
      return;
    option.selected = selected;
    sync(current);
    current.select.dispatchEvent(new Event("input", { bubbles: true }));
    current.select.dispatchEvent(new Event("change", { bubbles: true }));
    current.search.focus({ preventScroll: true });
  }

  function enhance(root = document) {
    const selects = root.matches?.("select")
      ? [root]
      : [...root.querySelectorAll("select")];
    for (const select of selects) {
      if (!select.isConnected || controllers.has(select)) continue;
      const id = "search-select-" + ++sequence;
      const wrapper = document.createElement("span");
      wrapper.className =
        "search-select" +
        (select.classList.contains("compact-filter") ? " is-compact" : "");
      select.before(wrapper);
      wrapper.append(select);
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "search-select-trigger";
      trigger.setAttribute("role", "combobox");
      trigger.setAttribute("aria-haspopup", "dialog");
      trigger.setAttribute("aria-expanded", "false");
      trigger.setAttribute("aria-controls", id);
      trigger.innerHTML =
        '<span class="search-select-value"></span>' + Tek.ui.icon("down");
      wrapper.append(trigger);
      const popup = document.createElement("div");
      popup.className = "search-select-popup";
      popup.id = id;
      popup.hidden = true;
      popup.setAttribute("role", "dialog");
      if (supportsPopover) popup.setAttribute("popover", "manual");
      popup.innerHTML =
        '<div class="search-select-search-row">' +
        Tek.ui.icon("search") +
        '<input type="text" class="search-select-search" placeholder="Tìm kiếm theo tên…" autocomplete="off" role="combobox" aria-autocomplete="list" aria-expanded="true"></div><div class="search-select-options" role="listbox"></div><span class="sr-only" role="status" aria-live="polite"></span>';
      const current = {
        id,
        select,
        wrapper,
        multiple: select.multiple,
        trigger,
        popup,
        text: trigger.firstElementChild,
        search: popup.querySelector("input"),
        list: popup.querySelector('[role="listbox"]'),
        status: popup.querySelector('[role="status"]'),
        filtered: [],
        highlighted: -1,
      };
      current.list.id = id + "-list";
      current.search.setAttribute("aria-controls", current.list.id);
      if (current.multiple) {
        wrapper.classList.add("is-multiple");
        current.tags = document.createElement("span");
        current.tags.className = "search-select-tags";
        trigger.remove();
        wrapper.append(current.tags, current.search);
        popup.querySelector(".search-select-search-row").remove();
        popup.removeAttribute("role");
        current.list.setAttribute("aria-multiselectable", "true");
        current.trigger = current.search;
        current.search.classList.add("search-select-trigger");
        current.search.setAttribute("aria-haspopup", "listbox");
        current.search.setAttribute("aria-expanded", "false");
        current.search.addEventListener("focus", () =>
          open(current, current.search.value),
        );
        wrapper.addEventListener("click", (event) => {
          if (event.target.closest("button") || select.matches(":disabled"))
            return;
          open(current, current.search.value);
          current.search.focus();
        });
      }
      controllers.set(select, current);
      sync(current);
      select.classList.add("search-select-native");
      select.tabIndex = -1;
      select.setAttribute("aria-hidden", "true");
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        active === current ? close(true) : open(current);
      });
      trigger.addEventListener("keydown", (event) => {
        if (["ArrowDown", "ArrowUp"].includes(event.key)) {
          event.preventDefault();
          open(current);
          if (event.key === "ArrowUp")
            highlight(
              current,
              current.filtered.findLastIndex(
                (option) =>
                  !option.disabled && !option.closest("optgroup")?.disabled,
              ),
            );
        } else if (
          event.key.length === 1 &&
          event.key !== " " &&
          !event.ctrlKey &&
          !event.metaKey &&
          !event.altKey
        ) {
          event.preventDefault();
          open(current, event.key);
        }
      });
      current.search.addEventListener("input", (event) => {
        // Search text is UI state; only native selection changes reach the form.
        event.stopPropagation();
        if (current.multiple && active !== current)
          open(current, current.search.value);
        else renderOptions(current);
      });
      current.search.addEventListener("keydown", (event) => {
        if (event.isComposing) return;
        if (
          ["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(event.key)
        ) {
          event.preventDefault();
          event.stopPropagation();
          if (active !== current) open(current, current.search.value);
          const direction = ["ArrowDown", "PageDown"].includes(event.key)
            ? 1
            : -1;
          const enabled = current.filtered
            .map((option, index) =>
              !option.disabled && !option.closest("optgroup")?.disabled
                ? index
                : -1,
            )
            .filter((index) => index >= 0);
          const offset = event.key.startsWith("Page") ? MAX_OPTIONS : 1;
          const next = Math.max(
            0,
            Math.min(
              enabled.length - 1,
              enabled.indexOf(current.highlighted) + direction * offset,
            ),
          );
          highlight(current, enabled[next] ?? -1);
        } else if (event.key === "Enter") {
          event.preventDefault();
          event.stopPropagation();
          if (active !== current) open(current, current.search.value);
          else choose(current, current.highlighted);
        } else if (
          current.multiple &&
          event.key === "Backspace" &&
          !current.search.value
        ) {
          event.preventDefault();
          setSelected(current, [...select.selectedOptions].at(-1), false);
        } else if (event.key === "Tab") close(true);
      });
      current.list.addEventListener("pointerdown", (event) =>
        event.preventDefault(),
      );
      current.list.addEventListener("click", (event) => {
        const item = event.target.closest('[role="option"]');
        if (item) choose(current, Number(item.dataset.index));
      });
      select.addEventListener("invalid", (event) => {
        event.preventDefault();
        current.trigger.setAttribute("aria-invalid", "true");
        current.trigger.focus();
        open(current);
      });
      select.addEventListener("change", () => {
        current.trigger.removeAttribute("aria-invalid");
        sync(current);
      });
    }
  }

  // Both screens and dependent option lists are rebuilt with innerHTML in this
  // prototype. One observer covers every existing and future select uniformly.
  const observer = new MutationObserver((records) => {
    if (typeof document === "undefined" || !document.body) return;
    for (const [select, current] of controllers) {
      if (!select.isConnected) {
        if (active === current) close();
        controllers.delete(select);
      } else if (
        records.some(
          (record) =>
            record.target === select ||
            select.contains(record.target) ||
            record.target === select.closest("fieldset"),
        )
      )
        sync(current);
    }
    for (const record of records)
      for (const node of record.addedNodes)
        if (
          node.nodeType === 1 &&
          node.isConnected &&
          !node.closest(".search-select-popup")
        )
          enhance(node);
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      "disabled",
      "selected",
      "hidden",
      "label",
      "value",
      "required",
    ],
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (
        active &&
        !active.popup.contains(event.target) &&
        !active.wrapper.contains(event.target)
      )
        close();
    },
    true,
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (active && event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
        close(true);
      }
    },
    true,
  );
  document.addEventListener(
    "scroll",
    (event) => {
      if (
        active &&
        event.target !== active.list &&
        !active.list.contains(event.target)
      ) {
        // Focusing the inline input can scroll its form. Track that movement
        // without dismissing the choices the user has just opened.
        if (active.multiple) position(active);
        else close();
      }
    },
    true,
  );
  document.addEventListener(
    "close",
    (event) => {
      if (active && event.target.contains(active.select)) close();
    },
    true,
  );
  document.addEventListener("reset", () =>
    setTimeout(() => controllers.forEach(sync), 0),
  );
  window.addEventListener("resize", () => {
    if (active) position(active);
  });
  Tek.searchSelect = { enhance, close };
  enhance();
})();
