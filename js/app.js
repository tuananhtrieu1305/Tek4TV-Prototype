"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    P = T.permissions;
  const menu = {
    plans: ["Kế hoạch xuất bản", "plan"],
    content: ["Phiên bản nội dung", "layers"],
    calendar: ["Lịch xuất bản", "calendar"],
    monitor: ["Trạng thái xuất bản", "send"],
    logs: ["Nhật ký xuất bản", "history"],
    templates: ["Kho Template", "template"],
    channels: ["Cài đặt kênh", "settings"],
  };
  let page = location.hash.slice(1),
    signature = "",
    searchTimer;
  if (!P.menus(S.user()).includes(page)) page = P.menus(S.user())[0];
  const app = {
    filters: {},
    render() {
      const s = S.get(),
        u = S.user(),
        allowed = P.menus(u);
      if (!allowed.includes(page)) page = allowed[0];
      const root = document.getElementById("app");
      let content;
      try {
        content = T.views[page].render();
      } catch (error) {
        content =
          U.pageHeading("Không thể mở nội dung", "") +
          U.notice(error.message, "danger");
        console.error(error);
      }
      root.innerHTML = `<div class="app-shell"><aside class="sidebar"><a class="brand" href="#${allowed[0]}" aria-label="Tek4TV · Trang xuất bản"><span class="brand-symbol"><svg viewBox="0 0 36 40" width="34" height="38" aria-hidden="true"><path d="M4 4h28v7H21v25h-7V11H4z" fill="currentColor"/><path d="M25 17h7v7h-7z" fill="#7ba5f1"/></svg></span><span><span class="brand-word">tek<span>4</span>tv</span><span class="brand-caption">NEWSROOM CMS</span></span></a><div class="workspace-label">XUẤT BẢN ĐA NỀN TẢNG</div><nav aria-label="Phân hệ xuất bản">${allowed
        .filter((id) => !["templates", "channels"].includes(id))
        .map((id) => nav(id))
        .join("")}</nav>${
        allowed.some((id) => ["templates", "channels"].includes(id))
          ? `<div class="sidebar-rule"></div><div class="workspace-label">QUẢN LÝ & CẤU HÌNH</div><nav aria-label="Quản lý và cấu hình">${allowed
              .filter((id) => ["templates", "channels"].includes(id))
              .map((id) => nav(id))
              .join("")}</nav>`
          : ""
      }<div class="sidebar-footer"><div class="row"><span class="room-icon">${U.icon("building")}</span><div><strong>Tòa soạn Tek4TV</strong><p>Hệ thống quản trị nội dung</p></div></div></div></aside><div class="main-shell"><header class="topbar"><div class="breadcrumb">${U.icon("home")}<span>Không gian làm việc</span>${U.icon("chevron")}<strong>Xuất bản đa nền tảng</strong></div><div class="topbar-right"><span class="clock-label" id="header-clock">${U.date(S.now())}</span><button type="button" class="icon-btn notification-btn" aria-label="Thông báo của bạn" title="Thông báo" data-action="notifications">${U.icon("bell")}${s.notifications.filter((n) => n.userId === u.id && !n.read).length ? `<span class="notification-count">${Math.min(s.notifications.filter((n) => n.userId === u.id && !n.read).length, 99)}</span>` : ""}</button><div class="demo-user"><span class="avatar user">${u.initials}</span><div><label class="sr-only" for="demo-user">Chuyển người dùng demo</label><select id="demo-user" title="Chuyển người dùng demo">${s.users.map((x) => `<option value="${x.id}" ${x.id === u.id ? "selected" : ""}>${U.esc(x.name)}</option>`).join("")}</select><div class="user-role">${U.esc(T.C.roles[u.role])}</div></div></div></div></header><main class="main-content" id="main-content">${T.storageError ? U.notice(T.storageError, "danger") : ""}${content}</main></div></div>`;
      T.searchSelect.enhance(root);
      document.title = menu[page][0] + " · Tek4TV";
      function nav(id) {
        return `<button type="button" class="nav-link ${page === id ? "active" : ""}" data-action="navigate" data-page="${id}" ${page === id ? 'aria-current="page"' : ""} title="${menu[id][0]}">${U.icon(menu[id][1])}<span>${menu[id][0]}</span>${id === "content" && u.role === "reviewer" ? `<span class="nav-count">${s.tasks.filter((t) => t.contentStatus === "review" && s.plans.find((p) => p.id === t.planId)?.reviewerId === u.id && P.viewTask(u, t, s)).length}</span>` : ""}</button>`;
      }
    },
    navigate(id) {
      T.assert(
        P.menus(S.user()).includes(id),
        "Bạn không có quyền truy cập phân hệ này.",
      );
      page = id;
      if (location.hash !== "#" + id) history.replaceState(null, "", "#" + id);
      this.render();
    },
    setFilter(key, value) {
      this.filters[page] = {
        ...(this.filters[page] || {}),
        [key]: value,
        page: 1,
      };
      if (key === "channel") {
        delete this.filters[page].type;
        delete this.filters[page].account;
      }
      if (key === "source") {
        delete this.filters[page].plan;
        delete this.filters[page].task;
      }
      if (key === "plan") delete this.filters[page].task;
      this.render();
    },
    firstPage(id) {
      if ((this.filters[id]?.page || 1) === 1) return;
      this.filters[id] = { ...this.filters[id], page: 1 };
      if (page === id) this.render();
    },
    page: () => page,
  };
  T.app = app;
  const meaningful = () => {
    const s = S.get();
    return JSON.stringify([
      S.user().id,
      s.plans,
      s.tasks,
      s.versions,
      s.templates,
      s.channels,
      s.executions,
      s.recalls,
      s.rounds,
      s.logs,
      s.notifications,
      s.assets,
    ]);
  };
  S.subscribe(() => {
    const next = meaningful();
    if (next === signature) return;
    signature = next;
    app.render();
    const dialogs = [...document.querySelectorAll("dialog[open]")],
      live = dialogs.find((d) => d.dataset.liveTask || d.dataset.livePlan);
    if (live && dialogs.at(-1) === live) {
      const top = live.scrollTop,
        id = live.dataset.liveTask || live.dataset.livePlan,
        taskDetail = !!live.dataset.liveTask;
      live.close();
      const entity = taskDetail
        ? S.get().tasks.find(
            (t) => t.id === id && P.viewTask(S.user(), t, S.get()),
          )
        : S.get().plans.find(
            (p) => p.id === id && P.viewPlan(S.user(), p, S.get()),
          );
      if (entity) {
        const fresh = taskDetail ? T.monitor.detail(id) : T.plans.detail(id);
        fresh.scrollTop = top;
      }
    }
  });
  document.getElementById("app").addEventListener("click", (event) => {
    const b = event.target.closest("[data-action]");
    if (!b || b.disabled) return;
    const action = b.dataset.action;
    try {
      if (action === "navigate") {
        app.navigate(b.dataset.page);
        return;
      }
      if (action === "page") {
        app.filters[page] = {
          ...(app.filters[page] || {}),
          page: +b.dataset.page,
        };
        app.render();
        return;
      }
      if (action === "advanced-filters") {
        app.filters[page] = {
          ...(app.filters[page] || {}),
          advanced: !app.filters[page]?.advanced,
        };
        app.render();
        return;
      }
      if (action === "clear-filters") {
        const tab = app.filters[page]?.tab;
        app.filters[page] = tab ? { tab } : {};
        app.render();
        return;
      }
      if (action === "notifications") {
        const s = S.get(),
          list = U.newestFirst(
            s.notifications.filter((n) => n.userId === S.user().id),
            (n) => n.time,
          ).slice(0, 30);
        U.dialog(
          "Thông báo của bạn",
          list.length
            ? list
                .map(
                  (n) =>
                    `<article class="notification-item"><h3>${U.esc(n.message)}</h3><p>${U.date(n.time)}</p></article>`,
                )
                .join("")
            : U.empty(
                "Chưa có thông báo",
                "Thông báo phân công và kết quả xử lý sẽ xuất hiện tại đây.",
              ),
          U.btn("Đóng", "cancel-dialog"),
        );
        if (list.some((n) => !n.read))
          S.transact((s) =>
            s.notifications
              .filter((n) => n.userId === S.user().id)
              .forEach((n) => (n.read = true)),
          );
        return;
      }
      T.views[page].handle?.(action, b);
    } catch (error) {
      U.toast(error.message, true);
    }
  });
  document.getElementById("app").addEventListener("change", (event) => {
    if (event.target.id === "demo-user") {
      document.querySelectorAll("dialog").forEach((d) => d.close());
      S.setUser(event.target.value);
      page = P.menus(S.user())[0];
      app.filters = {};
      app.navigate(page);
      return;
    }
    if (event.target.dataset.filter)
      app.setFilter(event.target.dataset.filter, event.target.value);
  });
  document.getElementById("app").addEventListener("input", (event) => {
    if (event.target.dataset.filter !== "q") return;
    clearTimeout(searchTimer);
    const value = event.target.value;
    searchTimer = setTimeout(() => {
      app.setFilter("q", value);
      const input = document.querySelector('[data-filter="q"]');
      input?.focus();
      input?.setSelectionRange(value.length, value.length);
    }, 200);
  });
  window.addEventListener("hashchange", () => {
    const requested = location.hash.slice(1);
    if (P.menus(S.user()).includes(requested)) {
      page = requested;
      app.render();
    }
  });
  signature = meaningful();
  app.render();
  T.scheduler.start();
  setInterval(() => {
    const clock = document.getElementById("header-clock");
    if (clock) clock.textContent = U.date(S.now());
  }, 10000);
})();
