"use strict";
(() => {
  const T = Tek,
    P = {};
  P.assigned = (u, t) =>
    t.primaryId === u.id || t.collaboratorIds.includes(u.id);
  P.viewPlan = (u, p, s) =>
    !p.deleted &&
    (u.role === "leader" ||
      (p.status !== "draft" &&
        (p.reviewerId === u.id ||
          s.tasks.some((t) => t.planId === p.id && P.assigned(u, t)))));
  P.viewTask = (u, t, s) => {
    const p = s.plans.find((p) => p.id === t.planId);
    return (
      !!p &&
      !p.deleted &&
      p.status !== "draft" &&
      (u.role === "leader" || p.reviewerId === u.id || P.assigned(u, t))
    );
  };
  P.ownPlan = (u, p) =>
    u.role === "leader" && (p.ownerId || p.createdBy) === u.id;
  P.active = (p, t) =>
    T.C.activePlan.includes(p.status) &&
    !p.cancelRequested &&
    !t.cancelRequested &&
    !t.businessClosed &&
    !T.C.terminal.includes(t.publishStatus) &&
    !["processing", "pending"].includes(t.publishStatus);
  P.editTask = (u, t, s) => {
    const p = s.plans.find((p) => p.id === t.planId);
    return (
      u.role === "editor" &&
      P.assigned(u, t) &&
      P.active(p, t) &&
      ["waiting", "editing", "changes"].includes(t.contentStatus) &&
      t.publishStatus !== "failed"
    );
  };
  P.viewVersion = (u, v, s) =>
    (u.role === "editor" &&
      (v.createdBy === u.id ||
        s.tasks.some(
          (t) =>
            P.assigned(u, t) &&
            P.viewTask(u, t, s) &&
            t.channelId === v.channelId &&
            t.typeId === v.typeId &&
            s.plans.find((p) => p.id === t.planId)?.contentId === v.contentId,
        ))) ||
    s.tasks.some(
      (t) =>
        P.viewTask(u, t, s) &&
        (t.currentVersionId === v.id ||
          s.rounds.some((r) => r.taskId === t.id && r.versionId === v.id)),
    );
  P.editVersion = (u, v, s) =>
    u.role === "editor" &&
    v.status === "draft" &&
    (v.createdBy === u.id ||
      (v.taskContextId &&
        s.tasks.some((t) => t.id === v.taskContextId && P.editTask(u, t, s))));
  P.manageTemplates = (u) => u.role === "editor" && u.manageTemplates === true;
  P.viewTemplates = (u) => u.role === "editor";
  P.viewLog = (u, l, s) =>
    l.planId
      ? !!s.plans.find(
          (p) =>
            p.id === l.planId && P.viewPlan(u, { ...p, deleted: false }, s),
        ) &&
        (u.role !== "editor" ||
          !l.taskId ||
          s.tasks.some((t) => t.id === l.taskId && P.assigned(u, t)))
      : l.templateId
        ? u.role === "editor"
        : l.versionId
          ? !!s.versions.find(
              (v) => v.id === l.versionId && P.viewVersion(u, v, s),
            )
          : u.role === "admin" && (!!l.channelId || l.configuration);
  P.exportLogs = (u) => ["leader", "admin"].includes(u.role);
  P.menus = (u) =>
    u.role === "admin"
      ? ["channels", "logs"]
      : u.role === "editor"
        ? ["content", "calendar", "monitor", "logs", "templates"]
        : u.role === "reviewer"
          ? ["content", "logs"]
          : ["plans", "calendar", "monitor", "logs"];
  T.permissions = P;
})();
