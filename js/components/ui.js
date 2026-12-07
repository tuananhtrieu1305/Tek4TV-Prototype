"use strict";
(() => {
  const T = Tek;
  const paths = {
    plan: "M8 3h8v4H8zM6 5H4v16h16V5h-2M8 12h8M8 16h5",
    layers: "m12 3 9 5-9 5-9-5 9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
    calendar:
      "M5 5h14a2 2 0 0 1 2 2v13H3V7a2 2 0 0 1 2-2zM7 3v4M17 3v4M3 10h18M7 14h2M13 14h2M7 17h2",
    send: "m3 11 18-8-8 18-2-8-8-2zM11 13 21 3",
    history: "M3 11a9 9 0 1 1 2 7M3 4v7h7M12 7v5l3 2",
    template: "M3 3h7v8H3zM14 3h7v5h-7zM3 15h7v6H3zM14 12h7v9h-7z",
    settings: "M4 7h16M4 17h16M8 4v6M16 14v6",
    search: "m21 21-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
    plus: "M12 5v14M5 12h14",
    chevron: "m9 5 7 7-7 7",
    down: "m6 9 6 6 6-6",
    left: "m15 5-7 7 7 7",
    eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    edit: "m16 3 5 5-12 12-6 1 1-6L16 3zM13 6l5 5",
    more: "M5 12h.01M12 12h.01M19 12h.01",
    close: "m6 6 12 12M6 18 18 6",
    trash: "M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7",
    filter: "M3 5h18M6 12h12M9 19h6",
    check: "m5 12 4 4L19 6",
    alert: "m12 3 10 18H2L12 3zM12 9v5M12 17h.01",
    info: "M12 8h.01M12 11v6M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
    bell: "M5 16V9a7 7 0 0 1 14 0v7l2 2H3l2-2M10 21h4",
    building: "M4 21V3h12v18M16 9h4v12M8 7h4M8 11h4M8 15h4M8 21v-3h4v3",
    lock: "M6 10h12v11H6zM8 10V6a4 4 0 0 1 8 0v4",
    copy: "M8 8h13v13H8zM16 8V3H3v13h5",
    download: "M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
    upload: "M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5",
    play: "m8 4 12 8-12 8V4z",
    pause: "M7 4h3v16H7zM14 4h3v16h-3z",
    refresh: "M20 7a9 9 0 1 0 1 8M20 3v5h-5",
    undo: "M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6",
    redo: "m15 5 6 6-6 6M21 11H10a6 6 0 0 0-6 6",
    image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M17 7h.01",
    text: "M4 4h16M12 4v16M8 20h8",
    video: "M3 5h13v14H3zM16 10l5-3v10l-5-3",
    audio:
      "M9 18V5l12-2v12M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0M21 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0",
    save: "M3 3h15l3 3v15H3zM7 3v6h10V3M7 21v-8h10v8",
    external: "M14 3h7v7M21 3 10 14M10 3H3v18h18v-7",
    stop: "M5 5h14v14H5z",
    home: "m3 10 9-7 9 7M5 9v12h14V9M9 21v-8h6v8",
  };
  const esc = (v) =>
    String(v ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const icon = (name) =>
    `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[name] || paths.plan}"/></svg>`;
  const btn = (label, action, style = "", ico = "", attrs = "") =>
    `<button type="button" class="btn ${style}" data-action="${action}" ${attrs}>${ico ? icon(ico) : ""}${esc(label)}</button>`;
  const iconBtn = (label, action, ico, attrs = "", extra = "") =>
    `<button type="button" class="icon-btn ${extra}" title="${esc(label)}" aria-label="${esc(label)}" data-action="${action}" ${attrs}>${icon(ico)}</button>`;
  const colors = {
    draft: "gray",
    assigned: "blue",
    progress: "cyan",
    completed: "green",
    exception: "amber",
    cancelling: "amber",
    incomplete: "red",
    cancelled: "gray",
    waiting: "gray",
    editing: "blue",
    review: "amber",
    approved: "green",
    changes: "red",
    idle: "gray",
    scheduled: "blue",
    processing: "cyan",
    pending: "amber",
    published: "green",
    paused: "purple",
    failed: "red",
    missed: "amber",
    closed: "red",
    blocked: "red",
    locked: "purple",
    recalled: "gray",
    active: "green",
    inactive: "gray",
  };
  const badge = (kind, code) =>
    `<span class="badge ${colors[code] || ""}">${esc(T.C[kind]?.[code] || code || "—")}</span>`;
  const channel = (id, label = false) => {
    const c = T.store.get().channels.find((c) => c.id === id);
    return c
      ? `<span class="row gap-sm"><span class="channel-mark" style="--channel:${c.color}" title="${esc(c.name)}">${esc(c.mark)}</span>${label ? `<span>${esc(c.name)}</span>` : ""}</span>`
      : "";
  };
  const type = (id) =>
    T.store
      .get()
      .channels.flatMap((c) => c.types)
      .find((t) => t.id === id);
  const person = (id) => T.store.get().users.find((u) => u.id === id);
  const date = (v, withTime = true) =>
    v
      ? new Intl.DateTimeFormat("vi-VN", {
          timeZone: T.C.timezone,
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
          ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
        }).format(new Date(v))
      : "Chưa đặt lịch";
  const time = (v) =>
    v
      ? new Intl.DateTimeFormat("vi-VN", {
          timeZone: T.C.timezone,
          hour: "2-digit",
          minute: "2-digit",
        }).format(new Date(v))
      : "";
  const inputDate = (v) => {
    if (!v) return "";
    return new Date(new Date(v).getTime() + 7 * 3600000)
      .toISOString()
      .slice(0, 16);
  };
  const utc = (v) => (v ? new Date(v + ":00+07:00").toISOString() : "");
  const avatar = (id, alt = false) => {
    const p = person(id);
    return p
      ? `<span class="avatar ${alt ? "alt" : ""}" title="${esc(p.name)}">${p.initials}</span>`
      : "";
  };
  const options = (items, value, placeholder = "Tất cả") =>
    `<option value="">${esc(placeholder)}</option>` +
    items
      .map((i) => {
        const [v, l] = Array.isArray(i) ? i : [i.id, i.name];
        return `<option value="${esc(v)}" ${String(v) === String(value) ? "selected" : ""}>${esc(l)}</option>`;
      })
      .join("");
  const filterSelect = (label, key, items, value) =>
    `<select class="compact-filter" aria-label="${esc(label)}" data-filter="${key}">${options(items, value, label)}</select>`;
  const field = (label, name, content, hint = "") =>
    `<label class="field">${label}${content}${hint ? `<span class="hint">${esc(hint)}</span>` : ""}</label>`;
  const empty = (
    title = "Không tìm thấy dữ liệu phù hợp",
    description = "Thử thay đổi từ khóa hoặc điều kiện lọc.",
    action = "",
  ) =>
    `<div class="empty">${icon("search")}<h3>${esc(title)}</h3><p>${esc(description)}</p>${action}</div>`;
  const notice = (text, style = "") =>
    `<div class="notice ${style}">${icon(style === "warning" ? "alert" : "info")}<span>${esc(text)}</span></div>`;
  const pageHeading = (title, description, action = "") =>
    `<div class="page-heading"><div><h1 id="page-title" tabindex="-1">${esc(title)}</h1><p>${esc(description)}</p></div><div class="row">${action}</div></div>`;
  const toast = (message, error = false) => {
    const el = document.createElement("div");
    el.className = "toast" + (error ? " error" : "");
    el.innerHTML =
      icon(error ? "alert" : "check") + `<span>${esc(message)}</span>`;
    document.getElementById("toasts").append(el);
    setTimeout(() => el.remove(), 5500);
  };
  const dialog = (title, body, footer = "", className = "", subtitle = "") => {
    body = body.replace(
      /(<label class="field[^\"]*">)([^<]+) <span class="required">\*<\/span>/g,
      '$1<span>$2 <span class="required">*</span></span>',
    );
    const d = document.createElement("dialog");
    d.className = className;
    d.innerHTML = `<header class="dialog-header"><div><h1 id="dialog-${Tek.id("title")}">${esc(title)}</h1>${subtitle ? `<p>${esc(subtitle)}</p>` : ""}</div>${iconBtn("Đóng", "close-dialog", "close")}</header><div class="dialog-body"><div class="error-box" role="alert"></div>${body}</div>${footer ? `<footer class="dialog-footer">${footer}</footer>` : ""}`;
    d.setAttribute("aria-labelledby", d.querySelector("h1").id);
    document.body.append(d);
    T.searchSelect?.enhance(d);
    d.showModal();
    d.addEventListener("close", () => {
      d.returnValue = "";
      d.remove();
    });
    d.querySelector('[data-action="close-dialog"]').onclick = () => d.close();
    d.querySelectorAll('[data-action="cancel-dialog"]').forEach(
      (b) => (b.onclick = () => d.close()),
    );
    return d;
  };
  const error = (d, e) => {
    const box = d.querySelector(".error-box");
    box.textContent = e.message || e;
    box.scrollIntoView({ block: "nearest" });
  };
  const confirm = (
    title,
    description,
    run,
    { label = "Xác nhận", danger = true, needsReason = true, extra = "" } = {},
  ) => {
    const d = dialog(
      title,
      `${danger ? `<div class="confirm-icon">${icon("alert")}</div>` : ""}<p>${esc(description)}</p>${extra}${needsReason ? field('Lý do <span class="required">*</span>', "reason", '<textarea name="reason" rows="3" required placeholder="Nhập lý do thực hiện thao tác…"></textarea>') : ""}`,
      btn("Quay lại", "cancel-dialog", "", "", "autofocus") +
        btn(label, "confirm-run", danger ? "danger" : "primary"),
      "confirm",
    );
    d.querySelector('[data-action="confirm-run"]').onclick = async (event) => {
      const b = event.currentTarget;
      try {
        b.disabled = true;
        await run(d.querySelector('[name="reason"]')?.value || "", d);
        d.close();
        toast("Thao tác đã được ghi nhận.");
      } catch (e) {
        error(d, e);
      } finally {
        b.disabled = false;
      }
    };
    return d;
  };
  const newestFirst = (
    items,
    getTime = (item) =>
      item.createdAt ||
      item.updatedAt ||
      T.store.get().plans.find((p) => p.id === item.planId)?.createdAt,
  ) =>
    items
      .map((item, index) => ({
        item,
        index,
        time: Date.parse(getTime(item)) || 0,
      }))
      .toSorted((a, b) => b.time - a.time || b.index - a.index)
      .map(({ item }) => item);
  const paginate = (items, page = 1, size = 6) => {
    const pages = Math.max(1, Math.ceil(items.length / size)),
      current = Math.min(page, pages);
    return {
      items: items.slice((current - 1) * size, current * size),
      footer: `<div class="table-footer"><span>Hiển thị ${items.length ? (current - 1) * size + 1 : 0}–${Math.min(current * size, items.length)} trong ${items.length} kết quả</span><div class="pagination">${iconBtn("Trang trước", "page", "left", `data-page="${current - 1}" ${current === 1 ? "disabled" : ""}`)}${Array.from({ length: pages }, (_, i) => `<button type="button" data-action="page" data-page="${i + 1}" class="${current === i + 1 ? "active" : ""}" ${current === i + 1 ? 'aria-current="page"' : ""}>${i + 1}</button>`).join("")}${iconBtn("Trang sau", "page", "chevron", `data-page="${current + 1}" ${current === pages ? "disabled" : ""}`)}</div></div>`,
    };
  };
  const search = (value, placeholder = "Tìm kiếm…") =>
    `<div class="search-box">${icon("search")}<input type="search" data-filter="q" aria-label="${esc(placeholder)}" placeholder="${esc(placeholder)}" value="${esc(value || "")}"></div>`;
  const table = (caption, head, rows) =>
    `<div class="table-scroll"><table class="data-table"><caption>${esc(caption)}</caption><thead><tr>${head.map((h) => `<th scope="col">${h || '<span class="sr-only">Thao tác</span>'}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const match = (value, q) =>
    String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .toLowerCase()
      .includes(
        String(q || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .replace(/đ/g, "d")
          .toLowerCase(),
      );
  const download = (filename, body, type = "text/plain;charset=utf-8") => {
    const url = URL.createObjectURL(new Blob([body], { type })),
      a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  const safeURL = (url) =>
    /^(assets\/[a-z0-9._/-]+|data:(image\/(png|jpeg|webp)|audio\/(wav|mpeg|ogg)|video\/(mp4|webm)|application\/pdf);base64,[A-Za-z0-9+/=]+)$/i.test(
      url || "",
    )
      ? url
      : "";
  T.ui = {
    esc,
    icon,
    btn,
    iconBtn,
    badge,
    channel,
    type,
    person,
    date,
    time,
    inputDate,
    utc,
    avatar,
    options,
    filterSelect,
    field,
    empty,
    notice,
    pageHeading,
    toast,
    dialog,
    error,
    confirm,
    newestFirst,
    paginate,
    search,
    table,
    match,
    download,
    safeURL,
  };
})();
