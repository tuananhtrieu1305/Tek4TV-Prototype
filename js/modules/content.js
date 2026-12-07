"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    P = T.permissions,
    E = U.esc;
  const tab = () =>
    T.app.filters.content?.tab ||
    (S.user().role === "reviewer" ? "review" : "versions");
  function taskActions(t) {
    const s = S.get(),
      u = S.user(),
      p = s.plans.find((p) => p.id === t.planId);
    let out = "";
    if (P.editTask(u, t, s))
      out += U.btn(
        t.contentStatus === "editing"
          ? "Chuẩn bị phiên bản"
          : "Bắt đầu biên tập",
        "prepare-task",
        "sm soft",
        "edit",
        `data-id="${t.id}"`,
      );
    if (u.role === "editor" && t.primaryId === u.id && P.active(p, t)) {
      if (t.contentStatus === "editing")
        out += U.btn(
          "Chọn bản & gửi duyệt",
          "submit-task",
          "primary sm",
          "send",
          `data-id="${t.id}"`,
        );
      if (t.contentStatus === "review")
        out += U.btn(
          "Rút yêu cầu duyệt",
          "withdraw-task",
          "sm",
          "",
          'data-id="' + t.id + '"',
        );
    }
    if (
      u.role === "reviewer" &&
      p.reviewerId === u.id &&
      t.contentStatus === "review" &&
      T.C.activePlan.includes(p.status) &&
      !t.cancelRequested
    )
      out += U.btn(
        "Kiểm duyệt",
        "review-task",
        "primary sm",
        "check",
        `data-id="${t.id}"`,
      );
    if (t.currentVersionId)
      out += U.btn(
        "Xem trước",
        "preview-task",
        "sm",
        "eye",
        `data-id="${t.id}"`,
      );
    if (
      P.ownPlan(u, p) &&
      T.C.activePlan.includes(p.status) &&
      !t.cancelRequested
    ) {
      if (
        ["review", "approved"].includes(t.contentStatus) &&
        T.C.schedulable.includes(t.publishStatus)
      )
        out += U.btn(
          "Yêu cầu biên tập lại",
          "reedit-task",
          "sm",
          "",
          'data-id="' + t.id + '"',
        );
      if (!T.C.terminal.includes(t.publishStatus))
        out += U.btn(
          "Hủy đầu việc",
          "cancel-task",
          "sm danger",
          "",
          'data-id="' + t.id + '"',
        );
    }
    return out;
  }
  function taskCard(t, draft = false) {
    const s = S.get(),
      p = s.plans.find((p) => p.id === t.planId),
      r = s.rounds.find((r) => r.id === t.currentRoundId),
      recall = s.recalls.filter((r) => r.taskId === t.id).at(-1);
    return `<article class="task-item"><div class="row">${U.channel(t.channelId)}<h3>${E(U.type(t.typeId)?.name)}</h3><span class="spacer"></span><span class="mono muted">${E(t.id)}</span></div><div class="task-meta">${E(s.accounts.find((a) => a.id === t.accountId)?.name || "Chưa chọn tài khoản")}<br>${U.date(t.schedule)} · ${E(U.person(t.primaryId)?.name || "Chưa phân công BTV chính")}</div><div class="task-status">${U.badge("content", t.contentStatus)}${U.badge("publish", t.publishStatus)}${recall ? U.badge("recall", recall.status) : ""}</div>${t.lastReason ? `<div class="review-reason">${E(t.lastReason)}</div>` : ""}${t.blockReason ? U.notice(t.blockReason, "warning") : ""}<p class="hint" style="margin-top:12px">${E(t.notes || "Không có ghi chú.")} ${r ? `· Vòng duyệt ${r.number}` : ""}</p>${!draft ? `<div class="task-item-actions">${taskActions(t)}${U.btn("Chi tiết đầu việc", "view-task", "sm", "eye", `data-id="${t.id}"`)}</div>` : ""}</article>`;
  }
  function render() {
    const s = S.get(),
      u = S.user(),
      f = T.app.filters.content || {},
      current = tab(),
      tasks = s.tasks.filter((t) => P.viewTask(u, t, s)),
      reviewTasks = tasks.filter(
        (t) =>
          t.contentStatus === "review" &&
          s.plans.find((p) => p.id === t.planId).reviewerId === u.id,
      );
    const tabs =
      u.role === "reviewer"
        ? [
            ["review", "Kiểm duyệt", reviewTasks.length],
            ["versions", "Kho phiên bản", null],
          ]
        : [
            ["versions", "Kho phiên bản", null],
            [
              "tasks",
              "Đầu việc được phân công",
              tasks.filter((t) => P.assigned(u, t)).length,
            ],
          ];
    let out =
      U.pageHeading(
        "Phiên bản nội dung",
        "Chuẩn bị nội dung phù hợp cho từng kênh và quản lý kiểm duyệt.",
        u.role === "editor" && current === "versions"
          ? U.btn("Tạo phiên bản", "new-version", "primary", "plus")
          : "",
      ) +
      `<div class="view-tabs">${tabs.map(([id, label, count]) => `<button type="button" class="tab ${current === id ? "active" : ""}" data-action="content-tab" data-value="${id}">${label}${count !== null ? `<span class="tab-count">${count}</span>` : ""}</button>`).join("")}</div>`;
    if (current !== "versions") {
      const list = (
        current === "review"
          ? reviewTasks
          : tasks.filter((t) => P.assigned(u, t))
      ).filter((t) => {
        const p = s.plans.find((p) => p.id === t.planId);
        return (
          U.match(
            p.name +
              " " +
              t.id +
              " " +
              s.contents.find((c) => c.id === p.contentId).title,
            f.q,
          ) &&
          (!f.channel || t.channelId === f.channel) &&
          (!f.status || t.contentStatus === f.status)
        );
      });
      const pg = U.paginate(U.newestFirst(list), f.page || 1, 6);
      return (
        out +
        `<section class="content-panel"><div class="panel-heading"><h2>${current === "review" ? "Đầu việc chờ kiểm duyệt" : "Đầu việc của bạn"}</h2><span class="count">${list.length}</span></div><div class="panel-toolbar">${U.search(f.q, "Tìm đầu việc, kế hoạch hoặc nội dung…")}${U.filterSelect("Tất cả kênh", "channel", s.channels, f.channel)}${U.filterSelect("Trạng thái nội dung", "status", Object.entries(T.C.content), f.status)}</div>${
          list.length
            ? U.table(
                "Danh sách đầu việc",
                [
                  "Nội dung / Kế hoạch",
                  "Kênh / Loại hình",
                  "Dự kiến",
                  "Nội dung",
                  "Xuất bản",
                  "",
                ],
                pg.items
                  .map((t) => {
                    const p = s.plans.find((p) => p.id === t.planId),
                      c = s.contents.find((c) => c.id === p.contentId);
                    return `<tr><td><button class="table-title line-clamp" data-action="view-task" data-id="${t.id}">${E(c.title)}</button><div class="table-subtitle">${E(t.id)} · ${E(p.name)}</div><div class="table-subtitle">${t.primaryId === u.id ? "BTV chính" : P.assigned(u, t) ? "BTV phối hợp" : "Người kiểm duyệt"}</div></td><td><div class="row">${U.channel(t.channelId)}<span>${E(U.type(t.typeId)?.name)}</span></div></td><td class="nowrap small">${U.date(t.schedule)}</td><td>${U.badge("content", t.contentStatus)}</td><td>${U.badge("publish", t.publishStatus)}</td><td>${U.iconBtn("Xem đầu việc", "view-task", "eye", `data-id="${t.id}"`)}</td></tr>`;
                  })
                  .join(""),
              )
            : U.empty(
                current === "review"
                  ? "Không có đầu việc chờ duyệt"
                  : "Không tìm thấy đầu việc",
              )
        }${pg.footer}</section>`
      );
    }
    const list = s.versions.filter(
      (v) =>
        P.viewVersion(u, v, s) &&
        U.match(
          v.name +
            " " +
            v.id +
            " " +
            s.contents.find((c) => c.id === v.contentId)?.title,
          f.q,
        ) &&
        (!f.channel || v.channelId === f.channel) &&
        (!f.status || v.status === f.status) &&
        (!f.type || v.typeId === f.type) &&
        (!f.template || v.templateId === f.template) &&
        (!f.source || v.contentId === f.source),
    );
    const pg = U.paginate(U.newestFirst(list), f.page || 1, 6);
    return (
      out +
      `<section class="content-panel"><div class="panel-heading"><h2>Kho phiên bản nội dung</h2><span class="count">${list.length}</span></div><div class="panel-toolbar">${U.search(f.q, "Tìm phiên bản hoặc nội dung…")}${U.filterSelect("Tất cả kênh", "channel", s.channels, f.channel)}${U.filterSelect("Trạng thái phiên bản", "status", Object.entries(T.C.version), f.status)}${U.btn("Bộ lọc", "advanced-filters", "", "filter")}</div><div class="advanced-filters ${f.advanced ? "open" : ""}"><label class="field">Nội dung gốc<select data-filter="source">${U.options(
        s.contents.map((c) => [c.id, c.title]),
        f.source,
      )}</select></label><label class="field">Loại hình<select data-filter="type">${U.options(
        s.channels
          .filter((c) => !f.channel || c.id === f.channel)
          .flatMap((c) => c.types.map((t) => [t.id, c.name + " · " + t.name])),
        f.type,
      )}</select></label><label class="field">Template<select data-filter="template">${U.options(s.templates, f.template)}</select></label></div>${list.length ? U.table("Kho phiên bản nội dung", ["Phiên bản / Nội dung gốc", "Kênh / Loại hình", "Template", "Trạng thái", "Cập nhật", ""], pg.items.map((v) => `<tr><td><button class="table-title line-clamp" data-action="view-version" data-id="${v.id}">${E(v.name)}</button><div class="table-subtitle">${E(v.id)} · ${E(s.contents.find((c) => c.id === v.contentId)?.type)}</div></td><td><div class="row">${U.channel(v.channelId)}<span>${E(U.type(v.typeId)?.name)}</span></div></td><td class="small">${E(s.templates.find((t) => t.id === v.templateId)?.name || "Thiết kế trống")}</td><td>${U.badge("version", v.status)}</td><td class="small nowrap">${U.date(v.updatedAt)}</td><td><div class="table-actions">${U.iconBtn("Xem phiên bản", "view-version", "eye", `data-id="${v.id}"`)}${P.editVersion(u, v, s) ? U.iconBtn("Biên tập phiên bản", "edit-version", "edit", `data-id="${v.id}"`) : u.role === "editor" ? U.iconBtn("Sao chép thành Nháp mới", "copy-version", "copy", `data-id="${v.id}"`) : ""}</div></td></tr>`).join("")) : U.empty()}${pg.footer}</section>`
    );
  }
  function versionDetail(id) {
    const s = S.get(),
      v = s.versions.find((v) => v.id === id);
    T.assert(
      v && P.viewVersion(S.user(), v, s),
      "Không có quyền xem phiên bản.",
    );
    const d = U.dialog(
      v.name,
      `${U.badge("version", v.status)}<dl class="detail-grid section-space"><div><dt>Nội dung gốc</dt><dd>${E(s.contents.find((c) => c.id === v.contentId)?.title)}</dd></div><div><dt>Kênh / Loại hình</dt><dd>${E(s.channels.find((c) => c.id === v.channelId).name)} · ${E(U.type(v.typeId).name)}</dd></div><div><dt>Template</dt><dd>${E(s.templates.find((t) => t.id === v.templateId)?.name || "Thiết kế trống")}</dd></div><div><dt>Người tạo / Cập nhật</dt><dd>${E(U.person(v.createdBy)?.name)}<br>${U.date(v.updatedAt)}</dd></div><div class="full"><dt>Đầu việc sử dụng</dt><dd>${
        s.rounds
          .filter((r) => r.versionId === v.id)
          .map((r) => E(r.taskId) + " · vòng " + r.number)
          .join("<br>") || "Chưa gắn vào đầu việc"
      }</dd></div><div class="full"><dt>Tài nguyên thiết kế</dt><dd>${v.design.assetIds.map((id) => E(s.assets.find((a) => a.id === id)?.name || id)).join("<br>") || "Chưa có tài nguyên"}</dd></div></dl><div class="detail-section"><h2>Thành phẩm đã lưu</h2>${T.editor.preview(v.design)}</div>`,
      U.btn("Đóng", "cancel-dialog") +
        (P.editVersion(S.user(), v, s)
          ? U.btn("Biên tập", "edit-selected-version", "primary", "edit")
          : S.user().role === "editor"
            ? U.btn(
                "Tạo Nháp từ bản này",
                "copy-selected-version",
                "primary",
                "copy",
              )
            : ""),
      "wide",
      v.id,
    );
    d.querySelector('[data-action="edit-selected-version"]')?.addEventListener(
      "click",
      () => {
        d.close();
        T.editor.open("version", v);
      },
    );
    d.querySelector('[data-action="copy-selected-version"]')?.addEventListener(
      "click",
      () => {
        d.close();
        createVersion(null, v.id);
      },
    );
  }
  function createVersion(taskId = null, sourceVersionId = null) {
    const s = S.get(),
      u = S.user(),
      t = s.tasks.find((t) => t.id === taskId),
      p = t && s.plans.find((p) => p.id === t.planId),
      src = s.versions.find((v) => v.id === sourceVersionId);
    T.assert(u.role === "editor", "Chỉ BTV được tạo phiên bản.");
    if (t) {
      if (t.contentStatus !== "editing") T.services.startTask(t.id);
      T.assert(
        P.editTask(
          u,
          S.get().tasks.find((x) => x.id === t.id),
          S.get(),
        ),
        "Đầu việc không được phép biên tập.",
      );
    }
    const context = {
      contentId: p?.contentId || src?.contentId || s.contents[0].id,
      channelId: t?.channelId || src?.channelId || "web",
      typeId: t?.typeId || src?.typeId || "web-article",
    };
    const d = U.dialog(
      "Tạo phiên bản nội dung",
      `${t ? U.notice("Thông tin nguồn và loại hình được kế thừa từ đầu việc " + t.id + ".") : ""}<form><div class="form-grid"><label class="field full">Nội dung gốc<select name="contentId" ${t ? "disabled" : ""}>${U.options(
        s.contents.map((c) => [c.id, c.type + " · " + c.title]),
        context.contentId,
        "Chọn nội dung",
      )}</select></label><label class="field">Kênh xuất bản<select name="channelId" ${t ? "disabled" : ""}>${U.options(
        s.channels.filter((c) => c.enabled && c.api),
        context.channelId,
        "Chọn kênh",
      )}</select></label><label class="field">Loại hình<select name="typeId" ${t ? "disabled" : ""}></select></label><label class="field full">Phương thức tạo<select name="method">${U.options(
        [
          ["blank", "Thiết kế trống"],
          ["template", "Từ Template"],
          ["copy", "Sao chép phiên bản"],
        ],
        src ? "copy" : "blank",
        "Chọn phương thức",
      )}</select></label><label class="field full" id="source-picker">Nguồn thiết kế<select name="source"></select></label></div></form>`,
      U.btn("Quay lại", "cancel-dialog") +
        U.btn("Mở Editor", "open-version-editor", "primary", "edit"),
    );
    const form = d.querySelector("form"),
      el = (n) => form.elements.namedItem(n);
    const drawSources = () => {
      const method = el("method").value;
      d.querySelector("#source-picker").hidden = method === "blank";
      const items =
        method === "template"
          ? s.templates.filter(
              (x) => x.status === "active" && x.typeId === el("typeId").value,
            )
          : s.versions.filter(
              (v) =>
                P.viewVersion(u, v, s) &&
                v.contentId === el("contentId").value &&
                v.typeId === el("typeId").value,
            );
      el("source").innerHTML = U.options(
        items,
        src?.id || "",
        "Chọn nguồn thiết kế",
      );
    };
    const drawTypes = () => {
      const c = s.channels.find((c) => c.id === el("channelId").value);
      el("typeId").innerHTML = U.options(
        (c?.types || []).filter((t) => t.enabled && t.api),
        context.typeId,
        "Chọn loại hình",
      );
      if (!el("typeId").value)
        el("typeId").value = c?.types.find((t) => t.enabled && t.api)?.id || "";
      drawSources();
    };
    drawTypes();
    form.onchange = (e) => {
      if (e.target.name === "channelId") {
        context.typeId = "";
        drawTypes();
      } else if (["method", "typeId", "contentId"].includes(e.target.name))
        drawSources();
    };
    form.onsubmit = (e) => e.preventDefault();
    d.querySelector('[data-action="open-version-editor"]').onclick = () => {
      try {
        const channelId = el("channelId").value,
          typeId = el("typeId").value,
          contentId = el("contentId").value,
          type = s.channels
            .find((c) => c.id === channelId)
            ?.types.find((t) => t.id === typeId);
        T.assert(
          type?.api && type.enabled,
          "Kênh hoặc loại hình chưa khả dụng.",
        );
        const method = el("method").value,
          sourceId = el("source").value,
          source =
            method === "template"
              ? s.templates.find((t) => t.id === sourceId)
              : s.versions.find((v) => v.id === sourceId);
        if (method !== "blank")
          T.assert(source, "Vui lòng chọn nguồn thiết kế.");
        const content = s.contents.find((c) => c.id === contentId);
        let design = source
          ? T.clone(source.design)
          : T.blankDesign(type.group, "", type.id);
        d.close();
        T.editor.open("version", {
          name: content.title + " · " + type.name,
          contentId,
          channelId,
          typeId,
          taskContextId: taskId,
          templateId: method === "template" ? sourceId : null,
          sourceVersionId: method === "copy" ? sourceId : null,
          design,
        });
      } catch (e) {
        U.error(d, e);
      }
    };
  }
  function submitDialog(id) {
    const s = S.get(),
      t = s.tasks.find((t) => t.id === id),
      p = s.plans.find((p) => p.id === t.planId),
      versions = s.versions.filter(
        (v) =>
          P.viewVersion(S.user(), v, s) &&
          v.contentId === p.contentId &&
          v.typeId === t.typeId,
      );
    const d = U.dialog(
      "Chọn phiên bản & gửi kiểm duyệt",
      U.notice(
        "Phiên bản được gắn chính thức sẽ khóa bất biến. Nếu cần sửa sau đó, hãy tạo bản Nháp mới.",
      ) +
        `<label class="field section-space">Phiên bản nội dung<select name="version">${U.options(
          versions.map((v) => [v.id, v.name + " · " + T.C.version[v.status]]),
          "",
          "Chọn phiên bản phù hợp",
        )}</select></label><div id="submission-preview" class="section-space"></div>`,
      U.btn("Quay lại", "cancel-dialog") +
        U.btn("Chọn tạm", "prepare-version") +
        U.btn("Bỏ liên kết tạm", "clear-prepared-version") +
        U.btn("Tạo phiên bản mới", "create-for-task", "", "plus") +
        U.btn("Gửi kiểm duyệt", "send-review", "primary", "send"),
    );
    d.querySelector('[name="version"]').onchange = (e) => {
      const v = versions.find((v) => v.id === e.target.value);
      d.querySelector("#submission-preview").innerHTML = v
        ? T.editor.preview(v.design)
        : "";
    };
    for (const [action, clear] of [
      ["prepare-version", false],
      ["clear-prepared-version", true],
    ])
      d.querySelector(`[data-action="${action}"]`).onclick = () => {
        try {
          T.services.prepareVersion(
            id,
            clear ? null : d.querySelector('[name="version"]').value,
          );
          U.toast(
            clear ? "Đã bỏ liên kết tạm" : "Đã chọn phiên bản tạm, chưa khóa",
          );
        } catch (e) {
          U.error(d, e);
        }
      };
    d.querySelector('[data-action="create-for-task"]').onclick = () => {
      d.close();
      createVersion(id);
    };
    d.querySelector('[data-action="send-review"]').onclick = () => {
      try {
        T.services.submit(id, d.querySelector('[name="version"]').value);
        d.close();
        U.toast("Đã khóa phiên bản và gửi đến người kiểm duyệt.");
      } catch (e) {
        U.error(d, e);
      }
    };
  }
  function reviewDialog(id) {
    const s = S.get(),
      t = s.tasks.find((t) => t.id === id),
      p = s.plans.find((p) => p.id === t.planId),
      r = s.rounds.find((r) => r.id === t.currentRoundId),
      v = s.versions.find((v) => v.id === r?.versionId);
    T.assert(r && v, "Không có vòng duyệt hiện hành.");
    const d = U.dialog(
      "Kiểm duyệt đầu việc",
      `<dl class="detail-grid"><div><dt>Kế hoạch / Đầu việc</dt><dd>${E(p.name)}<br>${E(t.id)} · Vòng ${r.number}</dd></div><div><dt>Thông tin đích</dt><dd>${E(s.accounts.find((a) => a.id === t.accountId)?.name)}<br>${E(U.type(t.typeId).name)} · ${U.date(t.schedule)}</dd></div><div class="full"><dt>Chỉ đạo biên tập</dt><dd>${E(p.notes)}<br>${E(t.notes)}</dd></div></dl><div class="detail-section"><h2>Bản gửi kiểm duyệt</h2>${T.editor.preview(v.design)}</div><label class="field">Lý do yêu cầu chỉnh sửa<textarea name="reason" placeholder="Bắt buộc nhập khi yêu cầu chỉnh sửa" rows="3"></textarea></label>`,
      U.btn("Đóng", "cancel-dialog") +
        U.btn("Yêu cầu chỉnh sửa", "reject-review", "danger") +
        U.btn("Phê duyệt", "approve-review", "primary", "check"),
      "wide",
    );
    for (const [action, decision] of [
      ["approve-review", "approved"],
      ["reject-review", "changes"],
    ])
      d.querySelector(`[data-action="${action}"]`).onclick = () => {
        try {
          T.services.review(
            id,
            r.id,
            decision,
            d.querySelector('[name="reason"]').value,
          );
          d.close();
          U.toast(
            decision === "approved"
              ? "Đã phê duyệt và cập nhật lịch."
              : "Đã gửi yêu cầu chỉnh sửa.",
          );
        } catch (e) {
          U.error(d, e);
        }
      };
  }
  function handle(action, b, parent) {
    const id = b.dataset.id;
    if (action === "new-version") createVersion();
    if (action === "view-version") versionDetail(id);
    if (action === "edit-version") {
      const v = S.get().versions.find((v) => v.id === id);
      T.assert(
        P.editVersion(S.user(), v, S.get()),
        "Không có quyền chỉnh sửa.",
      );
      T.editor.open("version", v);
    }
    if (action === "copy-version") createVersion(null, id);
    if (action === "content-tab") {
      T.app.filters.content = { tab: b.dataset.value };
      T.app.render();
    }
    if (action === "view-task") T.monitor.detail(id);
    if (action === "prepare-task") {
      const t = S.get().tasks.find((t) => t.id === id);
      if (t.contentStatus !== "editing") T.services.startTask(id);
      createVersion(id);
    }
    if (action === "submit-task") submitDialog(id);
    if (action === "withdraw-task")
      U.confirm(
        "Rút yêu cầu kiểm duyệt?",
        "Vòng chờ duyệt sẽ bị vô hiệu. Phiên bản cũ vẫn được khóa.",
        () => {
          T.services.withdraw(id);
          parent?.close();
        },
        { needsReason: false, danger: false, label: "Rút yêu cầu" },
      );
    if (action === "review-task") reviewDialog(id);
    if (action === "preview-task") {
      const t = S.get().tasks.find((t) => t.id === id),
        v = S.get().versions.find((v) => v.id === t.currentVersionId);
      T.assert(v, "Chưa gắn phiên bản.");
      U.dialog(
        "Xem trước nội dung",
        T.editor.preview(v.design),
        U.btn("Đóng", "cancel-dialog"),
        "wide",
      );
    }
    if (action === "cancel-task")
      U.confirm(
        "Hủy riêng đầu việc?",
        "Lịch sẽ bị chặn. Nếu kết quả chưa rõ, hệ thống tiếp tục đối soát trước khi kết luận hủy.",
        (why) => {
          T.services.cancelTask(id, why);
          parent?.close();
        },
        { label: "Hủy đầu việc" },
      );
    if (action === "reedit-task")
      U.confirm(
        "Yêu cầu biên tập lại?",
        "Vô hiệu vòng duyệt và lịch cũ. BTV cần tạo phiên bản mới; Lãnh đạo cần đặt lịch mới.",
        (why) => {
          T.services.reedit(id, why);
          parent?.close();
        },
        { label: "Yêu cầu biên tập lại", danger: false },
      );
  }
  T.content = { taskCard, taskActions, handle, createVersion, versionDetail };
  T.views.content = { render, handle };
})();
