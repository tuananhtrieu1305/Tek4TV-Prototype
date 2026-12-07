"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    P = T.permissions,
    E = U.esc;
  let selectedId = null;
  const CELL_EVENT_LIMIT = 2;
  const dayKey = (v) =>
    new Date(new Date(v).getTime() + 7 * 3600000).toISOString().slice(0, 10);
  const addDays = (key, n) => {
    const d = new Date(key + "T12:00:00+07:00");
    d.setUTCDate(d.getUTCDate() + n);
    return dayKey(d);
  };
  const monthName = (key) =>
    new Intl.DateTimeFormat("vi-VN", {
      timeZone: T.C.timezone,
      month: "long",
      year: "numeric",
    }).format(new Date(key + "T12:00:00+07:00"));
  function monthCells(key) {
    const d = new Date(key + "T12:00:00+07:00");
    d.setUTCDate(1);
    const first = dayKey(d),
      weekday = (d.getUTCDay() + 6) % 7,
      start = addDays(first, -weekday);
    return Array.from({ length: 42 }, (_, i) => addDays(start, i));
  }
  function filters() {
    return T.app.filters.calendar || {};
  }
  function event(t) {
    const s = S.get(),
      p = s.plans.find((p) => p.id === t.planId);
    return `<button type="button" class="calendar-event ${t.publishStatus}" data-action="calendar-task" data-id="${t.id}" title="${E(p.name)} · ${E(U.type(t.typeId)?.name)} · ${E(T.C.publish[t.publishStatus])}"><span>${U.time(t.schedule)} · ${E(s.channels.find((c) => c.id === t.channelId)?.name)}</span><strong class="line-clamp">${E(p.name)}</strong><span>${E(U.type(t.typeId)?.name)} · ${E(T.C.publish[t.publishStatus])}</span></button>`;
  }
  function cellEvents(items, date) {
    const tasks = items
      .filter((t) => dayKey(t.schedule) === date)
      .sort((a, b) => a.schedule.localeCompare(b.schedule));
    const remaining = tasks.length - CELL_EVENT_LIMIT;
    return `<div class="calendar-cell-events">${tasks.slice(0, CELL_EVENT_LIMIT).map(event).join("")}</div>${remaining > 0 ? `<button type="button" class="calendar-more" data-action="calendar-more" data-date="${date}" aria-label="Xem chi tiết ngày ${U.date(date + "T12:00:00+07:00", false)}, còn ${remaining} đầu việc"><span class="calendar-more-label">Xem chi tiết (+${remaining})</span><span class="calendar-more-count" aria-hidden="true">+${remaining}</span></button>` : ""}`;
  }
  function render() {
    const s = S.get(),
      u = S.user(),
      f = filters(),
      key = f.date || dayKey(S.now()),
      mode = f.mode || "month",
      today = dayKey(S.now()),
      all = s.tasks.filter((t) => P.viewTask(u, t, s));
    const items = all.filter(
      (t) =>
        (!f.plan || t.planId === f.plan) &&
        (!f.channel || t.channelId === f.channel) &&
        (!f.type || t.typeId === f.type) &&
        (!f.editor || t.primaryId === f.editor) &&
        (!f.status || t.publishStatus === f.status) &&
        t.schedule,
    );
    const cells = monthCells(key),
      weekday = (new Date(key + "T12:00:00+07:00").getUTCDay() + 6) % 7,
      week = Array.from({ length: 7 }, (_, i) => addDays(key, i - weekday));
    const mini = `<div class="row"><strong class="small">${E(monthName(key))}</strong></div><table class="mini-calendar"><caption class="sr-only">Chọn ngày xem lịch</caption><thead><tr>${["T2", "T3", "T4", "T5", "T6", "T7", "CN"].map((d) => `<th scope="col">${d}</th>`).join("")}</tr></thead><tbody>${Array.from(
      { length: 6 },
      (_, r) =>
        `<tr>${cells
          .slice(r * 7, r * 7 + 7)
          .map(
            (date) =>
              `<td><button type="button" data-action="calendar-date" data-date="${date}" class="${date === today ? "today" : date === key ? "selected" : ""}" aria-label="Ngày ${U.date(date + "T12:00:00+07:00", false)}">${+date.slice(-2)}</button></td>`,
          )
          .join("")}</tr>`,
    ).join("")}</tbody></table>`;
    const fld = (label, name, options) =>
      `<label class="field">${label}<select data-filter="${name}">${U.options(options, f[name])}</select></label>`;
    const calendar =
      mode === "day"
        ? `<div class="calendar-day-view">${
            items
              .filter((t) => dayKey(t.schedule) === key)
              .sort((a, b) => a.schedule.localeCompare(b.schedule))
              .map(event)
              .join("") ||
            U.empty(
              "Không có đầu việc trong ngày này",
              "Chọn ngày khác hoặc thay đổi bộ lọc.",
            )
          }</div>`
        : `<div class="${mode === "month" ? "calendar-grid" : "calendar-week"}">${mode === "month" ? ["Thứ hai", "Thứ ba", "Thứ tư", "Thứ năm", "Thứ sáu", "Thứ bảy", "Chủ nhật"].map((d) => `<div class="calendar-day-header">${d}</div>`).join("") : ""}${(mode ===
          "month"
            ? cells
            : week
          )
            .map(
              (date) =>
                `<div class="calendar-cell ${date.slice(0, 7) !== key.slice(0, 7) ? "outside" : ""}">${mode === "week" ? `<div class="calendar-weekday small muted">${new Intl.DateTimeFormat("vi-VN", { timeZone: T.C.timezone, weekday: "short" }).format(new Date(date + "T12:00:00+07:00"))}</div>` : ""}<button type="button" class="calendar-day-number ${date === today ? "today" : ""}" data-action="calendar-date" data-date="${date}" aria-label="Xem ngày ${U.date(date + "T12:00:00+07:00", false)}">${+date.slice(-2)}</button>${cellEvents(items, date)}</div>`,
            )
            .join("")}</div>`;
    const selected = items.find((t) => t.id === selectedId);
    return (
      U.pageHeading(
        "Lịch xuất bản",
        "Theo dõi lịch phát hành và điều chỉnh từng đầu việc.",
      ) +
      `<div class="${selected ? "calendar-with-detail" : ""}"><div class="calendar-shell"><aside class="calendar-side">${mini}<div class="calendar-filter">${fld(
        "Kế hoạch",
        "plan",
        s.plans.filter((p) => P.viewPlan(u, p, s) && p.status !== "draft"),
      )}${fld("Kênh xuất bản", "channel", s.channels)}${fld(
        "Loại hình",
        "type",
        s.channels
          .filter((c) => !f.channel || c.id === f.channel)
          .flatMap((c) => c.types.map((t) => [t.id, c.name + " · " + t.name])),
      )}${fld(
        "Người phụ trách",
        "editor",
        s.users.filter((u) => u.role === "editor"),
      )}${fld("Trạng thái xuất bản", "status", Object.entries(T.C.publish))}${U.btn("Xóa bộ lọc", "clear-filters", "sm ghost")}</div></aside><section class="calendar-body"><div class="calendar-toolbar">${U.iconBtn("Khoảng thời gian trước", "calendar-prev", "left")}${U.iconBtn("Khoảng thời gian sau", "calendar-next", "chevron")}<h2>${mode === "day" ? U.date(key + "T12:00:00+07:00", false) : E(monthName(key))}</h2>${U.btn("Hôm nay", "calendar-today", "sm")}<span class="spacer"></span><div class="segmented" aria-label="Chế độ xem lịch">${[
        ["day", "Ngày"],
        ["week", "Tuần"],
        ["month", "Tháng"],
      ]
        .map(
          ([v, l]) =>
            `<button type="button" data-action="calendar-mode" data-value="${v}" class="${mode === v ? "active" : ""}" aria-pressed="${mode === v}">${l}</button>`,
        )
        .join(
          "",
        )}</div></div>${calendar}</section></div>${selected ? `<aside class="calendar-detail"><div class="row"><h2>Chi tiết đầu việc</h2><span class="spacer"></span>${U.iconBtn("Đóng chi tiết", "calendar-close", "close")}</div>${detailPanel(selected)}</aside>` : ""}</div><div class="page-note"><span>Lịch tự động kế thừa thời gian từ kế hoạch.</span><span>Giờ Việt Nam · UTC+07:00</span></div>`
    );
  }
  function scheduleActions(t) {
    const p = S.get().plans.find((p) => p.id === t.planId);
    return P.ownPlan(S.user(), p) &&
      P.active(p, t) &&
      T.C.schedulable.includes(t.publishStatus)
      ? U.btn(
          "Đổi lịch",
          "reschedule-task",
          "sm",
          "",
          'data-id="' + t.id + '"',
        ) +
          U.btn(
            t.publishStatus === "paused" ? "Tiếp tục" : "Tạm hoãn",
            t.publishStatus === "paused" ? "resume-task" : "pause-task",
            "sm",
            "",
            'data-id="' + t.id + '"',
          )
      : "";
  }
  function detailPanel(t) {
    const s = S.get(),
      p = s.plans.find((p) => p.id === t.planId);
    return `<div class="row section-space">${U.channel(t.channelId)}<strong class="small">${E(U.type(t.typeId)?.name)}</strong></div><h3 style="margin:15px 0">${E(p.name)}</h3><div class="task-status">${U.badge("content", t.contentStatus)}${U.badge("publish", t.publishStatus)}</div><dl class="detail-grid section-space"><div><dt>Tài khoản đích</dt><dd>${E(s.accounts.find((a) => a.id === t.accountId)?.name)}</dd></div><div><dt>Thời gian dự kiến</dt><dd>${U.date(t.schedule)}</dd></div><div><dt>BTV chính</dt><dd>${E(U.person(t.primaryId)?.name)}</dd></div><div><dt>BTV phối hợp</dt><dd>${t.collaboratorIds.map((id) => E(U.person(id)?.name)).join(", ") || "Không có"}</dd></div><div><dt>Phiên bản hiện hành</dt><dd>${E(t.currentVersionId || "Chưa gắn phiên bản")}</dd></div></dl>${t.blockReason ? U.notice(t.blockReason, "warning") : ""}<div class="form-actions">${scheduleActions(t)}${U.btn("Xem đầy đủ", "view-task", "sm", "eye", `data-id="${t.id}"`)}</div>`;
  }
  function scheduleDialog(id, action) {
    const t = S.get().tasks.find((t) => t.id === id),
      label = {
        reschedule: "Đổi thời gian xuất bản",
        pause: "Tạm hoãn xuất bản",
        resume: "Tiếp tục lịch xuất bản",
      }[action];
    U.confirm(
      label,
      action === "pause"
        ? "Giữ giờ dự kiến và chặn thực thi cho đến khi tiếp tục."
        : "Bản duyệt hợp lệ được giữ nguyên. Thời gian mới phải ở tương lai.",
      (why, d) =>
        T.services.schedule(
          id,
          action,
          d.querySelector('[name="new-date"]')?.value
            ? U.utc(d.querySelector('[name="new-date"]').value)
            : null,
          why,
        ),
      {
        danger: false,
        label: action === "pause" ? "Tạm hoãn" : "Lưu lịch",
        extra:
          action === "pause"
            ? ""
            : `<label class="field">Thời gian dự kiến · UTC+7<input type="datetime-local" name="new-date" value="${U.inputDate(t.schedule)}" required></label>`,
      },
    );
  }
  function handle(action, b) {
    const f = filters();
    if (action === "calendar-mode") T.app.setFilter("mode", b.dataset.value);
    if (action === "calendar-date" || action === "calendar-more") {
      if (action === "calendar-more") selectedId = null;
      T.app.filters.calendar = { ...f, date: b.dataset.date, mode: "day" };
      T.app.render();
      if (action === "calendar-more") {
        const heading = document.querySelector(".calendar-toolbar h2");
        heading.tabIndex = -1;
        heading.focus();
      }
    }
    if (action === "calendar-today") T.app.setFilter("date", dayKey(S.now()));
    if (action === "calendar-next" || action === "calendar-prev") {
      const sign = action === "calendar-next" ? 1 : -1,
        key = f.date || dayKey(S.now());
      let next;
      if ((f.mode || "month") === "month") {
        const d = new Date(key + "T12:00:00+07:00");
        d.setUTCDate(1);
        d.setUTCMonth(d.getUTCMonth() + sign);
        next = dayKey(d);
      } else next = addDays(key, sign * (f.mode === "week" ? 7 : 1));
      T.app.setFilter("date", next);
    }
    if (action === "calendar-task") {
      selectedId = b.dataset.id;
      T.app.render();
    }
    if (action === "calendar-close") {
      selectedId = null;
      T.app.render();
    }
    if (action === "view-task") T.monitor.detail(b.dataset.id);
    if (["reschedule-task", "pause-task", "resume-task"].includes(action))
      scheduleDialog(
        b.dataset.id,
        action.split("-")[0] === "reschedule"
          ? "reschedule"
          : action.startsWith("pause")
            ? "pause"
            : "resume",
      );
  }
  T.calendar = { scheduleActions, scheduleDialog, detailPanel, dayKey };
  T.views.calendar = { render, handle };
})();
