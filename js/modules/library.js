"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    P = T.permissions,
    E = U.esc;
  function templatesRender() {
    const s = S.get(),
      u = S.user(),
      f = T.app.filters.templates || {};
    T.assert(P.viewTemplates(u), "Không có quyền truy cập kho Template.");
    const list = s.templates.filter(
        (t) =>
          U.match(t.name + " " + t.description, f.q) &&
          (!f.channel || t.channelId === f.channel) &&
          (!f.type || t.typeId === f.type) &&
          (!f.status || t.status === f.status),
      ),
      pg = U.paginate(U.newestFirst(list), f.page || 1, 6);
    return (
      U.pageHeading(
        "Kho Template",
        "Quản lý các mẫu thiết kế dùng chung của tòa soạn.",
        P.manageTemplates(u)
          ? U.btn("Tạo Template", "new-template", "primary", "plus")
          : "",
      ) +
      `<section class="content-panel"><div class="panel-heading"><h2>Template của tòa soạn</h2><span class="count">${list.length}</span></div><div class="panel-toolbar">${U.search(f.q, "Tìm tên hoặc mô tả Template…")}${U.filterSelect("Tất cả kênh", "channel", s.channels, f.channel)}${U.filterSelect(
        "Tất cả loại hình",
        "type",
        s.channels
          .filter((c) => !f.channel || c.id === f.channel)
          .flatMap((c) => c.types.map((t) => [t.id, c.name + " · " + t.name])),
        f.type,
      )}${U.filterSelect("Trạng thái sử dụng", "status", Object.entries(T.C.template), f.status)}</div><div class="panel-padding" style="padding-top:0">${list.length ? `<div class="card-grid">${pg.items.map((t) => `<article class="card"><button type="button" class="design-thumbnail" style="width:100%;display:block" data-action="view-template" data-id="${t.id}" aria-label="Xem Template ${E(t.name)}"><img src="${T.editor.assetImage(t.design)}" alt="Minh họa bố cục ${E(t.name)}"><span class="thumb-title">${E(t.design.title || t.name)}</span></button><div class="tile-meta"><div class="row" style="margin-bottom:12px">${U.channel(t.channelId)}<span class="small muted">${E(U.type(t.typeId)?.name)}</span><span class="spacer"></span>${U.badge("template", t.status)}</div><h3>${E(t.name)}</h3><p class="line-clamp">${E(t.description)}</p><p style="margin-top:12px">${t.usedEver ? "Đã từng sử dụng" : "Chưa từng sử dụng"} · ${U.date(t.updatedAt, false)}</p></div><div class="tile-actions">${U.btn("Xem chi tiết", "view-template", "sm", "eye", `data-id="${t.id}"`)}${P.manageTemplates(u) ? U.iconBtn("Chỉnh sửa Template", "edit-template", "edit", `data-id="${t.id}"`) + U.iconBtn("Sao chép Template", "copy-template", "copy", `data-id="${t.id}"`) : ""}</div></article>`).join("")}</div>` : U.empty()}</div>${pg.footer}</section>`
    );
  }
  function templateDetail(id) {
    const s = S.get(),
      tpl = s.templates.find((t) => t.id === id);
    T.assert(P.viewTemplates(S.user()) && tpl, "Không có quyền xem Template.");
    const manager = P.manageTemplates(S.user());
    const d = U.dialog(
      tpl.name,
      `<div class="row wrap">${U.channel(tpl.channelId, true)}<span class="small muted">${E(U.type(tpl.typeId)?.name)}</span><span class="spacer"></span>${U.badge("template", tpl.status)}</div><p class="section-space small">${E(tpl.description)}</p><dl class="detail-grid section-space"><div><dt>Mã Template</dt><dd>${E(tpl.id)}</dd></div><div><dt>Lịch sử sử dụng</dt><dd>${tpl.usedEver ? "Đã từng được sử dụng · Không thể xóa" : "Chưa từng sử dụng"}</dd></div><div><dt>Người tạo</dt><dd>${E(U.person(tpl.createdBy)?.name)}</dd></div><div><dt>Cập nhật gần nhất</dt><dd>${U.date(tpl.updatedAt)}</dd></div></dl><div class="detail-section"><h2>Bản xem trước</h2>${T.editor.preview(tpl.design)}</div>`,
      U.btn("Đóng", "cancel-dialog") +
        (manager
          ? U.btn("Sao chép", "tpl-copy", "", "copy") +
            U.btn("Chỉnh sửa", "tpl-edit", "primary", "edit") +
            U.btn(
              tpl.status === "active" ? "Ngừng sử dụng" : "Kích hoạt lại",
              "tpl-toggle",
              tpl.status === "active" ? "danger" : "soft",
            ) +
            (!tpl.usedEver ? U.btn("Xóa", "tpl-delete", "danger", "trash") : "")
          : ""),
      "wide",
    );
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      const a = b.dataset.action;
      try {
        if (a === "tpl-edit") {
          d.close();
          templateForm(id);
        }
        if (a === "tpl-copy") {
          d.close();
          templateForm(null, id);
        }
        if (a === "tpl-toggle" || a === "tpl-delete")
          U.confirm(
            a === "tpl-delete"
              ? "Xóa Template?"
              : tpl.status === "active"
                ? "Ngừng sử dụng Template?"
                : "Kích hoạt lại Template?",
            a === "tpl-delete"
              ? "Chỉ xóa mẫu chưa từng sử dụng."
              : "Các phiên bản đã tạo từ Template vẫn được giữ nguyên.",
            () => {
              T.services.templateAction(
                id,
                a === "tpl-delete"
                  ? "delete"
                  : tpl.status === "active"
                    ? "inactive"
                    : "active",
              );
              d.close();
            },
            { needsReason: false, label: "Xác nhận" },
          );
      } catch (err) {
        U.error(d, err);
      }
    });
  }
  function templateForm(id = null, copyId = null) {
    const s = S.get(),
      tpl = s.templates.find((t) => t.id === id),
      copy = s.templates.find((t) => t.id === copyId);
    T.assert(
      P.manageTemplates(S.user()),
      "Bạn chưa được cấp quyền quản lý Template.",
    );
    const input = tpl
      ? T.clone(tpl)
      : {
          name: copy ? copy.name + " · Bản sao" : "",
          description: copy?.description || "",
          channelId: copy?.channelId || "web",
          typeId: copy?.typeId || "web-article",
        };
    const d = U.dialog(
      tpl ? "Chỉnh sửa thông tin Template" : "Tạo Template",
      `<form><div class="form-grid"><label class="field full">Tên Template <span class="required">*</span><input name="name" value="${E(input.name)}" required maxlength="200" autofocus></label><label class="field">Kênh xuất bản<select name="channelId" ${tpl ? "disabled" : ""}>${U.options(
        s.channels.filter(
          (c) => (c.enabled && c.api) || c.id === input.channelId,
        ),
        input.channelId,
        "Chọn kênh",
      )}</select></label><label class="field">Loại hình xuất bản<select name="typeId" ${tpl ? "disabled" : ""}></select></label><label class="field full">Mô tả<textarea name="description">${E(input.description)}</textarea></label>${
        !tpl
          ? `<label class="field full">Phương thức tạo<select name="method">${U.options(
              [
                ["blank", "Tạo từ đầu"],
                ["import", "Nhập Template có sẵn"],
                ["copy", "Sao chép Template"],
              ],
              copy ? "copy" : "blank",
              "Chọn phương thức",
            )}</select></label><label class="field full" id="template-source">Template nguồn<select name="source"></select></label><label class="field full import-file" id="template-import">Chọn Template JSON<input name="import-file" type="file" accept=".json,application/json"><span class="hint">Định dạng tek4-template-v1, dữ liệu tương thích với Editor.</span></label>`
          : ""
      }</div></form>`,
      U.btn("Quay lại", "cancel-dialog") +
        U.btn("Tiếp tục vào Editor", "open-template-editor", "primary", "edit"),
    );
    const form = d.querySelector("form"),
      el = (n) => form.elements.namedItem(n);
    let imported = null;
    const sources = () => {
      if (tpl) return;
      const method = el("method").value;
      d.querySelector("#template-source").hidden = method !== "copy";
      d.querySelector("#template-import").hidden = method !== "import";
      el("source").innerHTML = U.options(
        s.templates.filter((t) => t.typeId === el("typeId").value),
        copyId,
        "Chọn Template nguồn",
      );
    };
    const types = () => {
      const c = s.channels.find((c) => c.id === el("channelId").value);
      el("typeId").innerHTML = U.options(
        c?.types.filter((t) => (t.enabled && t.api) || t.id === input.typeId) ||
          [],
        input.typeId,
        "Chọn loại hình",
      );
      if (!el("typeId").value)
        el("typeId").value = c?.types.find((t) => t.enabled && t.api)?.id || "";
      sources();
    };
    types();
    form.onsubmit = (e) => e.preventDefault();
    form.onchange = async (e) => {
      if (e.target.name === "channelId") {
        input.typeId = "";
        types();
      } else if (e.target.name === "import-file") {
        try {
          const file = e.target.files[0];
          T.assert(
            file && file.size < 1000000,
            "Tệp JSON quá lớn hoặc chưa được chọn.",
          );
          const parsed = JSON.parse(await file.text());
          T.assert(
            parsed.schema === "tek4-template-v1" &&
              parsed.typeId === el("typeId").value,
            "Schema hoặc loại hình Template không tương thích.",
          );
          T.services.validateDesign(parsed.design);
          T.assert(
            parsed.design.assetIds.every((id) =>
              s.assets.some((a) => a.id === id),
            ),
            "Template tham chiếu tài nguyên không tồn tại.",
          );
          imported = parsed;
          U.toast("Đã kiểm tra Template nhập.");
        } catch (error) {
          imported = null;
          U.error(d, error);
        }
      } else if (["method", "typeId"].includes(e.target.name)) sources();
    };
    d.querySelector('[data-action="open-template-editor"]').onclick = () => {
      try {
        if (!form.reportValidity()) return;
        const channelId = el("channelId").value,
          typeId = el("typeId").value,
          type = U.type(typeId);
        T.assert(type, "Chọn loại hình hợp lệ.");
        let design = tpl?.design;
        if (!tpl) {
          const method = el("method").value;
          if (method === "import") {
            T.assert(
              imported && imported.typeId === typeId,
              "Cần nhập Template tương thích.",
            );
            design = imported.design;
          } else if (method === "copy") {
            const source = s.templates.find((t) => t.id === el("source").value);
            T.assert(
              source && source.typeId === typeId,
              "Cần chọn Template nguồn tương thích.",
            );
            design = source.design;
          } else design = T.blankDesign(type.group, "", type.id);
        }
        const payload = {
          ...input,
          name: el("name").value,
          description: el("description").value,
          channelId,
          typeId,
          design: T.clone(design),
        };
        d.close();
        T.editor.open("template", payload);
      } catch (error) {
        U.error(d, error);
      }
    };
  }
  function channelsRender() {
    if (T.settings && T.settings.tab() !== "channels")
      return T.settings.render();
    T.assert(S.user().role === "admin", "Chỉ Admin được truy cập.");
    const s = S.get(),
      expanded = new Set(
        [...document.querySelectorAll(".channel-settings[open]")].map(
          (el) => el.dataset.channel,
        ),
      );
    return (
      U.pageHeading(
        "Cài đặt kênh xuất bản",
        "Quản lý khả dụng của kênh và loại hình theo điều kiện tích hợp API.",
      ) +
      (T.settings?.tabs() || "") +
      U.notice(
        "Tắt kênh chỉ chặn các yêu cầu xuất bản mới. Dữ liệu, bản duyệt và cấu hình riêng của từng loại hình được giữ nguyên.",
      ) +
      `<section class="content-panel section-space channel-settings-list" aria-labelledby="channels-heading"><div class="panel-heading"><h2 id="channels-heading">Danh sách kênh xuất bản</h2><span class="count">${s.channels.length} kênh</span></div>${s.channels.map((c) => `<details class="monitor-plan channel-settings" data-channel="${c.id}" ${expanded.has(c.id) ? "open" : ""}><summary>${U.icon("chevron")}${U.channel(c.id)}<div class="channel-settings-name"><strong>${E(c.name)}</strong><div class="status-summary">${c.types.length} loại hình · ${c.types.filter((t) => t.enabled && t.api).length} loại hình được bật</div><div class="capability">${c.api ? "Đáp ứng tích hợp API" : E(c.reason)}</div></div><span class="spacer"></span><span class="badge ${!c.api ? "" : c.enabled ? "green" : ""}">${!c.api ? "Chưa tích hợp API" : c.enabled ? "Đang bật" : "Đang tắt"}</span></summary><div class="channel-settings-control"><div><strong class="small">Trạng thái kênh ${E(c.name)}</strong><p class="capability">${c.api ? "Bật hoặc tắt khả dụng của toàn bộ kênh" : E(c.reason)}</p></div><span class="spacer"></span><button type="button" role="switch" class="switch" aria-checked="${c.enabled}" aria-label="${c.enabled ? "Tắt" : "Bật"} kênh ${E(c.name)}" data-action="toggle-channel" data-channel="${c.id}" ${!c.api ? "disabled" : ""}></button></div>${U.table("Loại hình của kênh " + c.name, ["Loại hình", "Khả dụng", "Tích hợp API", "Bật / Tắt"], c.types.map((t) => `<tr><td><strong class="small">${E(t.name)}</strong></td><td class="small">${!t.api ? E(t.reason) : !c.enabled ? "Không khả dụng do kênh đang tắt" : t.enabled ? "Đang khả dụng" : "Đang tắt"}</td><td><span class="capability">Xuất bản: ${t.supportsPublish ? "Có" : "Chưa có"} · Thu hồi: ${t.supportsRecall ? "Có" : "Chưa có"}<br>Đối soát: ${t.supportsStatusQuery ? "Có" : "Chưa có"} · Webhook: ${t.supportsWebhook ? "Có" : "Chưa có"}</span></td><td><button type="button" role="switch" class="switch" aria-checked="${t.enabled}" aria-label="${t.enabled ? "Tắt" : "Bật"} ${E(c.name + " " + t.name)}" data-action="toggle-type" data-channel="${c.id}" data-type="${t.id}" ${!t.api || !c.enabled ? "disabled" : ""}></button></td></tr>`).join(""))}</details>`).join("")}</section>`
    );
  }
  function channelsHandle(action, b) {
    if (T.settings?.handle(action, b)) return;
    if (!["toggle-channel", "toggle-type"].includes(action)) return;
    const c = S.get().channels.find((c) => c.id === b.dataset.channel),
      target =
        action === "toggle-type"
          ? c.types.find((t) => t.id === b.dataset.type)
          : c,
      enabled = !target.enabled;
    U.confirm(
      `${enabled ? "Bật" : "Tắt"} ${target.name}?`,
      enabled
        ? "Đánh giá lại đầu việc và lịch tương lai. Lịch quá hạn không được đăng bù."
        : "Các đầu việc chưa gửi API sẽ được đánh giá lại; yêu cầu đã gửi tiếp tục được đối soát.",
      () =>
        T.services.toggleChannel(
          c.id,
          action === "toggle-type" ? target.id : null,
          enabled,
        ),
      {
        needsReason: false,
        danger: !enabled,
        label: enabled ? "Bật cấu hình" : "Tắt cấu hình",
      },
    );
  }
  function logsData() {
    const s = S.get(),
      f = T.app.filters.logs || {},
      u = S.user();
    return U.newestFirst(
      s.logs.filter(
        (l) =>
          P.viewLog(u, l, s) &&
          U.match(
            l.event +
              " " +
              (l.reason || "") +
              " " +
              (l.taskId || "") +
              " " +
              (l.planId || "") +
              " " +
              (s.contents.find((c) => c.id === l.contentId)?.title || ""),
            f.q,
          ) &&
          (!f.source || l.contentId === f.source) &&
          (!f.contentType ||
            s.contents.find((c) => c.id === l.contentId)?.type ===
              f.contentType) &&
          (!f.plan || l.planId === f.plan) &&
          (!f.task || l.taskId === f.task) &&
          (!f.channel || l.channelId === f.channel) &&
          (!f.event || l.event === f.event) &&
          (!f.from || l.time >= U.utc(f.from + "T00:00")) &&
          (!f.to || l.time <= U.utc(f.to + "T23:59")),
      ),
      (log) => log.time,
    );
  }
  function logsRender() {
    const s = S.get(),
      u = S.user(),
      f = T.app.filters.logs || {},
      logs = logsData(),
      pg = U.paginate(logs, f.page || 1, 12),
      plans = s.plans.filter(
        (p) => P.viewPlan(u, p, s) && (!f.source || p.contentId === f.source),
      ),
      tasks = s.tasks.filter(
        (t) =>
          P.viewTask(u, t, s) &&
          (!f.plan || t.planId === f.plan) &&
          (!f.channel || t.channelId === f.channel),
      ),
      sourceIds = new Set(
        s.logs.filter((l) => P.viewLog(u, l, s)).map((l) => l.contentId),
      );
    const fld = (label, key, items) =>
      `<label class="field">${label}<select data-filter="${key}">${U.options(items, f[key])}</select></label>`;
    return (
      U.pageHeading(
        "Nhật ký xuất bản",
        "Tra cứu lịch sử nội dung, quyết định kiểm duyệt và các lần thực thi.",
        P.exportLogs(u)
          ? U.btn("Xuất nhật ký", "export-logs", "", "download")
          : "",
      ) +
      `<div class="audit-context">${fld(
        "Nội dung gốc",
        "source",
        s.contents
          .filter((c) => sourceIds.has(c.id))
          .map((c) => [c.id, c.type + " · " + c.title]),
      )}${fld("Kế hoạch", "plan", plans)}${fld("Kênh xuất bản", "channel", s.channels)}${fld(
        "Đầu việc",
        "task",
        tasks.map((t) => [t.id, t.id + " · " + U.type(t.typeId)?.name]),
      )}</div><section class="content-panel"><div class="panel-heading"><h2>Timeline sự kiện</h2><span class="count">${logs.length}</span><span class="spacer"></span><span class="small muted">Mới nhất trước</span></div><div class="panel-toolbar">${U.search(f.q, "Tìm sự kiện, nội dung, kế hoạch…")}${U.filterSelect(
        "Loại sự kiện",
        "event",
        [
          ...new Set(
            s.logs.filter((l) => P.viewLog(u, l, s)).map((l) => l.event),
          ),
        ].map((e) => [e, e]),
        f.event,
      )}${U.btn("Bộ lọc", "advanced-filters", "", "filter")}${U.btn("Xóa bộ lọc", "clear-filters", "ghost")}</div><div class="advanced-filters ${f.advanced ? "open" : ""}">${fld(
        "Loại nội dung",
        "contentType",
        ["Tin", "Bài", "Chương trình", "Chiến dịch"].map((v) => [v, v]),
      )}<label class="field">Từ ngày<input type="date" data-filter="from" value="${E(f.from)}"></label><label class="field">Đến ngày<input type="date" data-filter="to" value="${E(f.to)}"></label></div><div class="panel-padding">${logs.length ? `<ol class="audit-timeline">${pg.items.map((l) => `<li class="audit-event"><div class="row"><h3>${E(l.event)}</h3><span class="spacer"></span><span class="audit-time">${U.date(l.time)}</span></div><p>${l.actorType === "system" ? "Hệ thống" : E(U.person(l.actorId)?.name || l.actorId)}${l.planId ? " · " + E(s.plans.find((p) => p.id === l.planId)?.name || l.planId) : ""}${l.taskId ? " · " + E(l.taskId) : ""}</p>${l.reason ? `<p class="pre-wrap">${E(l.reason)}</p>` : ""}<button class="text-link small" data-action="log-detail" data-id="${l.id}">Xem chi tiết sự kiện</button></li>`).join("")}</ol>` : U.empty("Chưa có nhật ký phù hợp", "Các thao tác nghiệp vụ sẽ được ghi nhận tự động.")}</div>${pg.footer}</section>`
    );
  }
  function logsHandle(action, b) {
    if (action === "log-detail") {
      const s = S.get(),
        l = s.logs.find((l) => l.id === b.dataset.id);
      T.assert(l && P.viewLog(S.user(), l, s), "Không có quyền xem sự kiện.");
      const fields = [
        ["Sự kiện", l.event],
        ["Thời gian", U.date(l.time)],
        [
          "Tác nhân",
          l.actorType === "system" ? "Hệ thống" : U.person(l.actorId)?.name,
        ],
        ["Nội dung gốc", l.contentId],
        ["Kế hoạch", l.planId],
        ["Đầu việc", l.taskId],
        [
          "Kênh / Loại hình",
          [l.channelId, l.typeId].filter(Boolean).join(" / "),
        ],
        [
          "Phiên bản / Vòng duyệt",
          [l.versionId, l.roundId].filter(Boolean).join(" / "),
        ],
        [
          "Lần xuất bản / Thu hồi",
          [l.executionId, l.recallId].filter(Boolean).join(" / "),
        ],
        ["Kết quả", l.result],
      ];
      U.dialog(
        "Chi tiết sự kiện",
        `<dl class="detail-grid">${fields.map(([k, v]) => `<div><dt>${k}</dt><dd>${E(v || "Không liên quan")}</dd></div>`).join("")}</dl><h2 class="section-space">Trước thay đổi</h2><pre class="event-json">${E(JSON.stringify(l.before, null, 2))}</pre><h2 class="section-space">Sau thay đổi</h2><pre class="event-json">${E(JSON.stringify(l.after, null, 2))}</pre>${l.reason ? `<div class="review-reason">${E(l.reason)}</div>` : ""}`,
        U.btn("Đóng", "cancel-dialog"),
      );
    }
    if (action === "export-logs") {
      T.assert(P.exportLogs(S.user()), "Bạn không có quyền xuất nhật ký.");
      const cell = (v) => {
        let str = String(v ?? "");
        if (/^[=+@\-\t\r]/.test(str)) str = "'" + str;
        return '"' + str.replace(/"/g, '""') + '"';
      };
      const rows = [
        [
          "Thời gian",
          "Sự kiện",
          "Tác nhân",
          "Nội dung",
          "Kế hoạch",
          "Đầu việc",
          "Phiên bản",
          "Vòng duyệt",
          "Lần xuất bản",
          "Lần thu hồi",
          "Trước",
          "Sau",
          "Lý do",
          "Kết quả",
        ],
        ...logsData().map((l) => [
          l.time,
          l.event,
          l.actorType === "system" ? "Hệ thống" : U.person(l.actorId)?.name,
          l.contentId,
          l.planId,
          l.taskId,
          l.versionId,
          l.roundId,
          l.executionId,
          l.recallId,
          JSON.stringify(l.before),
          JSON.stringify(l.after),
          l.reason,
          l.result,
        ]),
      ];
      U.download(
        "Tek4TV-Nhat-ky.csv",
        "\ufeff" + rows.map((row) => row.map(cell).join(",")).join("\r\n"),
        "text/csv;charset=utf-8",
      );
      U.toast("Đã xuất nhật ký theo bộ lọc và phạm vi truy cập.");
    }
  }
  T.templates = { form: templateForm, detail: templateDetail };
  T.views.templates = {
    render: templatesRender,
    handle(action, b) {
      if (action === "new-template") templateForm();
      if (action === "view-template") templateDetail(b.dataset.id);
      if (action === "edit-template") templateForm(b.dataset.id);
      if (action === "copy-template") templateForm(null, b.dataset.id);
    },
  };
  T.views.channels = { render: channelsRender, handle: channelsHandle };
  T.views.logs = { render: logsRender, handle: logsHandle };
})();
