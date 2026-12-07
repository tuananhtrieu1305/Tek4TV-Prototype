"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    P = T.permissions,
    E = U.esc;
  T.views = T.views || {};
  const planTasks = (p) =>
    S.get().tasks.filter((t) => t.planId === p.id && !t.deleted);
  const filters = () => T.app.filters.plans || {};
  function render() {
    const s = S.get(),
      u = S.user(),
      f = filters(),
      visible = s.plans.filter((p) => P.viewPlan(u, p, s));
    let list = visible.filter((p) => {
      const c = s.contents.find((c) => c.id === p.contentId),
        tasks = planTasks(p);
      return (
        U.match(p.name + " " + p.id + " " + c.title, f.q) &&
        (!f.status || p.status === f.status) &&
        (!f.contentType || c.type === f.contentType) &&
        (!f.creator || p.createdBy === f.creator) &&
        (!f.reviewer || p.reviewerId === f.reviewer) &&
        (!f.channel || tasks.some((t) => t.channelId === f.channel)) &&
        (!f.type || tasks.some((t) => t.typeId === f.type)) &&
        (!f.account || tasks.some((t) => t.accountId === f.account)) &&
        (!f.editor ||
          tasks.some(
            (t) =>
              t.primaryId === f.editor || t.collaboratorIds.includes(f.editor),
          )) &&
        (!f.from ||
          tasks.some((t) => t.schedule >= U.utc(f.from + "T00:00"))) &&
        (!f.to || tasks.some((t) => t.schedule <= U.utc(f.to + "T23:59")))
      );
    });
    const pg = U.paginate(U.newestFirst(list), f.page || 1);
    const tabs = [
      ["", "Tất cả kế hoạch"],
      ["draft", "Bản nháp"],
      ["assigned", "Đã giao"],
      ["progress", "Đang triển khai"],
      ["completed", "Hoàn tất"],
    ];
    return (
      U.pageHeading(
        "Kế hoạch xuất bản",
        "Lập kế hoạch, phân công và điều phối nội dung trên các nền tảng.",
        U.btn("Tạo kế hoạch", "new-plan", "primary", "plus"),
      ) +
      `<div class="view-tabs">${tabs.map(([v, l]) => `<button type="button" class="tab ${(f.status || "") === v ? "active" : ""}" data-action="plan-tab" data-value="${v}">${l}<span class="tab-count">${visible.filter((p) => !v || p.status === v).length}</span></button>`).join("")}</div>` +
      `<section class="content-panel"><div class="panel-heading"><h2>Danh sách kế hoạch</h2><span class="count">${list.length}</span><span class="spacer"></span><span class="small muted">${U.icon("calendar")} ${U.date(S.now(), false)}</span></div><div class="panel-toolbar">${U.search(f.q, "Tìm tên kế hoạch, mã hoặc nội dung…")}${U.filterSelect("Trạng thái kế hoạch", "status", Object.entries(T.C.plan), f.status)}${U.filterSelect("Tất cả kênh", "channel", s.channels, f.channel)}${U.btn("Bộ lọc", "advanced-filters", "", "filter", `aria-expanded="${!!f.advanced}"`)}${Object.values(f).some(Boolean) ? U.btn("Xóa bộ lọc", "clear-filters", "ghost") : ""}</div>
      <div class="advanced-filters ${f.advanced ? "open" : ""}">
      ${filterField(
        "Loại nội dung",
        "contentType",
        ["Tin", "Bài", "Chương trình", "Chiến dịch"].map((x) => [x, x]),
        f,
      )}
      ${filterField(
        "Người tạo",
        "creator",
        s.users.filter((u) => u.role === "leader"),
        f,
      )}${filterField(
        "Người kiểm duyệt",
        "reviewer",
        s.users.filter((u) => u.role === "reviewer"),
        f,
      )}${filterField(
        "Nhân sự phụ trách",
        "editor",
        s.users.filter((u) => u.role === "editor"),
        f,
      )}${filterField(
        "Loại hình xuất bản",
        "type",
        s.channels
          .filter((c) => !f.channel || c.id === f.channel)
          .flatMap((c) => c.types.map((t) => [t.id, c.name + " · " + t.name])),
        f,
      )}${filterField(
        "Tài khoản đích",
        "account",
        s.accounts.filter((a) => !f.channel || a.channelId === f.channel),
        f,
      )}<label class="field">Từ ngày<input type="date" data-filter="from" value="${E(f.from)}"></label><label class="field">Đến ngày<input type="date" data-filter="to" value="${E(f.to)}"></label></div>
      ${
        list.length
          ? U.table(
              "Danh sách kế hoạch xuất bản",
              [
                "Kế hoạch / Nội dung gốc",
                "Kênh",
                "Phân công",
                "Tiến độ",
                "Trạng thái",
                "Dự kiến",
                "",
              ],
              pg.items
                .map((p) => {
                  const c = s.contents.find((c) => c.id === p.contentId),
                    tasks = planTasks(p),
                    done = tasks.filter((t) =>
                      T.C.terminal.includes(t.publishStatus),
                    ).length,
                    ids = [
                      ...new Set(
                        tasks
                          .flatMap((t) => [t.primaryId, ...t.collaboratorIds])
                          .filter(Boolean),
                      ),
                    ],
                    scheduled = tasks
                      .map((t) => t.schedule)
                      .filter(Boolean)
                      .sort()[0];
                  return `<tr><td><button type="button" class="table-title line-clamp" data-action="view-plan" data-id="${p.id}">${E(p.name)}</button><div class="table-subtitle"><span>${p.id.startsWith("KH-0") ? p.id : E(p.id.slice(-9).toUpperCase())}</span><span class="content-type">${E(c.type)}</span></div></td><td><div class="channels-stack">${[
                    ...new Set(tasks.map((t) => t.channelId)),
                  ]
                    .slice(0, 4)
                    .map((id) => U.channel(id))
                    .join(
                      "",
                    )}</div></td><td><div class="avatars row gap-sm">${ids
                    .slice(0, 3)
                    .map((id, i) => U.avatar(id, i > 0))
                    .join(
                      "",
                    )}</div></td><td><div class="progress-wrap"><small>${done}/${tasks.length} đầu việc</small><progress max="${tasks.length || 1}" value="${done}" aria-label="${done} trong ${tasks.length} đầu việc đã kết thúc"></progress></div></td><td>${U.badge("plan", p.status)}</td><td><span class="nowrap small">${scheduled ? U.date(scheduled, false) : "—"}</span><div class="table-subtitle">${scheduled ? U.time(scheduled) : "Chưa đặt lịch"}</div></td><td><div class="table-actions">${U.iconBtn("Xem kế hoạch", "view-plan", "eye", `data-id="${p.id}"`)}${P.ownPlan(u, p) && ["draft", "assigned", "progress"].includes(p.status) ? U.iconBtn("Chỉnh sửa kế hoạch", "edit-plan", "edit", `data-id="${p.id}"`) : ""}</div></td></tr>`;
                })
                .join(""),
            )
          : U.empty("Không tìm thấy kế hoạch phù hợp")
      }${pg.footer}</section><div class="page-note"><span>Kế hoạch và đầu việc được đồng bộ với lịch xuất bản.</span><span>Giờ Việt Nam · UTC+07:00</span></div>`
    );
  }
  const filterField = (label, key, items, f) =>
    `<label class="field">${label}<select data-filter="${key}">${U.options(items, f[key], "Tất cả")}</select></label>`;
  function detail(id) {
    const s = S.get(),
      p = s.plans.find((p) => p.id === id);
    T.assert(p && P.viewPlan(S.user(), p, s), "Không có quyền xem kế hoạch.");
    const c = s.contents.find((c) => c.id === p.contentId),
      tasks = U.newestFirst(planTasks(p)),
      owner = P.ownPlan(S.user(), p);
    const d = U.dialog(
      p.name,
      `${U.badge("plan", p.status)}<div class="source-card"><img src="${U.safeURL(c.image)}" alt="Minh họa ${E(c.title)}"><div><span class="small muted">${E(c.type)} · ${E(c.id)}</span><h3>${E(c.title)}</h3><p>${E(c.summary)}</p></div></div><div class="detail-section"><dl class="detail-grid"><div><dt>Người tạo kế hoạch</dt><dd>${E(U.person(p.createdBy)?.name)}</dd></div><div><dt>Lãnh đạo phụ trách</dt><dd>${E(U.person(p.ownerId || p.createdBy)?.name)}</dd></div><div><dt>Người kiểm duyệt</dt><dd>${E(U.person(p.reviewerId)?.name || "Chưa phân công")}</dd></div><div class="full"><dt>Ghi chú chỉ đạo</dt><dd class="pre-wrap">${E(p.notes || "Không có ghi chú.")}</dd></div></dl></div>${p.cancelRequested ? U.notice(p.cancelReason || "Kế hoạch đang được hủy.", "warning") : ""}<div class="detail-section"><div class="row" style="margin-bottom:15px"><h2>Các đầu việc xuất bản</h2><span class="count-label">${tasks.length}</span></div><div class="task-list">${tasks
        .filter((t) => p.status === "draft" || P.viewTask(S.user(), t, s))
        .map((t) => T.content.taskCard(t, p.status === "draft"))
        .join("")}</div></div>`,
      `${owner && ["draft", "assigned", "progress"].includes(p.status) ? U.btn("Chỉnh sửa", "edit-this-plan", "", "edit") : ""}${owner && p.status === "draft" ? U.btn("Xóa bản nháp", "delete-this-plan", "danger", "trash") : ""}${owner && ["assigned", "progress", "completed", "exception"].includes(p.status) ? U.btn("Hủy kế hoạch", "cancel-this-plan", "danger") : ""}${owner && p.status === "incomplete" ? U.btn("Tiếp tục xử lý hủy", "continue-cancel", "primary", "refresh") : ""}`,
      "drawer",
      p.id,
    );
    d.dataset.livePlan = id;
    if (owner && p.status === "incomplete" && S.user().acceptExceptions)
      d.querySelector(".dialog-footer").insertAdjacentHTML(
        "beforeend",
        U.btn("Kết thúc hủy có ngoại lệ", "accept-plan-exception", "danger sm"),
      );
    if (owner && T.C.activePlan.includes(p.status) && S.user().transferPlans)
      d.querySelector(".dialog-footer").insertAdjacentHTML(
        "beforeend",
        U.btn("Chuyển người phụ trách", "transfer-plan", "sm"),
      );
    d.addEventListener("click", (event) => {
      const b = event.target.closest("[data-action]");
      if (!b) return;
      try {
        if (b.dataset.action === "accept-plan-exception")
          U.confirm(
            "Chấp nhận rủi ro hủy còn lại?",
            S.get()
              .tasks.filter((t) => t.planId === id)
              .map((t) => t.id + ": " + T.C.publish[t.publishStatus])
              .join("; "),
            (why) => T.services.acceptException(id, why, true),
          );
        if (b.dataset.action === "transfer-plan")
          U.confirm(
            "Chuyển người phụ trách",
            "Giữ nguyên người tạo và toàn bộ lịch sử.",
            (why, form) =>
              T.services.transferPlan(
                id,
                form.querySelector('[name="ownerId"]').value,
                why,
              ),
            {
              danger: false,
              extra: `<label class="field">Lãnh đạo nhận<select name="ownerId">${U.options(
                S.get().users.filter((u) => u.role === "leader"),
                "",
              )}</select></label>`,
            },
          );
        if (b.dataset.action === "edit-this-plan") {
          d.close();
          form(id);
        }
        if (b.dataset.action === "delete-this-plan")
          U.confirm(
            "Xóa kế hoạch Nháp?",
            "Kế hoạch và đầu việc sẽ được xóa mềm. Nhật ký được bảo toàn.",
            () => {
              T.services.deletePlan(id);
              d.close();
            },
            { needsReason: false, label: "Xóa kế hoạch" },
          );
        if (b.dataset.action === "cancel-this-plan")
          U.confirm(
            "Hủy toàn bộ kế hoạch?",
            "Chặn mọi xuất bản mới, hủy việc chưa đăng và yêu cầu thu hồi những bài đã đăng qua API.",
            (why, confirmDialog) => {
              T.services.cancelPlan(
                id,
                why,
                confirmDialog.querySelector('[name="plan-code"]')?.value || "",
              );
              d.close();
              detail(id);
            },
            {
              label: "Hủy kế hoạch",
              extra: ["completed", "exception"].includes(p.status)
                ? `<label class="field section-space">Nhập mã ${E(p.id)} để xác nhận<input name="plan-code" required></label>`
                : "",
            },
          );
        if (b.dataset.action === "continue-cancel") {
          T.services.continueCancel(id);
          d.close();
          detail(id);
        }
        T.content.handle(b.dataset.action, b, d);
      } catch (e) {
        U.error(d, e);
      }
    });
    return d;
  }
  function form(id) {
    const s = S.get(),
      u = S.user(),
      existing = s.plans.find((p) => p.id === id);
    T.assert(
      u.role === "leader" && (!existing || P.ownPlan(u, existing)),
      "Bạn không có quyền sửa kế hoạch.",
    );
    const p = existing
      ? T.clone(existing)
      : {
          name: "",
          contentId: s.contents[0].id,
          notes: "",
          reviewerId: "reviewer1",
          status: "draft",
        };
    let drafts = existing ? T.clone(planTasks(p)) : [];
    const blank = () => ({
      channelId: "web",
      typeId: "web-article",
      accountId: "acc-web",
      schedule: new Date(S.now() + 3600000).toISOString(),
      primaryId: "editor1",
      collaboratorIds: [],
      notes: "",
    });
    if (!drafts.length) drafts.push(blank());
    const d = U.dialog(
      existing ? "Chỉnh sửa kế hoạch" : "Tạo kế hoạch xuất bản",
      `<div class="steps"><span class="active"><span class="step-dot">1</span>Thông tin kế hoạch</span>${U.icon("chevron")}<span><span class="step-dot">2</span>Đầu việc & phân công</span></div><form id="plan-form"><section class="form-section"><h2>Thông tin kế hoạch</h2><div class="form-grid"><label class="field full">Tên kế hoạch <span class="required">*</span><input name="name" value="${E(p.name)}" placeholder="Nhập tên kế hoạch xuất bản" required maxlength="200" autofocus></label><label class="field">Nội dung gốc từ CMS <span class="required">*</span><select name="contentId" ${p.status !== "draft" ? "disabled" : ""}>${U.options(
        s.contents.map((c) => [c.id, c.type + " · " + c.title]),
        p.contentId,
        "Chọn nội dung gốc",
      )}</select></label><label class="field">Người kiểm duyệt<select name="reviewerId">${U.options(
        s.users.filter((u) => u.role === "reviewer"),
        p.reviewerId,
        "Chưa phân công",
      )}</select></label><label class="field full">Ghi chú chung<textarea name="notes" rows="2" placeholder="Định hướng nội dung và yêu cầu thực hiện…">${E(p.notes)}</textarea></label></div></section><section class="form-section"><div class="row"><h2>Đầu việc & phân công</h2><span class="spacer"></span>${U.btn("Thêm đầu việc", "add-task", "soft sm", "plus")}</div><p class="hint">Mỗi đầu việc có kênh, lịch và phân công riêng. Có thể thêm nhiều lượt trên cùng một kênh.</p><div id="task-forms"></div></section>${p.status !== "draft" ? `<label class="field section-space">Lý do chỉnh sửa <span class="required">*</span><textarea name="reason" required rows="2"></textarea></label>` : ""}</form>`,
      U.btn("Quay lại", "cancel-dialog") +
        (p.status === "draft"
          ? U.btn("Lưu Nháp", "save-draft", "", "save") +
            U.btn("Giao kế hoạch", "assign-plan", "primary", "send")
          : U.btn("Lưu thay đổi", "save-plan", "primary", "save")),
      "wide",
    );
    const collect = () => {
      d.querySelectorAll(".plan-task-form").forEach((el, i) => {
        const t = drafts[i];
        for (const key of [
          "channelId",
          "typeId",
          "accountId",
          "primaryId",
          "notes",
        ])
          t[key] = el.querySelector(`[name="${key}"]`).value;
        const date = el.querySelector('[name="schedule"]').value;
        if (date && date !== U.inputDate(t.schedule)) t.schedule = U.utc(date);
        if (!date) t.schedule = "";
        t.collaboratorIds = [
          ...el.querySelector('[name="collaborators"]').selectedOptions,
        ].map((el) => el.value);
      });
    };
    const drawTasks = () => {
      d.querySelector("#task-forms").innerHTML = drafts
        .map((t, i) => {
          const frozen =
              existing &&
              p.status !== "draft" &&
              (!T.C.schedulable.includes(t.publishStatus) || t.cancelRequested),
            targetFrozen =
              frozen ||
              (p.status !== "draft" &&
                ["review", "approved"].includes(t.contentStatus)),
            c = s.channels.find((c) => c.id === t.channelId);
          return `<fieldset class="plan-task-form" data-index="${i}"><legend>Đầu việc ${i + 1}${t.id ? " · " + E(t.id) : ""}</legend><div class="task-form-header">${U.channel(t.channelId)}<strong>${E(c?.name || "Chọn kênh")}</strong><span class="spacer"></span>${p.status === "draft" ? U.iconBtn("Bỏ đầu việc", "remove-task", "trash", `data-index="${i}"`) : ""}</div>${frozen ? U.notice("Đầu việc đã thực thi hoặc kết thúc. Chỉ được xem.") : ""}${targetFrozen && !frozen ? U.notice("Thông tin đích đã gửi duyệt. Cần yêu cầu biên tập lại trước khi thay đổi.") : ""}<div class="form-grid"><label class="field">Kênh xuất bản<select name="channelId" ${targetFrozen ? "disabled" : ""}>${U.options(
            s.channels.filter(
              (c) => (c.enabled && c.api) || c.id === t.channelId,
            ),
            t.channelId,
            "Chọn kênh",
          )}</select></label><label class="field">Loại hình xuất bản<select name="typeId" ${targetFrozen ? "disabled" : ""}>${U.options(
            (c?.types || []).filter(
              (tp) => (tp.enabled && tp.api) || tp.id === t.typeId,
            ),
            t.typeId,
            "Chọn loại hình",
          )}</select></label><label class="field">Tài khoản đích<select name="accountId" ${targetFrozen ? "disabled" : ""}>${U.options(
            s.accounts.filter(
              (a) =>
                a.channelId === t.channelId &&
                ((existing && a.id === t.accountId) ||
                  (a.valid &&
                    a.enabled !== false &&
                    (!a.tokenExpiresAt ||
                      Date.parse(a.tokenExpiresAt) > S.now()))),
            ),
            t.accountId,
            "Chọn tài khoản",
          )}</select></label><label class="field">Thời gian dự kiến · UTC+7<input name="schedule" type="datetime-local" value="${U.inputDate(t.schedule)}" ${frozen ? "disabled" : ""}></label><label class="field">BTV chính<select name="primaryId" ${frozen ? "disabled" : ""}>${U.options(
            s.users.filter((u) => u.role === "editor"),
            t.primaryId,
            "Chưa phân công",
          )}</select></label><label class="field">BTV phối hợp<select name="collaborators" multiple data-placeholder="Tìm và chọn BTV…" ${frozen ? "disabled" : ""}>${s.users
            .filter((u) => u.role === "editor")
            .map(
              (u) =>
                `<option value="${E(u.id)}" ${t.collaboratorIds.includes(u.id) ? "selected" : ""}>${E(u.name)}</option>`,
            )
            .join(
              "",
            )}</select></label><label class="field full">Ghi chú đầu việc<textarea name="notes" rows="2" ${frozen ? "disabled" : ""}>${E(t.notes)}</textarea></label></div></fieldset>`;
        })
        .join("");
      T.searchSelect?.enhance(d.querySelector("#task-forms"));
    };
    drawTasks();
    d.addEventListener("change", (e) => {
      if (e.target.name === "channelId") {
        collect();
        const i = +e.target.closest("[data-index]").dataset.index,
          c = s.channels.find((c) => c.id === drafts[i].channelId);
        drafts[i].typeId = c?.types.find((t) => t.enabled && t.api)?.id || "";
        drafts[i].accountId =
          s.accounts.find(
            (a) => a.channelId === c?.id && a.valid && a.enabled !== false,
          )?.id || "";
        drawTasks();
      }
    });
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      const action = b.dataset.action;
      if (action === "add-task") {
        collect();
        drafts.push(blank());
        drawTasks();
      }
      if (action === "remove-task") {
        collect();
        drafts.splice(+b.dataset.index, 1);
        drawTasks();
      }
      if (["save-draft", "assign-plan", "save-plan"].includes(action)) {
        try {
          collect();
          const form = d.querySelector("form");
          if (!form.reportValidity()) return;
          const get = (n) => form.elements.namedItem(n)?.value || "";
          T.services.savePlan(
            {
              ...p,
              name: get("name"),
              contentId: get("contentId"),
              reviewerId: get("reviewerId"),
              notes: get("notes"),
              reason: get("reason"),
              tasks: drafts,
            },
            action === "assign-plan",
          );
          if (!existing) T.app.firstPage("plans");
          d.close();
          U.toast(
            action === "assign-plan"
              ? "Đã giao kế hoạch và thông báo đến nhân sự."
              : "Đã lưu kế hoạch.",
          );
        } catch (error) {
          U.error(d, error);
        }
      }
    });
    d.querySelector("form").onsubmit = (e) => e.preventDefault();
    return d;
  }
  T.views.plans = {
    render,
    handle(action, b) {
      if (action === "new-plan") form();
      if (action === "edit-plan") form(b.dataset.id);
      if (action === "view-plan") detail(b.dataset.id);
      if (action === "plan-tab") T.app.setFilter("status", b.dataset.value);
    },
  };
  T.plans = { detail, form };
})();
