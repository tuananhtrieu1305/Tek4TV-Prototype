"use strict";
(() => {
  const T = Tek;
  const transitions = {
    plan: {
      draft: ["assigned"],
      assigned: [
        "progress",
        "completed",
        "exception",
        "cancelling",
        "cancelled",
      ],
      progress: ["completed", "exception", "cancelling", "cancelled"],
      completed: ["cancelling"],
      exception: ["cancelling"],
      cancelling: ["cancelled", "incomplete"],
      incomplete: ["cancelling", "cancelled", "cancelException"],
      cancelException: [],
      cancelled: [],
    },
    content: {
      waiting: ["editing"],
      editing: ["review"],
      review: ["approved", "changes", "editing"],
      approved: ["changes"],
      changes: ["editing"],
    },
    publish: {
      idle: ["scheduled", "blocked", "missed", "paused", "cancelled"],
      scheduled: [
        "idle",
        "blocked",
        "missed",
        "paused",
        "processing",
        "cancelled",
      ],
      blocked: ["idle", "scheduled", "missed", "paused", "cancelled"],
      missed: ["idle", "scheduled", "blocked", "paused", "cancelled"],
      paused: ["idle", "scheduled", "blocked", "cancelled"],
      processing: [
        "closed",
        "blocked",
        "missed",
        "pending",
        "published",
        "failed",
        "cancelled",
      ],
      pending: ["published", "failed", "cancelled", "closed"],
      failed: [
        "published",
        "pending",
        "processing",
        "idle",
        "closed",
        "cancelled",
      ],
      published: [],
      closed: ["cancelled"],
      cancelled: [],
    },
    version: { draft: ["locked"], locked: [] },
    recall: {
      processing: ["pending", "recalled", "failed"],
      pending: ["recalled", "failed"],
      failed: ["recalled", "pending"],
      recalled: [],
    },
  };
  const field = {
    plan: "status",
    content: "contentStatus",
    publish: "publishStatus",
    version: "status",
    recall: "status",
  };
  const move = (s, entity, kind, next, event, reason = "", actor) => {
    const key = field[kind],
      before = entity[key];
    if (before === next) return;
    T.assert(
      transitions[kind][before]?.includes(next),
      "Chuyển trạng thái không hợp lệ: " + before + " → " + next,
    );
    entity[key] = next;
    entity.revision = (entity.revision || 0) + 1;
    T.store.audit(
      s,
      event,
      kind === "plan"
        ? { planId: entity.id }
        : kind === "version"
          ? {
              versionId: entity.id,
              contentId: entity.contentId,
              channelId: entity.channelId,
              typeId: entity.typeId,
            }
          : kind === "recall"
            ? { taskId: entity.taskId, recallId: entity.id }
            : { taskId: entity.id },
      before,
      next,
      reason,
      actor,
    );
  };
  const available = (s, t) => {
    const c = s.channels.find((c) => c.id === t.channelId),
      type = c?.types.find((p) => p.id === t.typeId),
      acc = s.accounts.find((a) => a.id === t.accountId);
    if (!c?.enabled) return "Kênh xuất bản đang tắt";
    if (!type?.enabled) return "Loại hình xuất bản đang tắt";
    if (!c.api || !type.api || !type.supportsPublish)
      return "Chưa đủ điều kiện tích hợp API";
    if (
      !acc?.valid ||
      acc.enabled === false ||
      (acc.tokenExpiresAt &&
        Date.parse(acc.tokenExpiresAt) <= Date.now() + s.meta.clockOffset) ||
      acc.channelId !== t.channelId
    )
      return "Tài khoản đích không khả dụng";
    return "";
  };
  const validApproval = (s, t) => {
    const r = s.rounds.find((r) => r.id === t.currentRoundId);
    return (
      !!r &&
      r.valid &&
      r.decision === "approved" &&
      !!r.snapshot &&
      r.versionId === t.currentVersionId
    );
  };
  const evaluate = (s, t, now, actor = "system") => {
    const p = s.plans.find((p) => p.id === t.planId);
    if (
      !T.C.activePlan.includes(p.status) ||
      p.cancelRequested ||
      t.cancelRequested ||
      t.businessClosed ||
      !T.C.schedulable.includes(t.publishStatus) ||
      t.publishStatus === "paused"
    )
      return;
    let next = "idle",
      reason = "";
    const due = Date.parse(t.schedule),
      policy = T.schedulePolicy(s, t);
    const approvedOnTime =
      validApproval(s, t) &&
      Date.parse(
        s.rounds.find((r) => r.id === t.currentRoundId)?.snapshot?.approvedAt,
      ) <= due;
    if (
      t.scheduleValid &&
      due <= now &&
      (!approvedOnTime ||
        now > due + policy.publishGraceSeconds * 1000 ||
        t.needsNewSchedule)
    ) {
      next = "missed";
      reason = "Đã quá giờ dự kiến. Cần đặt lịch mới; không tự động đăng bù.";
    } else if ((reason = available(s, t))) next = "blocked";
    else if (t.scheduleValid && !t.needsNewSchedule && validApproval(s, t))
      next = "scheduled";
    t.blockReason = next === "blocked" || next === "missed" ? reason : "";
    move(
      s,
      t,
      "publish",
      next,
      next === "missed"
        ? "Lỡ lịch"
        : next === "blocked"
          ? "Chặn thực thi"
          : "Đánh giá lịch",
      reason,
      actor,
    );
  };
  const aggregate = (s, p) => {
    if (p.deleted || p.status === "draft") return;
    const tasks = s.tasks.filter((t) => t.planId === p.id);
    if (!tasks.length || p.status === "cancelException") return;
    if (p.cancelRequested) {
      const done = tasks.every(
        (t) =>
          ["cancelled", "closed"].includes(t.publishStatus) ||
          (t.everPublished &&
            s.recalls.filter((r) => r.taskId === t.id).at(-1)?.status ===
              "recalled"),
      );
      if (done) {
        move(s, p, "plan", "cancelled", "Hoàn tất hủy", "", "system");
        return;
      }
      const overdue = (request, windowSeconds) =>
        request?.status === "pending" &&
        (request.needsIntervention ||
          Date.now() + s.meta.clockOffset >=
            (request.reconcileDeadline
              ? Date.parse(request.reconcileDeadline)
              : Date.parse(request.firstPendingAt || request.startedAt) +
                (request.reconcileSeconds || windowSeconds) * 1000));
      const error = tasks.some(
        (t) =>
          t.cancelError ||
          s.recalls.filter((r) => r.taskId === t.id).at(-1)?.status ===
            "failed" ||
          overdue(
            s.executions.filter((e) => e.taskId === t.id).at(-1),
            T.defaultConfig.publishReconcileSeconds,
          ) ||
          overdue(
            s.recalls.filter((r) => r.taskId === t.id).at(-1),
            T.defaultConfig.recallReconcileSeconds,
          ),
      );
      if (error && p.status === "cancelling")
        move(
          s,
          p,
          "plan",
          "incomplete",
          "Hủy chưa hoàn tất",
          "Còn lỗi hoặc kết quả chưa xác nhận quá hạn.",
          "system",
        );
      return;
    }
    if (tasks.every((t) => t.publishStatus === "cancelled")) {
      move(s, p, "plan", "cancelled", "Tất cả đầu việc đã hủy", "", "system");
      return;
    }
    if (tasks.every((t) => t.everPublished && !t.businessClosed)) {
      move(s, p, "plan", "completed", "Hoàn tất kế hoạch", "", "system");
      return;
    }
    if (
      tasks.every(
        (t) => T.C.terminal.includes(t.publishStatus) || t.businessClosed,
      )
    ) {
      move(s, p, "plan", "exception", "Hoàn tất có ngoại lệ", "", "system");
      return;
    }
    if (
      p.status === "assigned" &&
      tasks.some(
        (t) => t.contentStatus !== "waiting" || t.publishStatus === "cancelled",
      )
    )
      move(s, p, "plan", "progress", "Bắt đầu triển khai", "", "system");
  };
  T.machine = {
    move,
    available,
    validApproval,
    evaluate,
    aggregate,
    transitions,
  };
})();
