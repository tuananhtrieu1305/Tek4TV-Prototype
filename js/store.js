"use strict";
(() => {
  const T = Tek,
    KEY = "tek4tv.prototype.v1";
  let state,
    listeners = [];
  const read = () => {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  };
  try {
    state = read();
    if (!state || state.schema !== 1) {
      state = T.makeSeed();
      localStorage.setItem(KEY, JSON.stringify(state));
    }
  } catch (error) {
    state = T.makeSeed();
    T.storageError =
      "Không thể đọc hoặc lưu dữ liệu trình duyệt. Vui lòng cho phép LocalStorage. " +
      error.message;
  }
  const upgrade = (data) => {
    data.config = { ...T.defaultConfig, ...data.config };
    for (const round of data.rounds)
      if (data.executions.some((e) => e.roundId === round.id))
        round.maxPublishRetries ??= T.defaultConfig.maxPublishRetries;
    for (const [requests, key] of [
      [data.executions, "publishReconcileSeconds"],
      [data.recalls, "recallReconcileSeconds"],
    ])
      for (const request of requests) {
        request.reconcileSeconds ??= T.defaultConfig[key];
        if (key === "recallReconcileSeconds")
          request.maxRecallRetries ??= T.defaultConfig.maxRecallRetries;
        if (request.status === "pending") {
          request.firstPendingAt ||= request.startedAt;
          request.reconcileDeadline ||= new Date(
            Date.parse(request.firstPendingAt) +
              request.reconcileSeconds * 1000,
          ).toISOString();
        }
      }
    for (const u of data.users)
      if (u.id === "leader1") {
        u.acceptExceptions ??= true;
        u.transferPlans ??= true;
        u.emergencyRecall ??= true;
      }
    for (const t of data.tasks) if (t.scheduleValid) T.schedulePolicy(data, t);
    return data;
  };
  state = upgrade(state);
  let actorId = localStorage.getItem("tek4tv.demo.user") || "leader1";
  const notify = () => listeners.forEach((fn) => fn(state));
  T.store = {
    get: () => state,
    user: () => state.users.find((u) => u.id === actorId) || state.users[0],
    setUser(id) {
      T.assert(
        state.users.some((u) => u.id === id),
        "Người dùng không tồn tại.",
      );
      actorId = id;
      localStorage.setItem("tek4tv.demo.user", id);
      notify();
    },
    now: () => Date.now() + state.meta.clockOffset,
    subscribe(fn) {
      listeners.push(fn);
      return () => (listeners = listeners.filter((f) => f !== fn));
    },
    refresh() {
      const current = read();
      if (current && current.revision !== state.revision) {
        state = upgrade(current);
        notify();
      }
    },
    transact(fn) {
      const latest = read();
      if (latest && latest.revision !== state.revision) state = upgrade(latest);
      const next = T.clone(state),
        result = fn(next);
      for (const t of next.tasks)
        if (t.scheduleValid) T.schedulePolicy(next, t);
      next.revision = state.revision + 1;
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch (error) {
        throw new Error(
          "Không lưu được dữ liệu. Bộ nhớ trình duyệt có thể đã đầy; dữ liệu đang nhập vẫn được giữ.",
        );
      }
      state = next;
      notify();
      return result;
    },
    audit(
      s,
      event,
      context = {},
      before = null,
      after = null,
      reason = "",
      actor = actorId,
    ) {
      const task =
          context.taskId && s.tasks.find((t) => t.id === context.taskId),
        plan = s.plans.find((p) => p.id === (context.planId || task?.planId));
      const record = {
        id: T.id("NK"),
        time: new Date(Date.now() + s.meta.clockOffset).toISOString(),
        event,
        actorId: actor,
        actorType: actor === "system" ? "system" : "user",
        contentId: plan?.contentId || null,
        planId: plan?.id || null,
        taskId: task?.id || null,
        channelId: task?.channelId || null,
        typeId: task?.typeId || null,
        versionId: task?.currentVersionId || null,
        roundId: task?.currentRoundId || null,
        ...context,
        before: T.clone(before),
        after: T.clone(after),
        reason,
        result: "Thành công",
      };
      s.logs.push(record);
      return record;
    },
    notify(s, userIds, message, context = {}) {
      for (const userId of new Set(userIds.filter(Boolean)))
        s.notifications.push({
          id: T.id("TB"),
          userId,
          message,
          time: new Date(Date.now() + s.meta.clockOffset).toISOString(),
          read: false,
          ...context,
        });
    },
    reset() {
      localStorage.setItem(KEY, JSON.stringify(upgrade(T.makeSeed())));
      state = read();
      notify();
    },
    key: KEY,
  };
  window.addEventListener("storage", (event) => {
    if (event.key === KEY) T.store.refresh();
  });
})();
