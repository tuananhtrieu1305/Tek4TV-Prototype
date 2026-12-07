"use strict";
(() => {
  const T = Tek,
    S = T.store,
    M = T.machine;
  let timer;
  const tick = (demoAdvance = false) => {
    S.refresh();
    const state = S.get(),
      now = S.now(),
      last = state.meta.lastTick;
    const relevant = state.tasks.some(
      (t) =>
        T.C.activePlan.includes(
          state.plans.find((p) => p.id === t.planId)?.status,
        ) &&
        !t.cancelRequested &&
        T.C.schedulable.includes(t.publishStatus) &&
        t.publishStatus !== "paused" &&
        t.scheduleValid &&
        new Date(t.schedule).getTime() <= now,
    );
    if (
      relevant ||
      now - last > 10000 ||
      demoAdvance ||
      state.plans.some((p) => p.status === "cancelling")
    )
      S.transact((s) => {
        const actual = Date.now() + s.meta.clockOffset;
        for (const t of s.tasks) {
          const due = new Date(t.schedule).getTime(),
            p = s.plans.find((p) => p.id === t.planId);
          if (
            !T.C.activePlan.includes(p?.status) ||
            p.cancelRequested ||
            t.cancelRequested ||
            !t.scheduleValid ||
            t.publishStatus === "paused" ||
            !T.C.schedulable.includes(t.publishStatus)
          )
            continue;
          if (
            t.nextCheckAt &&
            actual < t.nextCheckAt &&
            actual <= due + T.schedulePolicy(s, t).publishGraceSeconds * 1000
          )
            continue;
          if (
            ["scheduled", "blocked"].includes(t.publishStatus) &&
            due <= actual &&
            actual <= due + T.schedulePolicy(s, t).publishGraceSeconds * 1000 &&
            Date.parse(
              s.rounds.find((r) => r.id === t.currentRoundId)?.snapshot
                ?.approvedAt,
            ) <= due &&
            (!t.nextCheckAt || actual >= t.nextCheckAt) &&
            M.validApproval(s, t) &&
            !M.available(s, t) &&
            !t.needsNewSchedule &&
            !t.everPublished
          ) {
            try {
              T.services._startExecution(s, t);
            } catch (error) {
              t.blockReason = error.message;
              M.evaluate(s, t, actual);
            }
          } else if (due <= actual) {
            M.evaluate(s, t, actual);
            if (t.publishStatus === "blocked") {
              const policy = T.schedulePolicy(s, t);
              t.backoffSeconds = Math.min(
                t.backoffSeconds
                  ? t.backoffSeconds * 2
                  : policy.initialBackoffSeconds,
                policy.maxBackoffSeconds,
              );
              t.nextCheckAt = Math.min(
                actual + t.backoffSeconds * 1000,
                due + policy.publishGraceSeconds * 1000,
              );
            }
          }
          M.aggregate(s, p);
        }
        for (const p of s.plans.filter((p) => p.cancelRequested))
          M.aggregate(s, p);
        s.meta.lastTick = actual;
      });
    // Keep a local heartbeat without writing on every interval when idle.
    else if (now - last >= 1000)
      S.transact((s) => {
        s.meta.lastTick = Date.now() + s.meta.clockOffset;
      });
    T.services._pump();
    T.services._poll();
  };
  T.scheduler = {
    start() {
      if (timer) return; // Recovery is limited to the schedule's frozen grace window.
      S.transact((s) => {
        for (const t of s.tasks)
          M.evaluate(s, t, Date.now() + s.meta.clockOffset);
        s.meta.lastTick = Date.now() + s.meta.clockOffset;
      });
      timer = setInterval(() => {
        try {
          tick();
        } catch (error) {
          console.error("Scheduler:", error.message);
        }
      }, 700);
    },
    stop() {
      clearInterval(timer);
      timer = null;
    },
    tick,
    advance(minutes) {
      T.assert(
        Number.isFinite(minutes) && minutes > 0,
        "Khoảng thời gian demo không hợp lệ.",
      );
      S.transact((s) => {
        s.meta.clockOffset += minutes * 60000;
      });
      tick(true);
    },
    next() {
      const s = S.get(),
        times = s.tasks
          .filter(
            (t) =>
              t.scheduleValid &&
              T.C.activePlan.includes(
                s.plans.find((p) => p.id === t.planId)?.status,
              ) &&
              !t.cancelRequested &&
              t.publishStatus !== "paused" &&
              T.C.schedulable.includes(t.publishStatus),
          )
          .map((t) => new Date(t.schedule).getTime())
          .filter((n) => n > S.now());
      T.assert(times.length, "Không còn lịch tương lai.");
      this.advance((Math.min(...times) - S.now()) / 60000 + 0.01);
    },
  };
})();
