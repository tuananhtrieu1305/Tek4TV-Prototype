"use strict";
(() => {
  const T = Tek,
    A = T.assert,
    M = T.machine,
    P = T.permissions,
    S = T.store;
  const now = (s) => Date.now() + s.meta.clockOffset;
  const stamp = (s) => new Date(now(s)).toISOString();
  const accountTasks = (s, accountId) =>
    s.tasks.filter(
      (t) =>
        t.accountId === accountId &&
        s.plans.some((p) => p.id === t.planId && !p.deleted),
    );
  const user = (s) => s.users.find((u) => u.id === S.user().id);
  const plan = (s, id) => {
    const p = s.plans.find((p) => p.id === id && !p.deleted);
    A(p, "Không tìm thấy kế hoạch.");
    return p;
  };
  const task = (s, id) => {
    const t = s.tasks.find((t) => t.id === id);
    A(t, "Không tìm thấy đầu việc.");
    return t;
  };
  const own = (s, p, u = user(s)) =>
    A(
      P.ownPlan(u, p),
      "Chỉ Lãnh đạo phụ trách kế hoạch được thực hiện thao tác này.",
    );
  const reason = (r) => {
    A(typeof r === "string" && r.trim().length > 0, "Vui lòng nhập lý do.");
    return r.trim();
  };
  const active = (s, t) =>
    A(
      P.active(plan(s, t.planId), t),
      "Đầu việc hoặc kế hoạch không còn cho phép thao tác.",
    );
  const notifyTask = (s, t, message) => {
    const p = plan(s, t.planId);
    S.notify(
      s,
      [
        p.ownerId || p.createdBy,
        p.reviewerId,
        t.primaryId,
        ...t.collaboratorIds,
      ],
      message,
      { planId: p.id, taskId: t.id },
    );
  };
  const invalidate = (s, t, why, actor) => {
    const r = s.rounds.find((r) => r.id === t.currentRoundId);
    if (r) {
      r.valid = false;
      r.invalidatedAt = stamp(s);
      r.invalidatedReason = why;
      S.audit(
        s,
        "Vô hiệu vòng duyệt",
        { taskId: t.id, roundId: r.id, versionId: r.versionId },
        r.decision,
        "invalid",
        why,
        actor,
      );
    }
    t.currentRoundId = null;
    t.currentVersionId = null;
    if (t.contentStatus === "review")
      M.move(s, t, "content", "editing", "Trở về biên tập", why, actor);
    else if (t.contentStatus === "approved")
      M.move(s, t, "content", "changes", "Yêu cầu biên tập lại", why, actor);
    if (t.publishStatus === "scheduled")
      M.move(s, t, "publish", "idle", "Vô hiệu lịch", why, actor);
  };
  const validateTarget = (s, t, requireAvailable = true) => {
    const c = s.channels.find((c) => c.id === t.channelId),
      type = c?.types.find((p) => p.id === t.typeId),
      acc = s.accounts.find((a) => a.id === t.accountId);
    A(c && type, "Loại hình không thuộc kênh đã chọn.");
    A(acc && acc.channelId === c.id, "Tài khoản đích phải thuộc kênh đã chọn.");
    if (requireAvailable) A(!M.available(s, t), M.available(s, t));
    A(
      s.users.some((u) => u.id === t.primaryId && u.role === "editor"),
      "Cần đúng một BTV chính.",
    );
    A(
      t.collaboratorIds.every(
        (id) =>
          id !== t.primaryId &&
          s.users.some((u) => u.id === id && u.role === "editor"),
      ),
      "BTV phối hợp không hợp lệ hoặc trùng BTV chính.",
    );
  };
  const validDesign = (d) => {
    A(
      d &&
        ["article", "text", "image", "video", "audio", "print"].includes(
          d.group,
        ),
      "Dữ liệu thiết kế không hợp lệ.",
    );
    A(
      typeof d.title === "string" &&
        d.title.length <= 500 &&
        typeof d.body === "string" &&
        d.body.length <= 200000,
      "Nội dung thiết kế không hợp lệ.",
    );
    A(
      /^#[0-9a-f]{6}$/i.test(d.color) && /^#[0-9a-f]{6}$/i.test(d.background),
      "Màu thiết kế không hợp lệ.",
    );
    A(
      ["Arial", "Georgia", "Tahoma"].includes(d.font) &&
        Number.isFinite(+d.fontSize) &&
        +d.fontSize >= 12 &&
        +d.fontSize <= 96,
      "Font hoặc cỡ chữ không hợp lệ.",
    );
    A(
      ["16:9", "9:16", "1:1", "4:5"].includes(d.ratio),
      "Tỷ lệ khung hình không hợp lệ.",
    );
    A(
      Array.isArray(d.assetIds) &&
        Array.isArray(d.layers) &&
        d.layers.length <= 50 &&
        Array.isArray(d.clips) &&
        d.clips.length <= 50,
      "Layer hoặc tài nguyên không hợp lệ.",
    );
    A(
      d.layers.every(
        (l) =>
          typeof l.id === "string" &&
          ["text", "image"].includes(l.type) &&
          typeof l.text === "string" &&
          Number.isFinite(+l.x) &&
          Number.isFinite(+l.y) &&
          l.x >= 0 &&
          l.x <= 95 &&
          l.y >= 0 &&
          l.y <= 95,
      ),
      "Thuộc tính đối tượng không hợp lệ.",
    );
    A(
      Number.isFinite(+d.duration) &&
        d.duration > 0 &&
        d.duration <= 3600 &&
        d.trimStart >= 0 &&
        d.trimEnd > d.trimStart &&
        d.trimEnd <= d.duration,
      "Khoảng cắt hoặc thời lượng không hợp lệ.",
    );
    A(
      ["A4", "A3"].includes(d.pageSize) && [1, 2, 3].includes(+d.columns),
      "Bố cục trang không hợp lệ.",
    );
    A(
      ["left", "center", "right"].includes(d.align) &&
        typeof d.subtitle === "string" &&
        typeof d.logo === "boolean",
      "Thuộc tính văn bản không hợp lệ.",
    );
    A(
      d.clips.every(
        (c) =>
          typeof c.assetId === "string" &&
          Number.isFinite(+c.start) &&
          Number.isFinite(+c.end) &&
          c.start >= 0 &&
          c.end > c.start,
      ),
      "Đoạn media không hợp lệ.",
    );
    A(
      !d.publishing ||
        (typeof d.publishing === "object" && !Array.isArray(d.publishing)),
      "Thuộc tính xuất bản không hợp lệ.",
    );
    A(
      !d.blocks ||
        (Array.isArray(d.blocks) &&
          d.blocks.length <= 100 &&
          d.blocks.every(
            (b) =>
              ["paragraph", "heading", "list"].includes(b.type) &&
              typeof b.text === "string",
          )),
      "Cấu trúc bài viết không hợp lệ.",
    );
    A(
      d.layers.every(
        (l) =>
          ["width", "height"].every(
            (k) =>
              l[k] === undefined ||
              (Number.isFinite(l[k]) && l[k] > 0 && l[k] <= 100),
          ) &&
          (l.rotation === undefined ||
            (Number.isFinite(l.rotation) && Math.abs(l.rotation) <= 360)),
      ),
      "Kích thước hoặc góc xoay không hợp lệ.",
    );
    A(
      !d.pages ||
        (Array.isArray(d.pages) &&
          d.pages.length <= 30 &&
          d.pages.every(
            (p) =>
              typeof p.title === "string" &&
              Array.isArray(p.layers) &&
              Array.isArray(p.assetIds),
          )),
      "Danh sách ảnh/trang không hợp lệ.",
    );
    return T.clone(d);
  };
  const readyVersion = (s, v) => {
    validDesign(v.design);
    const d = v.design;
    A(d.title.trim(), "Cần nhập tiêu đề trước khi gửi duyệt.");
    A(
      v.artifact && JSON.stringify(v.artifact.design) === JSON.stringify(d),
      "Thành phẩm chưa khớp thiết kế đã lưu. Vui lòng lưu và kết xuất lại.",
    );
    const assets = d.assetIds.map((id) => s.assets.find((a) => a.id === id));
    A(assets.every(Boolean), "Thiếu tài nguyên đã tham chiếu.");
    if (["article", "text", "print"].includes(d.group))
      A(
        d.body.trim() ||
          (d.group === "article" && d.blocks?.some((b) => b.text.trim())),
        "Cần bổ sung nội dung văn bản.",
      );
    if (d.group === "image")
      A(
        assets.some((a) => a.type === "image"),
        "Loại hình này yêu cầu hình ảnh.",
      );
    if (d.group === "video")
      A(
        assets.some((a) => a.type === "video") &&
          d.clips.length > 0 &&
          d.clips.every(
            (c) =>
              d.assetIds.includes(c.assetId) &&
              s.assets.some(
                (a) =>
                  a.id === c.assetId && c.end <= (a.duration || d.duration),
              ),
          ),
        "Cần video và ít nhất một đoạn trên timeline.",
      );
    if (d.group === "audio")
      A(
        assets.some((a) => a.type === "audio"),
        "Cần tài nguyên âm thanh.",
      );
  };
  const startExecution = (s, t, retryOf = null, actor = "system") => {
    const p = plan(s, t.planId);
    A(
      T.C.activePlan.includes(p.status) &&
        !p.cancelRequested &&
        !t.cancelRequested,
      "Kế hoạch đã chặn phát hành.",
    );
    A(
      !t.everPublished && M.validApproval(s, t),
      "Không thể xuất bản: đã từng đăng hoặc bản duyệt không còn hợp lệ.",
    );
    A(!M.available(s, t), M.available(s, t));
    A(
      !s.executions.some(
        (e) =>
          e.taskId === t.id && ["processing", "pending"].includes(e.status),
      ),
      "Còn lần thực thi chưa xác định kết quả.",
    );
    const r = s.rounds.find((r) => r.id === t.currentRoundId);
    A(
      r.snapshot.accountId === t.accountId &&
        r.snapshot.typeId === t.typeId &&
        r.snapshot.channelId === t.channelId,
      "Thông tin đích không khớp bản chốt.",
    );
    r.maxPublishRetries ??= (s.config || T.defaultConfig).maxPublishRetries;
    A(
      !retryOf ||
        s.executions.filter((e) => e.roundId === r.id && e.retryOf).length <
          r.maxPublishRetries,
      "Đã hết lượt Retry xuất bản.",
    );
    const ex = {
      id: T.id("XB"),
      taskId: t.id,
      roundId: r.id,
      attemptNo: s.executions.filter((e) => e.taskId === t.id).length + 1,
      retryOf,
      reconcileSeconds: (s.config || T.defaultConfig).publishReconcileSeconds,
      status: "processing",
      startedAt: stamp(s),
      completedAt: null,
      sent: false,
      checks: 0,
      readyAt: Date.now() + 1500,
      confirmedAbsent: false,
      errorCode: null,
      errorCategory: null,
      message: "Đang chuẩn bị gửi API.",
      response: null,
    };
    s.executions.push(ex);
    M.move(
      s,
      t,
      "publish",
      "processing",
      retryOf ? "Retry xuất bản" : "Kích hoạt theo lịch",
      "",
      actor,
    );
    // Recheck immediately before sending. The transaction is the local atomic claim.
    A(
      !M.available(s, t) &&
        M.validApproval(s, t) &&
        !p.cancelRequested &&
        !t.cancelRequested,
      "Điều kiện trước gửi không còn hợp lệ.",
    );
    ex.sent = true;
    ex.requestId = "REQ-" + ex.id;
    ex.message = "API đã tiếp nhận yêu cầu.";
    S.audit(
      s,
      "Gửi API xuất bản",
      {
        taskId: t.id,
        executionId: ex.id,
        roundId: r.id,
        versionId: r.versionId,
      },
      null,
      { attemptNo: ex.attemptNo, requestId: ex.requestId },
      "",
      actor,
    );
    M.aggregate(s, p);
    return ex.id;
  };
  const applyPublishResult = (s, t, e, result) => {
    const before = e.status;
    Object.assign(e, result, {
      response: T.clone(result),
      lastCheckedAt: stamp(s),
    });
    if (["published", "failed"].includes(result.status))
      e.completedAt = stamp(s);
    if (["published", "failed"].includes(result.status)) {
      e.needsIntervention = false;
      t.needsIntervention = false;
    }
    if (result.status === "pending") {
      e.firstPendingAt ||= stamp(s);
      e.reconcileDeadline ||= new Date(
        Date.parse(e.firstPendingAt) +
          (e.reconcileSeconds || T.defaultConfig.publishReconcileSeconds) *
            1000,
      ).toISOString();
    }
    if (result.status === "published") {
      t.everPublished = true;
      t.postId = result.postId;
      t.postUrl = result.url;
      e.publishedAt = stamp(s);
    }
    if (t.cancelRequested && result.status === "failed")
      M.move(
        s,
        t,
        "publish",
        "closed",
        "Hủy sau đối soát",
        "Xác nhận chưa đăng.",
        "system",
      );
    else
      M.move(
        s,
        t,
        "publish",
        t.businessClosed && result.status === "failed"
          ? "closed"
          : result.status,
        result.status === "published"
          ? "Xuất bản thành công"
          : result.status === "failed"
            ? "Xuất bản thất bại"
            : "Chờ xác nhận xuất bản",
        result.message,
        "system",
      );
    S.audit(
      s,
      "Kết quả API xuất bản",
      { taskId: t.id, executionId: e.id, roundId: e.roundId },
      before,
      result.status,
      result.message,
      "system",
    );
    if (
      t.cancelRequested &&
      t.everPublished &&
      !t.businessClosed &&
      plan(s, t.planId).cancelRequested &&
      !s.recalls.some((r) => r.taskId === t.id)
    )
      beginRecall(s, t, plan(s, t.planId).cancelReason, "system");
    notifyTask(s, t, T.C.publish[t.publishStatus] + " · " + t.id);
    M.aggregate(s, plan(s, t.planId));
  };
  const beginRecall = (s, t, why, actor = user(s).id) => {
    A(
      t.everPublished && t.publishStatus === "published",
      "Chỉ thu hồi nội dung đã xuất bản.",
    );
    const type = s.channels
        .find((c) => c.id === t.channelId)
        ?.types.find((p) => p.id === t.typeId),
      acc = s.accounts.find((a) => a.id === t.accountId);
    if (!type?.supportsRecall || !type.api || !acc?.valid) {
      t.cancelError = "API thu hồi hoặc tài khoản không khả dụng.";
      S.audit(
        s,
        "Không thể thu hồi",
        { taskId: t.id },
        null,
        null,
        t.cancelError,
        actor,
      );
      return null;
    }
    const prior = s.recalls.filter((r) => r.taskId === t.id).at(-1);
    A(
      !prior || (prior.status === "failed" && prior.confirmedAbsent),
      "Không gửi trùng yêu cầu thu hồi hoặc khi kết quả chưa rõ.",
    );
    const ex = s.executions.find(
      (e) => e.taskId === t.id && e.status === "published",
    );
    A(ex?.postId || t.postId, "Chưa có mã bài đăng được API xác nhận.");
    const recallLimit =
      s.recalls.find((r) => r.taskId === t.id)?.maxRecallRetries ??
      (s.config || T.defaultConfig).maxRecallRetries;
    A(
      !prior ||
        s.recalls.filter((r) => r.taskId === t.id && r.retryOf).length <
          recallLimit,
      "Đã hết lượt Retry thu hồi.",
    );
    const r = {
      maxRecallRetries: recallLimit,
      reconcileSeconds: (s.config || T.defaultConfig).recallReconcileSeconds,
      id: T.id("TH"),
      taskId: t.id,
      executionId: ex.id,
      attemptNo: s.recalls.filter((r) => r.taskId === t.id).length + 1,
      retryOf: prior?.id || null,
      status: "processing",
      reason: why,
      requestedBy: actor,
      startedAt: stamp(s),
      readyAt: Date.now() + 1500,
      checks: 0,
      confirmedAbsent: false,
      errorCode: null,
      message: "Đang gửi API thu hồi.",
      response: null,
    };
    s.recalls.push(r);
    t.cancelError = null;
    const p = plan(s, t.planId);
    if (p.cancelRequested && p.status === "incomplete")
      M.move(s, p, "plan", "cancelling", "Tiếp tục xử lý hủy", why, actor);
    S.audit(
      s,
      prior ? "Thử lại thu hồi" : "Yêu cầu thu hồi",
      { taskId: t.id, recallId: r.id, executionId: ex.id },
      prior?.status || null,
      "processing",
      why,
      actor,
    );
    return r.id;
  };
  const finishRecall = (s, t, r, result) => {
    const old = r.status;
    Object.assign(r, result);
    r.status = old;
    if (["recalled", "failed"].includes(result.status)) {
      r.needsIntervention = false;
      t.cancelError = null;
    }
    if (result.status === "pending") {
      r.firstPendingAt ||= stamp(s);
      r.reconcileDeadline ||= new Date(
        Date.parse(r.firstPendingAt) +
          (r.reconcileSeconds || T.defaultConfig.recallReconcileSeconds) * 1000,
      ).toISOString();
    }
    r.lastCheckedAt = stamp(s);
    r.response = T.clone(result);
    M.move(
      s,
      r,
      "recall",
      result.status,
      "Kết quả API thu hồi",
      result.message,
      "system",
    );
    if (["recalled", "failed"].includes(r.status)) r.completedAt = stamp(s);
    S.audit(
      s,
      "Đối chiếu kết quả thu hồi",
      { taskId: t.id, recallId: r.id },
      old,
      r.status,
      result.message,
      "system",
    );
    notifyTask(s, t, T.C.recall[r.status] + " · " + t.id);
    M.aggregate(s, plan(s, t.planId));
  };
  const reconcileInside = (s, t, kind, actor) => {
    if (kind === "recall") {
      const r = s.recalls.filter((r) => r.taskId === t.id).at(-1);
      A(
        r && ["pending", "failed"].includes(r.status),
        "Không có lần thu hồi cần đối soát.",
      );
      r.checks++;
      S.audit(
        s,
        "Đối soát thu hồi",
        { taskId: t.id, recallId: r.id },
        r.status,
        null,
        "Truy vấn API theo mã yêu cầu.",
        actor,
      );
      finishRecall(s, t, r, T.api.recallResult(t, r, true));
      return r;
    }
    const e = s.executions.filter((e) => e.taskId === t.id).at(-1);
    A(
      e && ["pending", "failed"].includes(e.status),
      "Không có lần xuất bản cần đối soát.",
    );
    e.checks++;
    S.audit(
      s,
      "Đối soát xuất bản",
      { taskId: t.id, executionId: e.id },
      e.status,
      null,
      "Truy vấn API theo mã yêu cầu.",
      actor,
    );
    applyPublishResult(s, t, e, T.api.publishResult(t, e, true));
    return e;
  };
  const cancelInside = (s, t, why, actor) => {
    t.cancelRequested = true;
    t.cancelReason = why;
    t.scheduleValid = false;
    t.scheduleRevision++;
    S.audit(
      s,
      "Yêu cầu hủy đầu việc",
      { taskId: t.id },
      null,
      t.publishStatus,
      why,
      actor,
    );
    if (t.publishStatus === "published") {
      if (plan(s, t.planId).cancelRequested) {
        const r = s.recalls.filter((r) => r.taskId === t.id).at(-1);
        if (!r) beginRecall(s, t, why, actor);
      }
      return;
    }
    if (["processing", "pending"].includes(t.publishStatus)) return;
    if (t.publishStatus === "closed") return;
    if (t.publishStatus === "failed") {
      const e = s.executions.filter((e) => e.taskId === t.id).at(-1);
      if (!e?.confirmedAbsent) return;
    }
    if (t.currentRoundId) {
      const r = s.rounds.find((r) => r.id === t.currentRoundId);
      r.valid = false;
      r.invalidatedReason = why;
      r.invalidatedAt = stamp(s);
      t.currentRoundId = null;
      t.currentVersionId = null;
    }
    const sent = s.executions.some(
      (e) => e.taskId === t.id && e.sent !== false,
    );
    M.move(
      s,
      t,
      "publish",
      sent ? "closed" : "cancelled",
      "Hủy đầu việc",
      why,
      actor,
    );
  };
  T.services = {
    saveSystemConfig(data, why) {
      return S.transact((s) => {
        A(user(s).role === "admin", "Chỉ Admin được cấu hình hệ thống.");
        why = reason(why);
        const previous = s.config || T.clone(T.defaultConfig);
        A(
          data.revision === previous.revision,
          "Cấu hình đã thay đổi. Vui lòng tải lại.",
        );
        const next = {};
        for (const key of Object.keys(T.defaultConfig).filter(
          (k) => k !== "revision",
        )) {
          const value = Number(data[key]);
          A(
            Number.isSafeInteger(value) &&
              value >=
                (key.includes("Retries") || key === "publishGraceSeconds"
                  ? 0
                  : 1) &&
              value <= 31536000,
            "Giá trị cấu hình không hợp lệ: " + key,
          );
          next[key] = value;
        }
        A(
          next.initialBackoffSeconds <= next.maxBackoffSeconds,
          "Khoảng chờ ban đầu phải nhỏ hơn hoặc bằng tối đa.",
        );
        s.config = {
          ...next,
          revision: previous.revision + 1,
          updatedAt: stamp(s),
          updatedBy: user(s).id,
        };
        S.audit(
          s,
          "Cập nhật cấu hình hệ thống",
          { configuration: true },
          previous,
          s.config,
          why,
        );
      });
    },
    accountAction(id, action, revision, why) {
      return S.transact((s) => {
        A(user(s).role === "admin", "Chỉ Admin được quản lý tài khoản.");
        why = reason(why);
        const a = s.accounts.find((a) => a.id === id);
        A(a, "Không tìm thấy tài khoản.");
        A(
          (a.revision || 1) === revision,
          "Tài khoản đã thay đổi. Vui lòng mở lại.",
        );
        A(
          ["enable", "disable", "disconnect", "check"].includes(action),
          "Thao tác không hợp lệ.",
        );
        const before = T.clone(a);
        if (action === "enable" || action === "disable")
          a.enabled = action === "enable";
        if (action === "disconnect") {
          a.valid = false;
          a.credentialRef = null;
          a.connectionCheck = null;
          a.disconnectedAt = stamp(s);
        }
        if (action === "check") {
          a.connectionCheck = {
            ...T.api.checkAccount(a, now(s)),
            time: stamp(s),
          };
          if (a.connectionCheck.status === "invalid") a.valid = false;
        }
        a.revision = (a.revision || 1) + 1;
        S.audit(
          s,
          {
            enable: "Bật tài khoản",
            disable: "Tắt tài khoản",
            disconnect: "Ngắt kết nối API",
            check: "Kiểm tra kết nối API",
          }[action],
          { channelId: a.channelId, accountId: id },
          before,
          a,
          why,
        );
        for (const t of accountTasks(s, id)) {
          M.evaluate(s, t, now(s));
          notifyTask(s, t, "Tài khoản xuất bản đã cập nhật · " + a.name);
        }
        S.notify(
          s,
          [user(s).id],
          a.connectionCheck?.message || "Đã cập nhật tài khoản " + a.name,
          { channelId: a.channelId },
        );
        return a.connectionCheck?.message || "Đã cập nhật tài khoản.";
      });
    },
    saveAccount(data, why) {
      return S.transact((s) => {
        A(user(s).role === "admin", "Chỉ Admin được quản lý tài khoản.");
        why = reason(why);
        const c = s.channels.find((c) => c.id === data.channelId);
        A(c, "Kênh không tồn tại.");
        let account = s.accounts.find((a) => a.id === data.id);
        if (account)
          A(
            (account.revision || 1) === (data.revision || 1),
            "Tài khoản đã thay đổi.",
          );
        if (account)
          A(
            data.channelId === account.channelId &&
              (!data.externalAccountId ||
                data.externalAccountId ===
                  (account.externalAccountId || account.id)),
            "Không đổi định danh khi gia hạn. Hãy kết nối tài khoản đích mới.",
          );
        A(
          typeof data.name === "string" && data.name.trim(),
          "Cần nhập tên tài khoản.",
        );

        A(
          !data.tokenExpiresAt ||
            Number.isFinite(Date.parse(data.tokenExpiresAt)),
          "Hạn kết nối không hợp lệ.",
        );
        A(
          !data.tokenExpiresAt || Date.parse(data.tokenExpiresAt) > now(s),
          "Kết nối đã hết hạn.",
        );
        const verified = T.api.authenticateAccount(data);
        const previous = account ? T.clone(account) : null;
        if (!account) {
          account = { id: T.id("ACC"), channelId: c.id, createdAt: stamp(s) };
          s.accounts.push(account);
        }
        Object.assign(account, {
          name: data.name.trim(),
          externalAccountId: String(
            data.externalAccountId || account.externalAccountId || account.id,
          ),
          enabled: account.enabled ?? data.enabled ?? true,
          valid: true,
          tokenExpiresAt: data.tokenExpiresAt || null,
          credentialRef: verified.credentialRef,
          connectionCheck: null,
          connectedAt: stamp(s),
          revision: (account.revision || 0) + 1,
        });
        S.audit(
          s,
          "Cập nhật tài khoản kênh",
          { channelId: c.id, accountId: account.id },
          previous,
          account,
          why,
        );
        for (const t of accountTasks(s, account.id)) {
          M.evaluate(s, t, now(s));
          notifyTask(s, t, "Đã cập nhật kết nối tài khoản · " + account.name);
        }
        S.notify(s, [user(s).id], "Đã kết nối tài khoản " + account.name, {
          channelId: c.id,
        });
        return account.id;
      });
    },
    prepareVersion(id, versionId) {
      S.transact((s) => {
        const t = task(s, id),
          p = plan(s, t.planId),
          u = user(s);
        A(
          u.role === "editor" && t.primaryId === u.id,
          "Chỉ BTV chính được chọn phiên bản tạm.",
        );
        A(P.editTask(u, t, s), "Đầu việc không cho phép chuẩn bị.");
        A(!t.currentRoundId, "Cần vô hiệu vòng duyệt trước khi đổi phiên bản.");
        const v = s.versions.find((v) => v.id === versionId);
        A(
          !versionId ||
            (v &&
              P.viewVersion(u, v, s) &&
              v.contentId === p.contentId &&
              v.channelId === t.channelId &&
              v.typeId === t.typeId),
          "Phiên bản không tương thích.",
        );
        const previous = t.currentVersionId;
        t.currentVersionId = versionId || null;
        S.audit(
          s,
          versionId ? "Chọn phiên bản đang chuẩn bị" : "Bỏ liên kết phiên bản",
          { taskId: id, versionId: versionId || null },
          previous,
          t.currentVersionId,
        );
      });
    },
    acceptException(id, why, isPlan = false) {
      S.transact((s) => {
        const u = user(s),
          p = isPlan ? plan(s, id) : plan(s, task(s, id).planId);
        own(s, p);
        A(
          u.acceptExceptions === true,
          "Chưa được cấp quyền chấp nhận ngoại lệ.",
        );
        why = reason(why);
        if (isPlan)
          A(p.status === "incomplete", "Chỉ kết thúc hủy chưa hoàn tất.");
        const affected = s.tasks.filter((t) =>
          isPlan ? t.planId === id : t.id === id,
        );
        if (!isPlan)
          A(
            affected[0].publishStatus === "pending" &&
              affected[0].needsIntervention,
            "Chưa hết hạn đối soát hoặc không có ngoại lệ.",
          );
        for (const t of affected) {
          t.businessClosed = true;
          t.exceptionReason = why;
          t.closedBy = u.id;
          t.closedAt = stamp(s);
          t.scheduleValid = false;
        }
        if (isPlan)
          M.move(
            s,
            p,
            "plan",
            "cancelException",
            "Kết thúc hủy có ngoại lệ",
            why,
          );
        else M.aggregate(s, p);
        S.audit(
          s,
          "Chấp nhận ngoại lệ",
          { planId: p.id, taskId: isPlan ? null : id },
          null,
          affected.map((t) => ({ id: t.id, status: t.publishStatus })),
          why,
        );
      });
    },
    transferPlan(id, ownerId, why) {
      S.transact((s) => {
        const p = plan(s, id),
          u = user(s);
        own(s, p);
        reason(why);
        A(
          u.transferPlans === true && T.C.activePlan.includes(p.status),
          "Không có quyền chuyển giao hoặc kế hoạch đã kết thúc.",
        );
        A(
          s.users.some((u) => u.id === ownerId && u.role === "leader"),
          "Lãnh đạo nhận không hợp lệ.",
        );
        const previous = p.ownerId || p.createdBy;
        p.ownerId = ownerId;
        p.revision++;
        S.audit(
          s,
          "Chuyển lãnh đạo phụ trách",
          { planId: id },
          previous,
          ownerId,
          why,
        );
        S.notify(s, [ownerId], "Bạn nhận phụ trách kế hoạch " + p.name, {
          planId: id,
        });
      });
    },

    savePlan(data, assign = false) {
      return S.transact((s) => {
        const u = user(s);
        A(u.role === "leader", "Bạn không có quyền tạo kế hoạch.");
        let p = data.id ? plan(s, data.id) : null;
        if (p) {
          own(s, p);
          A(
            ["draft", "assigned", "progress"].includes(p.status) &&
              !p.cancelRequested,
            "Không thể sửa kế hoạch ở trạng thái hiện tại.",
          );
          A(
            p.revision === data.revision,
            "Kế hoạch đã thay đổi. Vui lòng mở lại biểu mẫu.",
          );
        }
        A(data.name?.trim(), "Cần nhập tên kế hoạch.");
        A(
          s.contents.some((c) => c.id === data.contentId),
          "Cần chọn một nội dung gốc.",
        );
        const isDraft = (!p || p.status === "draft") && !assign;
        if (!isDraft) {
          A(
            s.users.some(
              (u) => u.id === data.reviewerId && u.role === "reviewer",
            ),
            "Cần chọn người kiểm duyệt.",
          );
          A(data.tasks.length > 0, "Cần ít nhất một đầu việc.");
        }
        if (p && p.status !== "draft")
          A(
            p.contentId === data.contentId,
            "Không đổi nội dung gốc sau khi giao.",
          );
        for (const input of data.tasks) {
          const old = input.id
            ? s.tasks.find((t) => t.id === input.id && t.planId === p?.id)
            : null;
          A(!input.id || old, "Đầu việc không thuộc kế hoạch.");
          if (old && p.status !== "draft") {
            const changed =
              [
                "channelId",
                "typeId",
                "accountId",
                "primaryId",
                "notes",
                "schedule",
              ].some((k) => (old[k] || "") !== (input[k] || "")) ||
              JSON.stringify(old.collaboratorIds) !==
                JSON.stringify(input.collaboratorIds);
            if (changed) {
              A(
                T.C.schedulable.includes(old.publishStatus) &&
                  !old.cancelRequested,
                "Đầu việc đã thực thi hoặc bị hủy, không được sửa.",
              );
              const targetChanged = ["channelId", "typeId", "accountId"].some(
                (k) => old[k] !== input[k],
              );
              A(
                !targetChanged ||
                  ["waiting", "editing", "changes"].includes(old.contentStatus),
                "Cần vô hiệu vòng duyệt trước khi đổi thông tin đích.",
              );
            }
            if (input.schedule !== old.schedule) {
              reason(data.reason);
              A(
                new Date(input.schedule).getTime() > now(s),
                "Thời gian mới phải ở tương lai.",
              );
            }
          }
          if (
            !isDraft &&
            (!old ||
              p.status === "draft" ||
              (T.C.schedulable.includes(old.publishStatus) &&
                !old.cancelRequested))
          ) {
            validateTarget(
              s,
              input,
              !old ||
                p.status === "draft" ||
                ["channelId", "typeId", "accountId"].some(
                  (k) => old[k] !== input[k],
                ),
            );
            if (!old || p.status === "draft" || input.schedule !== old.schedule)
              A(
                new Date(input.schedule).getTime() > now(s),
                "Lịch xuất bản phải ở tương lai.",
              );
          }
        }
        const prior = p ? T.clone(p) : null;
        if (!p) {
          p = {
            id: T.id("KH"),
            createdBy: u.id,
            createdAt: stamp(s),
            status: "draft",
            revision: 0,
            cancelRequested: false,
            deleted: false,
          };
          s.plans.push(p);
        }
        if (p.status !== "draft") {
          reason(data.reason);
          A(
            s.tasks
              .filter((t) => t.planId === p.id)
              .every((t) => data.tasks.some((i) => i.id === t.id)),
            "Không xóa đầu việc đã giao; sử dụng Hủy riêng.",
          );
          if (p.reviewerId !== data.reviewerId)
            for (const t of s.tasks.filter(
              (t) => t.planId === p.id && t.contentStatus === "review",
            ))
              invalidate(s, t, "Thay đổi người kiểm duyệt.", u.id);
          if ((p.notes || "") !== (data.notes || ""))
            for (const t of s.tasks.filter(
              (t) =>
                t.planId === p.id &&
                T.C.schedulable.includes(t.publishStatus) &&
                !t.cancelRequested &&
                ["review", "approved"].includes(t.contentStatus),
            ))
              invalidate(
                s,
                t,
                "Thay đổi ghi chú chỉ đạo: " + data.reason,
                u.id,
              );
        } else
          s.tasks = s.tasks.filter(
            (t) => t.planId !== p.id || data.tasks.some((i) => i.id === t.id),
          );
        Object.assign(p, {
          name: data.name.trim(),
          contentId: data.contentId,
          notes: data.notes || "",
          reviewerId: data.reviewerId,
          revision: p.revision + 1,
        });
        for (const input of data.tasks) {
          let t = input.id ? s.tasks.find((t) => t.id === input.id) : null;
          const previous = t ? T.clone(t) : null;
          if (!t) {
            t = {
              id: T.id("DV"),
              planId: p.id,
              createdAt: stamp(s),
              contentStatus: "waiting",
              publishStatus: "idle",
              currentVersionId: null,
              currentRoundId: null,
              everPublished: false,
              cancelRequested: false,
              revision: 1,
              scheduleRevision: 1,
              scheduleValid: false,
              needsNewSchedule: false,
              scenario: "success",
              recallScenario: "success",
            };
            s.tasks.push(t);
          }
          if (
            previous &&
            (previous.notes || "") !== (input.notes || "") &&
            ["review", "approved"].includes(t.contentStatus)
          )
            invalidate(s, t, "Thay đổi yêu cầu đầu việc: " + data.reason, u.id);
          Object.assign(t, {
            channelId: input.channelId,
            typeId: input.typeId,
            accountId: input.accountId,
            primaryId: input.primaryId,
            collaboratorIds: [...input.collaboratorIds],
            schedule: input.schedule,
            notes: input.notes || "",
          });
          if (t.currentVersionId) {
            const prepared = s.versions.find(
              (v) => v.id === t.currentVersionId,
            );
            if (
              prepared &&
              (prepared.channelId !== t.channelId ||
                prepared.typeId !== t.typeId)
            ) {
              S.audit(
                s,
                "Bỏ phiên bản tạm không tương thích",
                { taskId: t.id, versionId: prepared.id },
                prepared.id,
                null,
                data.reason || "",
              );
              t.currentVersionId = null;
            }
          }
          if (previous && previous.schedule !== t.schedule) {
            t.scheduleRevision++;
            t.scheduleValid = p.status !== "draft";
            t.needsNewSchedule = false;
            S.audit(
              s,
              "Đổi lịch",
              { taskId: t.id },
              previous.schedule,
              t.schedule,
              data.reason,
            );
          }
          if (!previous) {
            if (p.status !== "draft") t.scheduleValid = true;
            S.audit(s, "Tạo đầu việc", { taskId: t.id }, null, "waiting");
          } else if (JSON.stringify(previous) !== JSON.stringify(t)) {
            S.audit(
              s,
              "Sửa đầu việc",
              { taskId: t.id },
              previous,
              T.clone(t),
              data.reason || "",
            );
          }
        }
        if (assign && p.status === "draft") {
          M.move(s, p, "plan", "assigned", "Giao kế hoạch");
          for (const t of s.tasks.filter((t) => t.planId === p.id)) {
            t.scheduleValid = true;
            M.evaluate(s, t, now(s));
            notifyTask(s, t, "Bạn được phân công: " + p.name + " · " + t.id);
          }
        }
        if (p.status !== "draft")
          for (const t of s.tasks.filter((t) => t.planId === p.id))
            M.evaluate(s, t, now(s));
        if (prior && p.status !== "draft")
          for (const t of s.tasks.filter((t) => t.planId === p.id))
            notifyTask(s, t, "Kế hoạch và phân công được cập nhật · " + p.name);
        S.audit(
          s,
          prior ? "Sửa kế hoạch" : "Tạo kế hoạch",
          { planId: p.id },
          prior,
          T.clone(p),
          data.reason || "",
        );
        return p.id;
      });
    },
    deletePlan(id) {
      S.transact((s) => {
        const p = plan(s, id);
        own(s, p);
        A(p.status === "draft", "Chỉ xóa kế hoạch Nháp.");
        p.deleted = true;
        for (const t of s.tasks.filter((t) => t.planId === id))
          t.deleted = true;
        S.audit(s, "Xóa mềm kế hoạch", { planId: id }, "draft", "deleted");
      });
    },
    cancelPlan(id, why, confirmation = "") {
      S.transact((s) => {
        why = reason(why);
        const p = plan(s, id);
        own(s, p);
        A(
          ["assigned", "progress", "completed", "exception"].includes(p.status),
          "Không thể hủy kế hoạch ở trạng thái này.",
        );
        if (["completed", "exception"].includes(p.status))
          A(confirmation === p.id, "Nhập đúng mã kế hoạch để xác nhận hủy.");
        p.cancelRequested = true;
        p.cancelReason = why;
        M.move(s, p, "plan", "cancelling", "Hủy toàn bộ kế hoạch", why);
        for (const t of s.tasks.filter((t) => t.planId === id))
          cancelInside(s, t, why, user(s).id);
        M.aggregate(s, p);
      });
    },
    cancelTask(id, why) {
      S.transact((s) => {
        why = reason(why);
        const t = task(s, id),
          p = plan(s, t.planId);
        own(s, p);
        A(
          T.C.activePlan.includes(p.status) && !p.cancelRequested,
          "Không thể hủy riêng đầu việc.",
        );
        A(
          !T.C.terminal.includes(t.publishStatus),
          "Đầu việc đã kết thúc. Nội dung đã đăng phải dùng Thu hồi.",
        );
        cancelInside(s, t, why, user(s).id);
        M.aggregate(s, p);
      });
    },
    continueCancel(id) {
      S.transact((s) => {
        const p = plan(s, id);
        own(s, p);
        A(
          p.status === "incomplete",
          "Kế hoạch không ở trạng thái Hủy chưa hoàn tất.",
        );
        M.move(
          s,
          p,
          "plan",
          "cancelling",
          "Tiếp tục xử lý hủy",
          p.cancelReason,
        );
        for (const t of s.tasks.filter((t) => t.planId === id)) {
          if (["pending", "failed"].includes(t.publishStatus))
            reconcileInside(s, t, "publish", user(s).id);
          if (t.everPublished) {
            let r = s.recalls.filter((r) => r.taskId === t.id).at(-1);
            if (r && ["pending", "failed"].includes(r.status))
              r = reconcileInside(s, t, "recall", user(s).id);
            if (!r || (r.status === "failed" && r.confirmedAbsent))
              beginRecall(s, t, p.cancelReason, user(s).id);
          } else if (
            !["pending", "processing", "cancelled"].includes(t.publishStatus)
          )
            cancelInside(s, t, p.cancelReason, user(s).id);
        }
        M.aggregate(s, p);
      });
    },
    startTask(id) {
      S.transact((s) => {
        const t = task(s, id);
        A(P.editTask(user(s), t, s), "Bạn không được biên tập đầu việc này.");
        if (["waiting", "changes"].includes(t.contentStatus))
          M.move(s, t, "content", "editing", "Bắt đầu biên tập");
        M.aggregate(s, plan(s, t.planId));
      });
    },
    saveVersion(data) {
      return S.transact((s) => {
        const u = user(s);
        A(u.role === "editor", "Chỉ BTV được tạo phiên bản.");
        const design = validDesign(data.design);
        let v = data.id ? s.versions.find((v) => v.id === data.id) : null;
        if (v) {
          A(
            P.editVersion(u, v, s),
            "Phiên bản đã khóa, đã gắn hoặc ngoài quyền chỉnh sửa.",
          );
          A(
            v.revision === data.revision,
            "Phiên bản đã được cập nhật ở phiên khác. Dữ liệu đang nhập vẫn được giữ.",
          );
        } else {
          A(
            s.contents.some((c) => c.id === data.contentId),
            "Nội dung gốc không hợp lệ.",
          );
          const c = s.channels.find((c) => c.id === data.channelId),
            type = c?.types.find((p) => p.id === data.typeId);
          A(
            c?.enabled && c.api && type?.enabled && type.api,
            "Kênh hoặc loại hình không khả dụng.",
          );
          if (data.taskContextId) {
            const t = task(s, data.taskContextId);
            A(P.editTask(u, t, s), "Bạn không có quyền biên tập đầu việc.");
            A(
              plan(s, t.planId).contentId === data.contentId &&
                t.channelId === data.channelId &&
                t.typeId === data.typeId,
              "Thông tin phải kế thừa nguyên vẹn từ đầu việc.",
            );
          }
          if (data.templateId) {
            const tpl = s.templates.find((t) => t.id === data.templateId);
            A(
              tpl?.status === "active" && tpl.typeId === data.typeId,
              "Template không còn khả dụng hoặc không tương thích.",
            );
            tpl.usedEver = true;
          }
          if (data.sourceVersionId) {
            const src = s.versions.find((v) => v.id === data.sourceVersionId);
            A(
              src &&
                P.viewVersion(u, src, s) &&
                src.contentId === data.contentId &&
                src.typeId === data.typeId,
              "Phiên bản nguồn không tương thích.",
            );
          }
          v = {
            id: T.id("PB"),
            createdBy: u.id,
            createdAt: stamp(s),
            contentId: data.contentId,
            channelId: data.channelId,
            typeId: data.typeId,
            taskContextId: data.taskContextId || null,
            templateId: data.templateId || null,
            sourceVersionId: data.sourceVersionId || null,
            status: "draft",
            revision: 0,
          };
          s.versions.push(v);
        }
        const type = s.channels
          .find((c) => c.id === v.channelId)
          .types.find((p) => p.id === v.typeId);
        A(
          type.group === design.group ||
            (type.code === "story" &&
              ["image", "video"].includes(design.group)),
          "Editor không phù hợp loại hình.",
        );
        A(
          design.assetIds.every((id) => s.assets.some((a) => a.id === id)),
          "Tài nguyên không tồn tại.",
        );
        v.createdAt ||= v.updatedAt || stamp(s);
        v.name = (data.name || design.title || "Phiên bản chưa đặt tên").trim();
        v.design = design;
        v.revision++;
        v.updatedAt = stamp(s);
        v.artifact = {
          design: T.clone(design),
          format:
            design.group === "print"
              ? "PDF"
              : design.group === "video"
                ? "MP4"
                : design.group === "image"
                  ? "PNG"
                  : "HTML",
          generatedAt: stamp(s),
        };
        S.audit(
          s,
          data.id ? "Sửa phiên bản" : "Tạo phiên bản",
          {
            versionId: v.id,
            contentId: v.contentId,
            taskId: v.taskContextId,
            channelId: v.channelId,
            typeId: v.typeId,
          },
          null,
          "draft",
        );
        return v.id;
      });
    },
    submit(id, versionId) {
      S.transact((s) => {
        const t = task(s, id),
          p = plan(s, t.planId),
          u = user(s);
        A(
          u.role === "editor" && t.primaryId === u.id,
          "Chỉ BTV chính được gửi duyệt.",
        );
        active(s, t);
        A(
          t.contentStatus === "editing" && t.publishStatus !== "failed",
          "Cần bắt đầu biên tập trước khi gửi duyệt.",
        );
        const v = s.versions.find((v) => v.id === versionId);
        A(
          v &&
            P.viewVersion(u, v, s) &&
            v.contentId === p.contentId &&
            v.channelId === t.channelId &&
            v.typeId === t.typeId,
          "Phiên bản không tương thích với đầu việc.",
        );
        readyVersion(s, v);
        A(!t.currentRoundId, "Đã có vòng duyệt hiện hành.");
        if (v.status === "draft")
          M.move(s, v, "version", "locked", "Khóa phiên bản");
        v.lockedAt = v.lockedAt || stamp(s);
        v.lockedBy = v.lockedBy || u.id;
        const r = {
          id: T.id("VD"),
          taskId: id,
          versionId,
          number: s.rounds.filter((r) => r.taskId === id).length + 1,
          reviewerId: p.reviewerId,
          submittedBy: u.id,
          submittedAt: stamp(s),
          destination: {
            channelId: t.channelId,
            typeId: t.typeId,
            accountId: t.accountId,
            externalAccountId:
              s.accounts.find((a) => a.id === t.accountId)?.externalAccountId ||
              t.accountId,
          },
          valid: true,
          decision: null,
          decidedAt: null,
          snapshot: null,
        };
        s.rounds.push(r);
        t.currentVersionId = versionId;
        t.currentRoundId = r.id;
        M.move(s, t, "content", "review", "Gửi kiểm duyệt");
        S.audit(
          s,
          "Gắn phiên bản chính thức",
          { taskId: id, versionId, roundId: r.id },
          null,
          versionId,
        );
        S.notify(s, [p.reviewerId], "Nội dung cần kiểm duyệt · " + id, {
          taskId: id,
          planId: p.id,
        });
        M.aggregate(s, p);
      });
    },
    withdraw(id) {
      S.transact((s) => {
        const t = task(s, id),
          p = plan(s, t.planId),
          u = user(s);
        A(
          t.primaryId === u.id && u.role === "editor",
          "Chỉ BTV chính được rút duyệt.",
        );
        active(s, t);
        const r = s.rounds.find((r) => r.id === t.currentRoundId);
        A(
          t.contentStatus === "review" && r?.valid && !r.decision,
          "Vòng duyệt đã được quyết định hoặc vô hiệu.",
        );
        invalidate(s, t, "BTV chính rút yêu cầu kiểm duyệt.", u.id);
        notifyTask(s, t, "Đã rút yêu cầu kiểm duyệt · " + id);
        M.aggregate(s, p);
      });
    },
    review(id, roundId, decision, why = "") {
      S.transact((s) => {
        const t = task(s, id),
          p = plan(s, t.planId),
          u = user(s),
          r = s.rounds.find((r) => r.id === roundId);
        A(
          u.role === "reviewer" &&
            p.reviewerId === u.id &&
            r?.reviewerId === u.id,
          "Bạn không được chỉ định duyệt đầu việc này.",
        );
        active(s, t);
        A(
          t.contentStatus === "review" &&
            t.currentRoundId === roundId &&
            r.valid &&
            !r.decision,
          "Vòng duyệt đã thay đổi hoặc được xử lý.",
        );
        A(
          ["approved", "changes"].includes(decision),
          "Quyết định không hợp lệ.",
        );
        const v = s.versions.find((v) => v.id === r.versionId);
        A(
          !r.destination ||
            (r.destination.channelId === t.channelId &&
              r.destination.typeId === t.typeId &&
              r.destination.accountId === t.accountId),
          "Thông tin đích khác vòng duyệt đã gửi.",
        );
        A(v?.status === "locked", "Phiên bản chưa được khóa.");
        readyVersion(s, v);
        if (decision === "changes") why = reason(why);
        r.decision = decision;
        r.decidedAt = stamp(s);
        r.reason = why;
        M.move(
          s,
          t,
          "content",
          decision,
          decision === "approved" ? "Phê duyệt" : "Yêu cầu chỉnh sửa",
          why,
        );
        if (decision === "approved")
          r.snapshot = {
            versionId: v.id,
            design: T.clone(v.design),
            artifact: T.clone(v.artifact),
            channelId: t.channelId,
            typeId: t.typeId,
            accountId: t.accountId,
            approvedAt: stamp(s),
            externalAccountId: r.destination?.externalAccountId || t.accountId,
          };
        else {
          r.valid = false;
          t.currentRoundId = null;
          t.currentVersionId = null;
          t.lastReason = why;
        }
        M.evaluate(s, t, now(s));
        notifyTask(
          s,
          t,
          decision === "approved"
            ? "Đã phê duyệt · " + id
            : "Yêu cầu chỉnh sửa · " + id,
        );
        M.aggregate(s, p);
      });
    },
    schedule(id, action, date, why) {
      S.transact((s) => {
        why = reason(why);
        const t = task(s, id),
          p = plan(s, t.planId);
        own(s, p);
        active(s, t);
        A(
          T.C.schedulable.includes(t.publishStatus),
          "Không thể điều chỉnh lịch đầu việc đã thực thi.",
        );
        if (action === "pause")
          M.move(s, t, "publish", "paused", "Tạm hoãn lịch", why);
        else {
          A(
            ["resume", "reschedule"].includes(action),
            "Thao tác lịch không hợp lệ.",
          );
          if (action === "resume")
            A(t.publishStatus === "paused", "Đầu việc chưa tạm hoãn.");
          const next = date || t.schedule;
          A(
            new Date(next).getTime() > now(s),
            "Giờ cũ đã qua. Vui lòng chọn thời gian mới ở tương lai.",
          );
          const previous = t.schedule;
          t.schedule = next;
          t.scheduleRevision++;
          t.scheduleValid = true;
          t.needsNewSchedule = false;
          S.audit(
            s,
            action === "resume" ? "Tiếp tục lịch" : "Đổi lịch",
            { taskId: id },
            { time: previous, revision: t.scheduleRevision - 1 },
            { time: next, revision: t.scheduleRevision },
            why,
          );
          if (t.publishStatus === "paused" && action === "resume") {
            const target = M.available(s, t)
              ? "blocked"
              : M.validApproval(s, t)
                ? "scheduled"
                : "idle";
            M.move(s, t, "publish", target, "Tiếp tục lịch", why);
          }
          M.evaluate(s, t, now(s));
        }
        notifyTask(s, t, "Lịch xuất bản được cập nhật · " + id);
      });
    },
    reedit(id, why) {
      S.transact((s) => {
        why = reason(why);
        const t = task(s, id),
          p = plan(s, t.planId);
        own(s, p);
        active(s, t);
        A(
          !t.everPublished &&
            ["failed", ...T.C.schedulable].includes(t.publishStatus),
          "Không thể yêu cầu biên tập lại.",
        );
        A(
          ["approved", "review"].includes(t.contentStatus),
          "Không có bản duyệt cần vô hiệu.",
        );
        if (t.publishStatus === "failed") {
          reconcileInside(s, t, "publish", user(s).id);
          if (t.publishStatus !== "failed") return;
          A(
            s.executions.filter((e) => e.taskId === id).at(-1).confirmedAbsent,
            "Kết quả chưa xác nhận thất bại.",
          );
          M.move(s, t, "publish", "idle", "Yêu cầu biên tập lại", why);
          t.scenario = "success";
        }
        invalidate(s, t, why, user(s).id);
        t.scheduleValid = false;
        t.needsNewSchedule = true;
        t.scheduleRevision++;
        t.lastReason = why;
        S.audit(s, "Yêu cầu bản sửa mới", { taskId: id }, null, "changes", why);
        notifyTask(s, t, "Cần tạo phiên bản mới và gửi duyệt lại · " + id);
      });
    },
    retry(id, why) {
      S.transact((s) => {
        why = reason(why);
        const t = task(s, id),
          p = plan(s, t.planId);
        own(s, p);
        active(s, t);
        A(
          t.publishStatus === "failed" && !t.everPublished,
          "Chỉ Retry đầu việc xác nhận thất bại và chưa từng đăng.",
        );
        const e = reconcileInside(s, t, "publish", user(s).id);
        if (t.publishStatus !== "failed") return;
        A(e.confirmedAbsent, "Chưa xác nhận nội dung chưa đăng.");
        A(
          ["connection", "auth", "quota"].includes(e.errorCategory),
          "Lỗi này yêu cầu biên tập lại bằng phiên bản mới.",
        );
        S.audit(
          s,
          "Xác nhận Retry",
          { taskId: id, executionId: e.id },
          null,
          null,
          why,
        );
        startExecution(s, t, e.id, user(s).id);
      });
    },
    closeFailure(id, why) {
      S.transact((s) => {
        why = reason(why);
        const t = task(s, id),
          p = plan(s, t.planId);
        own(s, p);
        active(s, t);
        A(
          t.publishStatus === "failed" && !t.everPublished,
          "Chỉ kết thúc đầu việc thất bại chưa đăng.",
        );
        const e = reconcileInside(s, t, "publish", user(s).id);
        if (t.publishStatus !== "failed") return;
        A(e.confirmedAbsent, "Chưa xác nhận chưa đăng.");
        M.move(s, t, "publish", "closed", "Kết thúc xử lý thất bại", why);
        t.scheduleValid = false;
        M.aggregate(s, p);
        notifyTask(s, t, "Đã kết thúc xử lý thất bại · " + id);
      });
    },
    reconcile(id, kind = "publish") {
      S.transact((s) => {
        const t = task(s, id),
          p = plan(s, t.planId);
        own(s, p);
        reconcileInside(s, t, kind, user(s).id);
        M.aggregate(s, p);
      });
    },
    recall(id, why) {
      S.transact((s) => {
        why = reason(why);
        const t = task(s, id),
          p = plan(s, t.planId);
        A(!t.businessClosed, "Đầu việc đã kết thúc nghiệp vụ có ngoại lệ.");
        if (!user(s).emergencyRecall) own(s, p);
        else
          A(
            user(s).role === "leader",
            "Thu hồi khẩn cấp yêu cầu quyền Lãnh đạo.",
          );
        A(p.status !== "cancelled", "Kế hoạch đã hủy.");
        let r = s.recalls.filter((r) => r.taskId === id).at(-1);
        if (r) {
          A(
            r.status === "failed",
            "Thu hồi đang xử lý, chưa rõ hoặc đã hoàn tất.",
          );
          r = reconcileInside(s, t, "recall", user(s).id);
          if (r.status !== "failed") return;
          A(r.confirmedAbsent, "Chưa xác nhận nội dung chưa thu hồi.");
        }
        beginRecall(s, t, why, user(s).id);
        M.aggregate(s, p);
      });
    },
    toggleChannel(channelId, typeId, enabled) {
      S.transact((s) => {
        A(user(s).role === "admin", "Chỉ Admin được cấu hình kênh.");
        const c = s.channels.find((c) => c.id === channelId),
          target = typeId ? c?.types.find((t) => t.id === typeId) : c;
        A(target, "Không tìm thấy cấu hình.");
        A(
          !enabled || target.api,
          "Chưa đủ điều kiện tích hợp API. Không thể bật.",
        );
        const previous = target.enabled;
        target.enabled = enabled;
        S.audit(
          s,
          enabled ? "Bật cấu hình kênh" : "Tắt cấu hình kênh",
          { channelId, typeId: typeId || null },
          previous,
          enabled,
        );
        for (const t of s.tasks.filter(
          (t) => t.channelId === channelId && (!typeId || t.typeId === typeId),
        )) {
          M.evaluate(s, t, now(s));
          notifyTask(s, t, "Cấu hình " + c.name + " đã thay đổi · " + t.id);
        }
      });
    },
    saveTemplate(data) {
      return S.transact((s) => {
        A(
          P.manageTemplates(user(s)),
          "Bạn chưa được cấp quyền quản lý Template.",
        );
        const design = validDesign(data.design);
        let tpl = data.id ? s.templates.find((t) => t.id === data.id) : null;
        A(data.name?.trim(), "Cần nhập tên Template.");
        const type = s.channels
          .find((c) => c.id === data.channelId)
          ?.types.find((t) => t.id === data.typeId);
        A(
          type &&
            (type.group === design.group ||
              (type.code === "story" &&
                ["image", "video"].includes(design.group))),
          "Thiết kế không tương thích loại hình.",
        );
        if (tpl) {
          A(
            tpl.revision === data.revision,
            "Template đã thay đổi ở phiên khác. Dữ liệu đang nhập vẫn được giữ.",
          );
          A(
            tpl.typeId === data.typeId,
            "Không đổi loại hình của Template hiện có.",
          );
        } else {
          const channel = s.channels.find((c) => c.id === data.channelId);
          A(
            channel.enabled && channel.api && type.enabled && type.api,
            "Kênh hoặc loại hình không khả dụng để tạo mới.",
          );
          tpl = {
            id: T.id("TPL"),
            channelId: data.channelId,
            typeId: data.typeId,
            status: "active",
            usedEver: false,
            createdBy: user(s).id,
            createdAt: stamp(s),
            revision: 0,
          };
          s.templates.push(tpl);
        }
        A(
          design.assetIds.every((id) => s.assets.some((a) => a.id === id)),
          "Template tham chiếu tài nguyên không tồn tại.",
        );
        tpl.createdAt ||= tpl.updatedAt || stamp(s);
        const old = T.clone(tpl);
        Object.assign(tpl, {
          name: data.name.trim(),
          description: data.description || "",
          design,
          revision: tpl.revision + 1,
          updatedAt: stamp(s),
        });
        S.audit(
          s,
          data.id ? "Sửa Template" : "Tạo Template",
          { templateId: tpl.id, channelId: tpl.channelId, typeId: tpl.typeId },
          old,
          { revision: tpl.revision },
        );
        return tpl.id;
      });
    },
    templateAction(id, action) {
      S.transact((s) => {
        A(P.manageTemplates(user(s)), "Bạn không có quyền quản lý Template.");
        const tpl = s.templates.find((t) => t.id === id);
        A(tpl, "Template không tồn tại.");
        A(
          ["delete", "active", "inactive"].includes(action),
          "Thao tác không hợp lệ.",
        );
        const prior = tpl.status;
        if (action === "delete") {
          A(
            !tpl.usedEver && !s.versions.some((v) => v.templateId === id),
            "Không thể xóa Template đã từng sử dụng.",
          );
          s.templates = s.templates.filter((t) => t.id !== id);
        } else {
          tpl.status = action;
          tpl.revision++;
        }
        S.audit(
          s,
          "Quản lý trạng thái Template",
          { templateId: id, channelId: tpl.channelId, typeId: tpl.typeId },
          prior,
          action,
        );
      });
    },
    uploadAsset(asset) {
      return S.transact((s) => {
        A(user(s).role === "editor", "Bạn không có quyền tải tài nguyên.");
        A(
          ["image", "audio", "video", "document"].includes(asset.type),
          "Định dạng tài nguyên không hỗ trợ.",
        );
        A(
          typeof asset.url === "string" &&
            /^data:(image\/(png|jpeg|webp)|audio\/(wav|mpeg|ogg)|video\/(mp4|webm)|application\/pdf);base64,/.test(
              asset.url,
            ) &&
            asset.url.length <= 1400000,
          "Tệp không hợp lệ hoặc vượt giới hạn mô phỏng 1 MB.",
        );
        const a = {
          ...asset,
          id: T.id("TN"),
          source: "Tải lên",
          createdBy: user(s).id,
          createdAt: stamp(s),
        };
        s.assets.push(a);
        return a.id;
      });
    },
    lock(key, token, release = false) {
      return S.transact((s) => {
        const old = s.editLocks[key];
        if (release) {
          if (old?.token === token) delete s.editLocks[key];
          return;
        }
        A(
          !old || old.expires < Date.now() || old.token === token,
          "Đối tượng đang được biên tập ở phiên khác. Vui lòng thử lại sau khi khóa hết hạn.",
        );
        s.editLocks[key] = {
          token,
          owner: user(s).id,
          expires: Date.now() + 120000,
        };
      });
    },
    validateDesign: validDesign,
    _startExecution: startExecution,
    _pump() {
      const current = S.get(),
        pendingEx = current.executions.some(
          (e) => e.status === "processing" && e.readyAt <= Date.now(),
        ),
        pendingRe = current.recalls.some(
          (r) => r.status === "processing" && r.readyAt <= Date.now(),
        );
      if (!pendingEx && !pendingRe) return;
      S.transact((s) => {
        for (const e of s.executions.filter(
          (e) => e.status === "processing" && e.readyAt <= Date.now(),
        )) {
          const t = task(s, e.taskId);
          applyPublishResult(s, t, e, T.api.publishResult(t, e));
        }
        for (const r of s.recalls.filter(
          (r) => r.status === "processing" && r.readyAt <= Date.now(),
        )) {
          const t = task(s, r.taskId);
          finishRecall(s, t, r, T.api.recallResult(t, r));
        }
      });
    },
    _poll() {
      const eligible =
        S.get().executions.some(
          (e) =>
            !e.needsIntervention &&
            e.status === "pending" &&
            Date.now() - (e.lastPolledReal || e.readyAt) > 15000,
        ) ||
        S.get().recalls.some(
          (r) =>
            !r.needsIntervention &&
            r.status === "pending" &&
            Date.now() - (r.lastPolledReal || r.readyAt) > 15000,
        );
      if (!eligible) return;
      S.transact((s) => {
        for (const e of s.executions.filter(
          (e) =>
            !e.needsIntervention &&
            e.status === "pending" &&
            Date.now() - (e.lastPolledReal || e.readyAt) > 15000,
        )) {
          if (
            e.reconcileDeadline &&
            now(s) >= Date.parse(e.reconcileDeadline)
          ) {
            e.needsIntervention = true;
            task(s, e.taskId).needsIntervention = true;
            S.audit(
              s,
              "Hết hạn đối soát xuất bản",
              { taskId: e.taskId, executionId: e.id },
              null,
              "Cần can thiệp",
            );
            notifyTask(s, task(s, e.taskId), "Cần can thiệp: hết hạn đối soát");
            S.notify(
              s,
              s.users.filter((u) => u.role === "admin").map((u) => u.id),
              "Cần can thiệp đối soát " + e.taskId,
              { taskId: e.taskId },
            );
            continue;
          }
          e.lastPolledReal = Date.now();
          reconcileInside(s, task(s, e.taskId), "publish", "system");
        }
        for (const r of s.recalls.filter(
          (r) =>
            !r.needsIntervention &&
            r.status === "pending" &&
            Date.now() - (r.lastPolledReal || r.readyAt) > 15000,
        )) {
          if (
            r.reconcileDeadline &&
            now(s) >= Date.parse(r.reconcileDeadline)
          ) {
            r.needsIntervention = true;
            task(s, r.taskId).cancelError = "Hết hạn đối soát thu hồi";
            notifyTask(
              s,
              task(s, r.taskId),
              "Cần can thiệp: hết hạn đối soát thu hồi",
            );
            S.audit(
              s,
              "Hết hạn đối soát thu hồi",
              { taskId: r.taskId, recallId: r.id },
              null,
              "Cần can thiệp",
            );
            S.notify(
              s,
              s.users.filter((u) => u.role === "admin").map((u) => u.id),
              "Cần can thiệp thu hồi " + r.taskId,
              { taskId: r.taskId },
            );
            M.aggregate(s, plan(s, task(s, r.taskId).planId));
            continue;
          }
          if (r.needsIntervention) continue;
          r.lastPolledReal = Date.now();
          reconcileInside(s, task(s, r.taskId), "recall", "system");
        }
      });
    },
  };
})();
