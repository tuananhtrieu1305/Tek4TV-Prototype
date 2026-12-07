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
        ? `<section class="content-panel"><div class="panel-heading"><h2>Tài khoản xuất bản</h2><span class="spacer"></span>${U.btn("Kết nối tài khoản", "account-new", "primary", "plus")}</div>${U.table(
            "Tài khoản kênh",
            ["Tài khoản", "Kênh", "Kết nối", "Hạn kết nối", ""],
            U.newestFirst(s.accounts)
              .map(
                (a) =>
                  `<tr><td><strong>${E(a.name)}</strong><div class="table-subtitle">${E(a.externalAccountId || a.id)}</div></td><td>${U.channel(a.channelId, true)}</td><td>${a.enabled === false ? "Đang tắt" : a.valid && (!a.tokenExpiresAt || Date.parse(a.tokenExpiresAt) > S.now()) ? "Đã kết nối" : "Cần kết nối lại"}</td><td>${a.tokenExpiresAt ? U.date(a.tokenExpiresAt) : "Không giới hạn"}</td><td>${U.btn("Kết nối / gia hạn", "account-edit", "sm", "edit", `data-id="${a.id}"`)}</td></tr>`,
              )
              .join(""),
          )}</section>`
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
  function accountForm(id) {
    const a = S.get().accounts.find((a) => a.id === id),
      data = a || {
        name: "",
        channelId: "web",
        externalAccountId: "",
        enabled: true,
      };
    const d = U.dialog(
      a ? "Kết nối / gia hạn tài khoản" : "Kết nối tài khoản mới",
      `<form><div class="form-grid"><label class="field">Tên hiển thị<input name="name" value="${E(data.name)}" required></label><label class="field">Định danh nền tảng<input name="externalAccountId" value="${E(data.externalAccountId || data.id || "")}" required></label><label class="field">Kênh<select name="channelId" ${a ? "disabled" : ""}>${U.options(
        S.get().channels.filter((c) => c.api),
        data.channelId,
      )}</select></label><label class="field">Hạn kết nối<input name="expires" type="datetime-local" value="${data.tokenExpiresAt ? U.inputDate(data.tokenExpiresAt) : ""}"></label><label class="check-label"><input name="enabled" type="checkbox" ${data.enabled !== false ? "checked" : ""}>Bật tài khoản</label><label class="field full">Lý do<textarea name="reason" required></textarea></label></div></form><p class="hint section-space">Kết nối được mô phỏng qua tham chiếu bảo mật; không nhập hoặc lưu token thật trong demo.</p>`,
      U.btn("Quay lại", "cancel-dialog") +
        U.btn("Xác nhận kết nối", "account-confirm", "primary"),
    );
    d.querySelector('[name="externalAccountId"]').readOnly = !!a;
    d.querySelector('[data-action="account-confirm"]').onclick = () => {
      try {
        const form = d.querySelector("form");
        if (!form.reportValidity()) return;
        const el = (n) => form.elements.namedItem(n);
        T.services.saveAccount(
          {
            ...data,
            name: el("name").value,
            channelId: el("channelId").value,
            externalAccountId: el("externalAccountId").value,
            tokenExpiresAt: el("expires").value
              ? U.utc(el("expires").value)
              : null,
            enabled: el("enabled").checked,
          },
          el("reason").value,
        );
        d.close();
        U.toast("Đã cập nhật kết nối tài khoản.");
      } catch (e) {
        U.error(d, e);
      }
    };
  }
  function handle(action, b) {
    if (
      ![
        "settings-tab",
        "account-new",
        "account-edit",
        "config-defaults",
        "config-save",
      ].includes(action)
    )
      return false;
    if (action === "settings-tab") T.app.setFilter("tab", b.dataset.value);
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
