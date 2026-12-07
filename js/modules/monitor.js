"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    P = T.permissions,
    E = U.esc;
  function actions(t) {
    const s = S.get(),
      u = S.user(),
      p = s.plans.find((p) => p.id === t.planId),
      recall = s.recalls.filter((r) => r.taskId === t.id).at(-1);
    if (!P.ownPlan(u, p))
      return u.role === "leader" &&
        u.emergencyRecall &&
        !t.businessClosed &&
        p.status !== "cancelled" &&
        t.everPublished &&
        !recall
        ? U.btn(
            "Thu hồi khẩn cấp",
            "recall-publish",
            "danger sm",
            "",
            `data-id="${t.id}"`,
          )
        : "";
    if (t.businessClosed)
      return (
        U.notice(
          "Đã kết thúc nghiệp vụ có ngoại lệ: " +
            (t.exceptionReason || "Xem nhật ký"),
          "warning",
        ) +
        (["pending", "failed"].includes(t.publishStatus)
          ? U.btn(
              "Đối soát kết quả",
              "reconcile-publish",
              "sm",
              "refresh",
              `data-id="${t.id}"`,
            )
          : "") +
        (recall && ["pending", "failed"].includes(recall.status)
          ? U.btn(
              "Đối soát thu hồi",
              "reconcile-recall",
              "sm",
              "refresh",
              `data-id="${t.id}"`,
            )
          : "")
      );
    let out = t.needsIntervention
      ? U.notice("Cần can thiệp: chưa xác định kết quả API", "warning")
      : "";
    if (t.needsIntervention && !t.businessClosed && u.acceptExceptions)
      out += U.btn(
        "Chấp nhận ngoại lệ",
        "accept-task-exception",
        "danger sm",
        "",
        `data-id="${t.id}"`,
      );
    if (["pending", "failed"].includes(t.publishStatus))
      out += U.btn(
        "Đối soát kết quả",
        "reconcile-publish",
        "sm",
        "refresh",
        `data-id="${t.id}"`,
      );
    if (t.publishStatus === "failed" && P.active(p, t) && !t.everPublished) {
      const ex = s.executions.filter((e) => e.taskId === t.id).at(-1);
      if (["connection", "auth", "quota"].includes(ex?.errorCategory))
        out += U.btn(
          "Retry xuất bản",
          "retry-publish",
          "primary sm",
          "refresh",
          `data-id="${t.id}"`,
        );
      out +=
        U.btn(
          "Yêu cầu biên tập lại",
          "reedit-task",
          "sm",
          "",
          'data-id="' + t.id + '"',
        ) +
        U.btn(
          "Kết thúc xử lý",
          "close-failure",
          "danger sm",
          "",
          'data-id="' + t.id + '"',
        );
    }
    if (t.everPublished && p.status !== "cancelled") {
      if (!recall)
        out += U.btn(
          "Thu hồi nội dung",
          "recall-publish",
          "danger sm",
          "",
          'data-id="' + t.id + '"',
        );
      if (recall && ["pending", "failed"].includes(recall.status))
        out += U.btn(
          "Đối soát thu hồi",
          "reconcile-recall",
          "sm",
          "refresh",
          `data-id="${t.id}"`,
        );
      if (recall?.status === "failed")
        out += U.btn(
          "Thử lại thu hồi",
          "retry-recall",
          "danger sm",
          "refresh",
          `data-id="${t.id}"`,
        );
    }
    return out;
  }
  function render() {
    const s = S.get(),
      u = S.user(),
      f = T.app.filters.monitor || {},
      all = s.tasks.filter((t) => P.viewTask(u, t, s)),
      tasks = all.filter((t) => {
        const p = s.plans.find((p) => p.id === t.planId);
        return (
          U.match(
            t.id +
              " " +
              p.name +
              " " +
              s.contents.find((c) => c.id === p.contentId)?.title,
            f.q,
          ) &&
          (!f.channel || t.channelId === f.channel) &&
          (!f.status || t.publishStatus === f.status) &&
          (!f.plan || t.planId === f.plan) &&
          (!f.account || t.accountId === f.account) &&
          (!f.type || t.typeId === f.type)
        );
      }),
      plans = s.plans.filter((p) => tasks.some((t) => t.planId === p.id));
    const pg = U.paginate(U.newestFirst(plans), f.page || 1, 6);
    return (
      U.pageHeading(
        "Trạng thái xuất bản",
        "Theo dõi tiến độ, đối soát kết quả và xử lý từng lượt phát hành.",
      ) +
      `<section class="content-panel"><div class="panel-heading"><h2>Tiến độ theo kế hoạch</h2><span class="count">${tasks.length} đầu việc</span></div><div class="panel-toolbar">${U.search(f.q, "Tìm kế hoạch, nội dung hoặc đầu việc…")}${U.filterSelect("Tất cả kênh", "channel", s.channels, f.channel)}${U.filterSelect("Trạng thái xuất bản", "status", Object.entries(T.C.publish), f.status)}${U.btn("Bộ lọc", "advanced-filters", "", "filter")}</div><div class="advanced-filters ${f.advanced ? "open" : ""}"><label class="field">Kế hoạch<select data-filter="plan">${U.options(
        s.plans.filter((p) => P.viewPlan(u, p, s) && p.status !== "draft"),
        f.plan,
      )}</select></label><label class="field">Loại hình<select data-filter="type">${U.options(
        s.channels.flatMap((c) =>
          c.types.map((t) => [t.id, c.name + " · " + t.name]),
        ),
        f.type,
      )}</select></label><label class="field">Tài khoản đích<select data-filter="account">${U.options(s.accounts, f.account)}</select></label></div>${
        plans.length
          ? pg.items
              .map((p, i) => {
                const allTasks = all.filter((t) => t.planId === p.id),
                  counts = { published: 0, cancelled: 0, closed: 0, open: 0 };
                allTasks.forEach(
                  (t) =>
                    counts[
                      T.C.terminal.includes(t.publishStatus)
                        ? t.publishStatus
                        : "open"
                    ]++,
                );
                return `<details class="monitor-plan" ${i === 0 || f.status || f.q ? "open" : ""}><summary>${U.icon("chevron")}<div><strong class="table-title">${E(p.name)}</strong><div class="status-summary">${allTasks.length} đầu việc · ${counts.published} đã đăng · ${counts.open} chưa kết thúc · ${counts.cancelled} đã hủy · ${counts.closed} kết thúc thất bại</div></div><span class="spacer"></span>${U.badge("plan", p.status)}<div class="monitor-progress"><progress max="${allTasks.length || 1}" value="${allTasks.length - counts.open}" aria-label="Tiến độ kế hoạch"></progress><span class="small muted">${allTasks.length - counts.open}/${allTasks.length}</span></div></summary>${U.table(
                  "Đầu việc của " + p.name,
                  [
                    "Đầu việc / Kênh",
                    "Loại hình / Tài khoản",
                    "Nội dung",
                    "Xuất bản",
                    "Thu hồi",
                    "",
                  ],
                  U.newestFirst(tasks.filter((t) => t.planId === p.id))
                    .map((t) => {
                      const r = s.recalls
                        .filter((r) => r.taskId === t.id)
                        .at(-1);
                      return `<tr><td><div class="row">${U.channel(t.channelId)}<button class="text-link" data-action="view-task" data-id="${t.id}">${E(t.id)}</button></div></td><td><strong class="small">${E(U.type(t.typeId).name)}</strong><div class="table-subtitle">${E(s.accounts.find((a) => a.id === t.accountId)?.name)}</div></td><td>${U.badge("content", t.contentStatus)}</td><td>${U.badge("publish", t.publishStatus)}</td><td>${r ? U.badge("recall", r.status) : '<span class="muted small">Chưa thu hồi</span>'}</td><td>${U.iconBtn("Xem chi tiết và lịch sử", "view-task", "eye", `data-id="${t.id}"`)}</td></tr>`;
                    })
                    .join(""),
                )}</details>`;
              })
              .join("")
          : U.empty()
      }${pg.footer}</section>`
    );
  }
  const deadline = (e) =>
    e.reconcileDeadline
      ? `<div><dt>Hạn đối soát</dt><dd>${U.date(e.reconcileDeadline)}${e.needsIntervention ? '<br><span class="text-danger">Cần can thiệp · Đã dừng đối soát định kỳ</span>' : ""}</dd></div>`
      : "";
  const attempt = (e, kind) =>
    `<article class="attempt"><div class="attempt-head"><strong>Lần ${e.attemptNo}</strong><span class="mono muted">${E(e.id)}</span><span class="spacer"></span>${U.badge(kind === "recall" ? "recall" : "publish", e.status)}</div><div class="attempt-body"><dl class="detail-grid"><div><dt>Bắt đầu / Hoàn thành</dt><dd>${U.date(e.startedAt)}<br>${e.completedAt ? U.date(e.completedAt) : "Đang chờ kết quả"}</dd></div><div><dt>${kind === "recall" ? "Lần xuất bản tham chiếu" : "Vòng duyệt / Lần trước"}</dt><dd>${E(e.roundId || e.executionId || "—")}<br>${E(e.retryOf || "Lần đầu")}</dd></div>${e.postId ? `<div><dt>Mã bài đăng</dt><dd>${E(e.postId)}</dd></div><div><dt>URL bài đăng (mô phỏng)</dt><dd class="mono">${E(e.url)}</dd></div>` : ""}${e.errorCode ? `<div><dt>Mã lỗi / Phân loại</dt><dd>${E(e.errorCode)}<br>${E(T.C.errors[e.errorCategory] || "Lỗi thu hồi")}</dd></div>` : ""}${e.reason ? `<div><dt>Lý do</dt><dd>${E(e.reason)}</dd></div>` : ""}${deadline(e)}</dl>${e.message ? U.notice(e.message, e.status === "failed" ? "danger" : e.status === "pending" ? "warning" : "") : ""}${e.response ? `<details class="section-space"><summary class="small muted">Phản hồi API</summary><pre class="event-json">${E(JSON.stringify(e.response, null, 2))}</pre></details>` : ""}</div></article>`;
  function detail(id) {
    const s = S.get(),
      t = s.tasks.find((t) => t.id === id);
    T.assert(t && P.viewTask(S.user(), t, s), "Không có quyền xem đầu việc.");
    const p = s.plans.find((p) => p.id === t.planId),
      c = s.contents.find((c) => c.id === p.contentId),
      ex = U.newestFirst(
        s.executions.filter((e) => e.taskId === id),
        (e) => e.startedAt,
      ),
      re = s.recalls.filter((r) => r.taskId === id),
      recallHistory = U.newestFirst(re, (r) => r.startedAt),
      rounds = U.newestFirst(
        s.rounds.filter((r) => r.taskId === id),
        (r) => r.submittedAt,
      );
    const d = U.dialog(
      "Chi tiết đầu việc",
      `<div class="row"><span class="mono muted">${E(t.id)}</span><span class="spacer"></span>${U.channel(t.channelId, true)}</div><h2 class="section-space">${E(c.title)}</h2><p class="small">${E(p.name)}</p><div class="row wrap section-space">${U.badge("content", t.contentStatus)}${U.badge("publish", t.publishStatus)}${re.length ? U.badge("recall", re.at(-1).status) : ""}</div><div class="review-steps">${[
        ["waiting", "Tiếp nhận"],
        ["editing", "Biên tập"],
        ["review", "Kiểm duyệt"],
        ["approved", "Phát hành"],
      ]
        .map(
          ([code, label], i) =>
            `${i ? '<span class="review-line"></span>' : ""}<span class="review-step ${["waiting", "editing", "review", "approved"].indexOf(t.contentStatus) >= i ? "done" : ""}"><span class="step-circle">${i + 1}</span>${label}</span>`,
        )
        .join(
          "",
        )}</div><dl class="detail-grid"><div><dt>Loại hình / Tài khoản đích</dt><dd>${E(U.type(t.typeId)?.name)}<br>${E(s.accounts.find((a) => a.id === t.accountId)?.name)}</dd></div><div><dt>Lịch dự kiến</dt><dd>${U.date(t.schedule)}${t.needsNewSchedule ? '<br><span class="text-danger small">Cần đặt lịch mới</span>' : ""}</dd></div><div><dt>BTV chính</dt><dd>${E(U.person(t.primaryId)?.name)}</dd></div><div><dt>BTV phối hợp</dt><dd>${t.collaboratorIds.map((id) => E(U.person(id)?.name)).join(", ") || "Không có"}</dd></div><div><dt>Người kiểm duyệt</dt><dd>${E(U.person(p.reviewerId)?.name)}</dd></div><div><dt>Phiên bản hiện hành</dt><dd>${E(t.currentVersionId || "Chưa gắn phiên bản")}</dd></div><div class="full"><dt>Ghi chú chỉ đạo</dt><dd>${E(p.notes)}<br>${E(t.notes)}</dd></div></dl>${t.lastReason ? `<div class="review-reason">${E(t.lastReason)}</div>` : ""}${t.blockReason ? U.notice(t.blockReason, "warning") : ""}${t.cancelError ? U.notice(t.cancelError, "danger") : ""}${t.cancelRequested ? U.notice("Đã yêu cầu hủy. Không gửi yêu cầu xuất bản mới. " + (t.cancelReason || p.cancelReason || ""), "warning") : ""}<div class="row wrap section-space">${T.content.taskActions(t)}${T.calendar.scheduleActions(t)}${actions(t)}</div><div class="detail-section"><h2>Lịch sử kiểm duyệt</h2>${rounds.length ? rounds.map((r) => `<article class="attempt"><div class="attempt-head"><strong>Vòng ${r.number}</strong><span>${E(r.versionId)}</span><span class="spacer"></span><span class="badge ${r.valid ? "blue" : ""}">${!r.valid ? "Đã vô hiệu" : r.decision === "approved" ? "Đã phê duyệt" : r.decision === "changes" ? "Yêu cầu chỉnh sửa" : "Chờ duyệt"}</span></div><div class="attempt-body"><p>${E(U.person(r.reviewerId)?.name)} · Gửi ${U.date(r.submittedAt)}${r.decidedAt ? " · Quyết định " + U.date(r.decidedAt) : ""}</p>${r.reason ? `<p class="pre-wrap section-space">${E(r.reason)}</p>` : ""}${r.snapshot ? U.btn("Xem bản chốt", "snapshot-preview", "sm", "eye", `data-round="${r.id}"`) : ""}</div></article>`).join("") : '<p class="small">Chưa có vòng kiểm duyệt.</p>'}</div><div class="detail-section"><h2>Lịch sử xuất bản</h2>${ex.length ? ex.map((e) => attempt(e, "publish")).join("") : '<p class="small">Chưa có lần thực thi xuất bản.</p>'}</div><div class="detail-section"><h2>Lịch sử thu hồi</h2>${re.length ? recallHistory.map((r) => attempt(r, "recall")).join("") : '<p class="small">Chưa có yêu cầu thu hồi.</p>'}</div>`,
      U.btn("Đóng", "cancel-dialog") +
        U.btn("Xem nhật ký", "task-logs", "", "history"),
      "drawer",
      t.id,
    );
    d.dataset.liveTask = id;
    d.addEventListener("click", (e) => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      try {
        if (b.dataset.action === "snapshot-preview") {
          const r = S.get().rounds.find((r) => r.id === b.dataset.round);
          U.dialog(
            "Bản chốt xuất bản",
            T.editor.preview(r.snapshot.design),
            U.btn("Đóng", "cancel-dialog"),
            "wide",
          );
          return;
        }
        if (b.dataset.action === "task-logs") {
          d.close();
          T.app.navigate("logs");
          T.app.filters.logs = { task: id, plan: p.id, source: p.contentId };
          T.app.render();
          return;
        }
        if (b.dataset.action === "view-task") {
          return;
        }
        handle(b.dataset.action, b, d);
      } catch (error) {
        U.error(d, error);
      }
    });
    return d;
  }
  function handle(action, b, parent) {
    if (action === "accept-task-exception")
      return U.confirm(
        "Chấp nhận ngoại lệ chưa rõ kết quả?",
        "Kết thúc nghiệp vụ, giữ nguyên kết quả API chưa xác định. Kết quả đến muộn vẫn được ghi nhận.",
        (why) => T.services.acceptException(b.dataset.id, why),
      );
    const id = b.dataset.id;
    if (action === "view-task") return detail(id);
    if (["reschedule-task", "pause-task", "resume-task"].includes(action))
      return (
        T.calendar.handle?.(action, b) ||
        T.calendar.scheduleDialog(
          id,
          action.startsWith("reschedule")
            ? "reschedule"
            : action.startsWith("pause")
              ? "pause"
              : "resume",
        )
      );
    if (["reconcile-publish", "reconcile-recall"].includes(action)) {
      T.services.reconcile(
        id,
        action === "reconcile-recall" ? "recall" : "publish",
      );
      if (parent) {
        parent.close();
        detail(id);
      }
      U.toast("Đã đối soát kết quả qua API.");
      return;
    }
    if (action === "retry-publish")
      return U.confirm(
        "Retry xuất bản?",
        "Hệ thống đối soát trước khi gửi lại cùng bản chốt. Mỗi lần thử tạo một bản ghi mới.",
        (why) => {
          T.services.retry(id, why);
          parent?.close();
          detail(id);
        },
        { label: "Retry xuất bản", danger: false },
      );
    if (action === "close-failure")
      return U.confirm(
        "Kết thúc xử lý thất bại?",
        "Đầu việc sẽ kết thúc và không được phát hành tiếp.",
        (why) => {
          T.services.closeFailure(id, why);
          parent?.close();
          detail(id);
        },
        { label: "Kết thúc xử lý" },
      );
    if (["recall-publish", "retry-recall"].includes(action))
      return U.confirm(
        action === "retry-recall" ? "Thử lại thu hồi?" : "Thu hồi nội dung?",
        "Gửi yêu cầu thu hồi qua API. Kết quả xuất bản thành công được giữ nguyên.",
        (why) => {
          T.services.recall(id, why);
          parent?.close();
          detail(id);
        },
        {
          label:
            action === "retry-recall" ? "Thử lại thu hồi" : "Yêu cầu thu hồi",
        },
      );
    T.content.handle(action, b, parent);
  }
  T.monitor = { detail, actions };
  T.views.monitor = { render, handle };
})();
