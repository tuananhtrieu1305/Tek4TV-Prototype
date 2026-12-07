"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    E = U.esc;
  const labels = {
    publishGraceSeconds: "Ân hạn xuất bản",
    publishReconcileSeconds: "Cửa sổ đối soát xuất bản",
    recallReconcileSeconds: "Cửa sổ đối soát thu hồi",
    initialBackoffSeconds: "Khoảng chờ ban đầu",
    maxBackoffSeconds: "Khoảng chờ tối đa",
    maxPublishRetries: "Retry xuất bản tối đa",
    maxRecallRetries: "Retry thu hồi tối đa",
  };
  const tab = () => T.app.filters.channels?.tab || "channels";
  const tabs = () =>
    `<div class="view-tabs">${[
      ["channels", "Kênh & loại hình"],
      ["accounts", "Tài khoản kênh"],
      ["system", "Cấu hình hệ thống"],
    ]
      .map(
        ([id, name]) =>
          `<button type="button" class="tab ${tab() === id ? "active" : ""}" data-action="settings-tab" data-value="${id}">${name}</button>`,
      )
      .join("")}</div>`;
  function render() {
    T.assert(S.user().role === "admin", "Chỉ Admin được quản lý cấu hình.");
    const s = S.get(),
      config = s.config;
    return (
      U.pageHeading(
        "Cài đặt kênh xuất bản",
        "Quản lý kênh, tài khoản và tham số vận hành.",
      ) +
      tabs() +
      (tab() === "accounts"
        ? accountsView(s)
        : `<section class="content-panel panel-padding"><h2>Tham số vận hành</h2><p class="hint section-space">Thay đổi chỉ áp dụng cho lịch và yêu cầu mới. Thời gian được lưu theo giây.</p><form id="system-config-form" class="form-grid">${Object.entries(
            labels,
          )
            .map(
              ([key, name]) =>
                `<label class="field">${name} (${key.includes("Retries") ? "lần" : "giây"})<input type="number" step="1" min="${key.includes("Retries") || key === "publishGraceSeconds" ? 0 : 1}" name="${key}" value="${config[key]}" required></label>`,
            )
            .join(
              "",
            )}<label class="field full">Lý do thay đổi<textarea name="reason" required></textarea></label><div class="row full">${U.btn("Khôi phục mặc định", "config-defaults")}${U.btn("Lưu cấu hình", "config-save", "primary", "save")}</div></form></section>`)
    );
  }
  const connection = (a) =>
    !a.valid
      ? "Chưa kết nối"
      : a.tokenExpiresAt && Date.parse(a.tokenExpiresAt) <= S.now()
        ? "Hết hạn · Cần kết nối lại"
        : "Đã kết nối";
  function accountsView(s) {
    const channelId = T.app.filters.channels?.accountChannel ?? "web";
    return `<section class="content-panel"><div class="panel-heading" style="flex-wrap:wrap"><h2 style="min-inline-size:160px">Tài khoản xuất bản</h2><span class="spacer"></span>${U.btn("Kết nối tài khoản", "account-new", "primary", "plus")}</div><div class="panel-toolbar"><label class="field">Kênh xuất bản<select data-filter="accountChannel">${U.options(s.channels, channelId, "Chọn kênh")}</select></label></div>${U.table(
      "Tài khoản của kênh",
      ["Tài khoản", "Kết nối API", "Sử dụng", "Hạn kết nối", "Thao tác"],
      U.newestFirst(
        s.accounts.filter((a) => !channelId || a.channelId === channelId),
      )
        .map(
          (a) =>
            `<tr><td><strong>${E(a.name)}</strong><div class="table-subtitle">${E(a.externalAccountId || a.id)}</div></td><td>${connection(a)}${a.connectionCheck ? `<div class="hint">${E(a.connectionCheck.message)}</div>` : ""}</td><td><button type="button" role="switch" class="switch" aria-label="${a.enabled === false ? "Bật" : "Tắt"} tài khoản ${E(a.name)}" aria-checked="${a.enabled !== false}" data-action="account-toggle" data-id="${a.id}"></button><span class="small">${a.enabled === false ? "Đang tắt" : "Đang bật"}</span></td><td>${a.tokenExpiresAt ? U.date(a.tokenExpiresAt) : "Không giới hạn"}</td><td><div class="row wrap">${U.btn(a.valid ? "Kết nối lại" : "Kết nối API", "account-edit", "sm", "", `data-id="${a.id}"`)}${a.valid || a.credentialRef ? U.btn("Ngắt kết nối", "account-disconnect", "sm danger", "", `data-id="${a.id}"`) : ""}${U.btn("Kiểm tra kết nối", "account-check", "sm", "", `data-id="${a.id}"`)}</div></td></tr>`,
        )
        .join(""),
    )}</section>`;
  }
  function accountForm(id) {
    const a = S.get().accounts.find((a) => a.id === id),
      data = a || {
        name: "",
        channelId: T.app.filters.channels?.accountChannel || "web",
        externalAccountId: "",
        enabled: true,
      };
    const d = U.dialog(
      a ? "Kết nối lại API" : "Kết nối tài khoản mới",
      `<form><div class="form-grid"><label class="field">Tên tài khoản<input name="name" value="${E(data.name)}" required></label><label class="field">Kênh<select name="channelId" ${a ? "disabled" : ""}>${U.options(S.get().channels, data.channelId, "Chọn kênh")}</select></label><label class="field">Định danh tài khoản đích<input name="externalAccountId" value="${E(data.externalAccountId || data.id || "")}" ${a ? "readonly" : ""} required></label><label class="field">Tài khoản được nền tảng xác thực<input name="authenticatedAccountId" value="${E(data.externalAccountId || data.id || "")}" required></label><label class="field">Mã xác thực thử nghiệm<input name="authorizationCode" autocomplete="off" required aria-describedby="account-auth-help"></label><label class="field">Hạn kết nối<input name="expires" type="datetime-local" value="${data.tokenExpiresAt ? U.inputDate(data.tokenExpiresAt) : ""}"></label><label class="check-label full"><input name="grantPublish" type="checkbox">Cấp quyền API xuất bản cho Tek4TV</label><label class="field full">Lý do<textarea name="reason" required></textarea></label></div></form><p id="account-auth-help" class="hint section-space">Demo xác thực: nhập mã <strong>tek4tv-demo</strong>, chọn đúng định danh tài khoản và cấp quyền API. Không nhập mật khẩu hoặc token thật. Kết nối tài khoản không thay đổi cấu hình khả dụng của kênh.</p>`,
      U.btn("Hủy", "cancel-dialog") +
        U.btn("Xác thực & kết nối", "account-confirm", "primary"),
    );
    d.querySelector("form").addEventListener("submit", (e) =>
      e.preventDefault(),
    );
    d.querySelector('[data-action="account-confirm"]').onclick = () => {
      try {
        const form = d.querySelector("form");
        if (!form.reportValidity()) return;
        const el = (n) => form.elements.namedItem(n);
        const channelId = a ? a.channelId : el("channelId").value;
        T.services.saveAccount(
          {
            ...data,
            name: el("name").value,
            channelId,
            externalAccountId: el("externalAccountId").value,
            authenticatedAccountId: el("authenticatedAccountId").value,
            authorizationCode: el("authorizationCode").value,
            grantPublish: el("grantPublish").checked,
            tokenExpiresAt: el("expires").value
              ? U.utc(el("expires").value)
              : null,
          },
          el("reason").value,
        );
        d.close();
        T.app.setFilter("accountChannel", channelId);
        U.toast("Đã xác thực và kết nối tài khoản.");
      } catch (error) {
        U.error(d, error);
      }
    };
  }
  function handle(action, b) {
    if (
      ![
        "settings-tab",
        "account-new",
        "account-edit",
        "account-toggle",
        "account-disconnect",
        "account-check",
        "config-defaults",
        "config-save",
      ].includes(action)
    )
      return false;
    if (action === "settings-tab") T.app.setFilter("tab", b.dataset.value);
    if (
      ["account-toggle", "account-disconnect", "account-check"].includes(action)
    ) {
      const a = S.get().accounts.find((a) => a.id === b.dataset.id);
      T.assert(a, "Không tìm thấy tài khoản.");
      const operation =
        action === "account-toggle"
          ? a.enabled === false
            ? "enable"
            : "disable"
          : action === "account-check"
            ? "check"
            : "disconnect";
      if (operation === "check")
        U.toast(
          T.services.accountAction(
            a.id,
            operation,
            a.revision || 1,
            "Admin kiểm tra kết nối API",
          ),
        );
      else
        U.confirm(
          operation === "disconnect"
            ? "Ngắt kết nối API?"
            : "Thay đổi trạng thái sử dụng?",
          operation === "disconnect"
            ? "Vô hiệu hóa xác thực tại Tek4TV, chặn gửi mới và đánh giá lại các đầu việc liên quan. Tài khoản và lịch sử được giữ lại."
            : "Trạng thái kết nối API được giữ nguyên. Các đầu việc liên quan sẽ được đánh giá lại.",
          (why) =>
            U.toast(
              T.services.accountAction(a.id, operation, a.revision || 1, why),
            ),
        );
    }
    if (action === "account-new" || action === "account-edit")
      accountForm(b.dataset.id);
    if (action === "config-defaults")
      for (const key of Object.keys(labels))
        document.querySelector(`#system-config-form [name="${key}"]`).value =
          T.defaultConfig[key];
    if (action === "config-save") {
      const form = document.querySelector("#system-config-form");
      if (!form.reportValidity()) return true;
      const data = { revision: S.get().config.revision };
      for (const key of Object.keys(labels))
        data[key] = Number(form.elements.namedItem(key).value);
      const why = form.elements.namedItem("reason").value;
      U.confirm(
        "Lưu cấu hình hệ thống?",
        "Áp dụng cho các nghiệp vụ phát sinh mới.",
        () => T.services.saveSystemConfig(data, why),
        { needsReason: false, danger: false, label: "Lưu cấu hình" },
      );
    }
    return true;
  }
  T.settings = { tab, tabs, render, handle };
})();
