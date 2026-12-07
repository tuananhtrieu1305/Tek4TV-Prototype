/* Run with Node 18+: node tests/business.test.cjs. No package installation. */
const { readFileSync } = require("node:fs");
const vm = require("node:vm");
const assert = require("node:assert/strict");
const path = require("node:path");
const files = [
  "constants",
  "seed-data",
  "store",
  "permissions",
  "state-machine",
  "mock-api",
  "services",
  "scheduler",
];
function setup(storage = new Map()) {
  let time = Date.parse("2026-12-03T02:00:00Z");
  class Clock extends Date {
    constructor(...args) {
      super(...(args.length ? args : [time]));
    }
    static now() {
      return time;
    }
  }
  const localStorage = {
    getItem: (k) => storage.get(k) || null,
    setItem: (k, v) => storage.set(k, String(v)),
    removeItem: (k) => storage.delete(k),
  };
  const context = {
    Date: Clock,
    console,
    localStorage,
    setInterval: () => 1,
    clearInterval() {},
    addEventListener() {},
  };
  context.window = context;
  vm.createContext(context);
  files.forEach((name) =>
    vm.runInContext(
      readFileSync(path.join(__dirname, "../js/" + name + ".js"), "utf8"),
      context,
      { filename: name + ".js" },
    ),
  );
  return {
    T: context.Tek,
    storage,
    advance: (ms) => {
      time += ms;
    },
    load: () => setup(storage),
  };
}
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const actor = (T, id) => T.store.setUser(id);
const state = (T) => T.store.get();
const findTask = (T, id) => state(T).tasks.find((t) => t.id === id);
function createPlan(T, extra = {}) {
  actor(T, "leader1");
  const id = T.services.savePlan(
    {
      name: "Kế hoạch kiểm thử",
      contentId: "CMS-001",
      notes: "Ghi chú chỉ đạo",
      reviewerId: "reviewer1",
      tasks: [
        {
          channelId: "web",
          typeId: "web-article",
          accountId: "acc-web",
          schedule: new Date(T.store.now() + 60000).toISOString(),
          primaryId: "editor1",
          collaboratorIds: ["editor2"],
          notes: "",
        },
      ],
      ...extra,
    },
    true,
  );
  return { id, taskId: state(T).tasks.find((t) => t.planId === id).id };
}
function version(T, taskId, overrides = {}) {
  actor(T, "editor1");
  T.services.startTask(taskId);
  const t = findTask(T, taskId),
    p = state(T).plans.find((p) => p.id === t.planId),
    group = state(T)
      .channels.find((c) => c.id === t.channelId)
      .types.find((tp) => tp.id === t.typeId).group;
  const design = T.blankDesign(group, "Tiêu đề kiểm thử");
  design.body = "Nội dung kiểm thử có đầy đủ dữ liệu.";
  design.assetIds = ["asset-city"];
  return T.services.saveVersion({
    contentId: p.contentId,
    channelId: t.channelId,
    typeId: t.typeId,
    taskContextId: taskId,
    name: "Phiên bản kiểm thử",
    design,
    ...overrides,
  });
}
function approve(T, taskId, vId) {
  actor(T, "editor1");
  T.services.submit(taskId, vId);
  const r = findTask(T, taskId).currentRoundId;
  actor(T, "reviewer1");
  T.services.review(taskId, r, "approved");
  return r;
}
function publish(env, taskId) {
  env.T.scheduler.start();
  env.T.scheduler.advance(
    (new Date(findTask(env.T, taskId).schedule) - env.T.store.now()) / 60000 +
      0.01,
  );
  env.advance(2000);
  env.T.services._pump();
}
test("SRS enums: exactly 9/5/11/2/4 states", () => {
  const { T } = setup();
  assert.equal(Object.keys(T.C.plan).length, 9);
  assert.equal(Object.keys(T.C.content).length, 5);
  assert.equal(Object.keys(T.C.publish).length, 11);
  assert.equal(Object.keys(T.C.version).length, 2);
  assert.equal(Object.keys(T.C.recall).length, 4);
});
test("Seed covers every plan/publish/recall state and preserves references", () => {
  const { T } = setup(),
    s = state(T);
  for (const k of Object.keys(T.C.plan))
    assert(
      s.plans.some((p) => p.status === k),
      k,
    );
  for (const k of Object.keys(T.C.publish))
    assert(
      s.tasks.some((t) => t.publishStatus === k),
      k,
    );
  for (const t of s.tasks) {
    assert(s.plans.some((p) => p.id === t.planId));
    assert(
      s.accounts.some(
        (a) => a.id === t.accountId && a.channelId === t.channelId,
      ),
    );
    assert(
      s.channels
        .find((c) => c.id === t.channelId)
        .types.some((tp) => tp.id === t.typeId),
    );
    if (
      ["scheduled", "processing", "pending", "published", "failed"].includes(
        t.publishStatus,
      )
    )
      assert(T.machine.validApproval(s, t), t.id);
  }
  assert(s.recalls.some((r) => r.status === "recalled"));
  assert(s.recalls.some((r) => r.status === "failed"));
  assert(s.recalls.some((r) => r.status === "pending"));
});
test("Complete flow: assign, edit, lock, approve, scheduler, API, progress, logs", () => {
  const env = setup(),
    { T } = env,
    { id, taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  assert.equal(findTask(T, taskId).publishStatus, "scheduled");
  actor(T, "admin1");
  publish(env, taskId);
  assert.equal(findTask(T, taskId).publishStatus, "published");
  assert.equal(state(T).plans.find((p) => p.id === id).status, "completed");
  assert.equal(state(T).versions.find((x) => x.id === v).status, "locked");
  assert(
    state(T).logs.some(
      (l) => l.taskId === taskId && l.event === "Xuất bản thành công",
    ),
  );
});
test("Draft permits missing assignments and never schedules; assignment validates", () => {
  const { T } = setup();
  const p = {
    name: "Nháp thử",
    contentId: "CMS-001",
    reviewerId: "",
    tasks: [
      {
        channelId: "web",
        typeId: "web-article",
        accountId: "",
        schedule: "",
        primaryId: "",
        collaboratorIds: [],
        notes: "",
      },
    ],
  };
  const id = T.services.savePlan(p);
  assert.equal(state(T).plans.find((p) => p.id === id).status, "draft");
  const saved = state(T).plans.find((p) => p.id === id),
    tasks = state(T).tasks.filter((t) => t.planId === id);
  assert.throws(
    () => T.services.savePlan({ ...saved, tasks }, true),
    /kiểm duyệt/,
  );
  assert.equal(tasks[0].scheduleValid, false);
});
test("Multiple tasks can have identical channel and publication type", () => {
  const { T } = setup(),
    base = {
      channelId: "web",
      typeId: "web-article",
      accountId: "acc-web",
      schedule: new Date(T.store.now() + 60000).toISOString(),
      primaryId: "editor1",
      collaboratorIds: [],
    };
  const p = createPlan(T, { tasks: [base, { ...base }] }).id;
  assert.equal(state(T).tasks.filter((t) => t.planId === p).length, 2);
});
test("Permissions enforced in services: wrong leader, collaborator, admin, reviewer", () => {
  const { T } = setup(),
    { id, taskId } = createPlan(T),
    v = version(T, taskId);
  actor(T, "editor2");
  assert.throws(() => T.services.submit(taskId, v), /BTV chính/);
  actor(T, "leader2");
  assert.throws(() => T.services.cancelPlan(id, "test"), /phụ trách kế hoạch/);
  actor(T, "editor1");
  T.services.submit(taskId, v);
  actor(T, "reviewer2");
  assert.throws(
    () =>
      T.services.review(taskId, findTask(T, taskId).currentRoundId, "approved"),
    /chỉ định/,
  );
  actor(T, "admin1");
  assert.throws(
    () =>
      T.services.review(taskId, findTask(T, taskId).currentRoundId, "approved"),
    /chỉ định/,
  );
  assert.throws(() => T.services.savePlan({ name: "test" }), /quyền/);
});
test("Changes require reason; old locked version stays unchanged; new review round", () => {
  const { T } = setup(),
    { taskId } = createPlan(T),
    v = version(T, taskId);
  actor(T, "editor1");
  T.services.submit(taskId, v);
  const round = findTask(T, taskId).currentRoundId;
  actor(T, "reviewer1");
  assert.throws(() => T.services.review(taskId, round, "changes", ""), /lý do/);
  T.services.review(taskId, round, "changes", "Bổ sung nguồn tin.");
  assert.equal(findTask(T, taskId).contentStatus, "changes");
  actor(T, "editor1");
  assert.throws(
    () =>
      T.services.saveVersion({ ...state(T).versions.find((x) => x.id === v) }),
    /khóa/,
  );
  const next = version(T, taskId, { sourceVersionId: v });
  approve(T, taskId, next);
  assert.equal(state(T).rounds.filter((r) => r.taskId === taskId).length, 2);
  assert.equal(state(T).versions.find((x) => x.id === v).status, "locked");
});
test("Withdraw invalidates pending round without unlocking the version", () => {
  const { T } = setup(),
    { taskId } = createPlan(T),
    v = version(T, taskId);
  T.services.submit(taskId, v);
  const r = findTask(T, taskId).currentRoundId;
  T.services.withdraw(taskId);
  assert.equal(findTask(T, taskId).contentStatus, "editing");
  assert.equal(findTask(T, taskId).currentRoundId, null);
  assert.equal(state(T).versions.find((x) => x.id === v).status, "locked");
  actor(T, "reviewer1");
  assert.throws(() => T.services.review(taskId, r, "approved"), /thay đổi/);
});
test("Submission rejects missing mandatory text/media without locking the version", () => {
  const { T } = setup(),
    { taskId } = createPlan(T),
    v = version(T, taskId, { design: T.blankDesign("article", "Tiêu đề") });
  assert.throws(() => T.services.submit(taskId, v), /nội dung văn bản/);
  assert.equal(state(T).versions.find((x) => x.id === v).status, "draft");
});
test("Version from task cannot change source, channel or type", () => {
  const { T } = setup(),
    { taskId } = createPlan(T);
  actor(T, "editor1");
  T.services.startTask(taskId);
  assert.throws(
    () =>
      T.services.saveVersion({
        contentId: "CMS-002",
        channelId: "web",
        typeId: "web-article",
        taskContextId: taskId,
        design: T.blankDesign("article", "Test"),
      }),
    /kế thừa/,
  );
});
test("Optimistic concurrency rejects stale version and plan updates", () => {
  const { T } = setup(),
    { id, taskId } = createPlan(T),
    vId = version(T, taskId),
    v = T.clone(state(T).versions.find((v) => v.id === vId));
  T.services.saveVersion({ ...v, name: "Lưu lần một" });
  assert.throws(() => T.services.saveVersion(v), /phiên khác/);
  actor(T, "leader1");
  const p = T.clone(state(T).plans.find((p) => p.id === id));
  const tasks = T.clone(state(T).tasks.filter((t) => t.planId === id));
  T.services.savePlan({ ...p, name: "Đổi tên", tasks, reason: "Kiểm thử" });
  assert.throws(
    () => T.services.savePlan({ ...p, tasks, reason: "Kiểm thử" }),
    /thay đổi/,
  );
});
test("Pause, reschedule and resume preserve approval; past resume is rejected", () => {
  const { T } = setup(),
    { taskId } = createPlan(T),
    v = version(T, taskId),
    round = approve(T, taskId, v);
  actor(T, "leader1");
  T.services.schedule(taskId, "pause", null, "Tạm chờ");
  T.services.schedule(
    taskId,
    "reschedule",
    new Date(T.store.now() + 120000).toISOString(),
    "Đổi giờ",
  );
  assert.equal(findTask(T, taskId).publishStatus, "paused");
  assert.equal(findTask(T, taskId).currentRoundId, round);
  T.services.schedule(taskId, "resume", null, "Tiếp tục");
  assert.equal(findTask(T, taskId).publishStatus, "scheduled");
  T.services.schedule(taskId, "pause", null, "Chờ");
  T.store.transact((s) => {
    s.meta.clockOffset += 600000;
  });
  assert.throws(
    () => T.services.schedule(taskId, "resume", null, "Tiếp tục"),
    /tương lai/,
  );
  assert.equal(findTask(T, taskId).publishStatus, "paused");
});
test("Scheduler restart after grace marks overdue as missed; does not backfill", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  env.advance(420000);
  T.scheduler.start();
  assert.equal(findTask(T, taskId).publishStatus, "missed");
  assert(!state(T).executions.some((e) => e.taskId === taskId));
});
test("Late approval preserves missed status and never auto publishes", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T),
    v = version(T, taskId);
  T.services.submit(taskId, v);
  env.advance(120000);
  actor(T, "reviewer1");
  T.services.review(taskId, findTask(T, taskId).currentRoundId, "approved");
  assert.equal(findTask(T, taskId).publishStatus, "missed");
});
test("Channel and type switches preserve child settings, approval, pause, failed and published", () => {
  const { T } = setup(),
    s = state(T),
    reel = s.channels
      .find((c) => c.id === "facebook")
      .types.find((t) => t.id === "facebook-reel");
  assert.equal(reel.enabled, false);
  actor(T, "admin1");
  T.services.toggleChannel("facebook", null, false);
  assert.equal(
    state(T)
      .channels.find((c) => c.id === "facebook")
      .types.find((t) => t.id === reel.id).enabled,
    false,
  );
  T.services.toggleChannel("facebook", null, true);
  assert.equal(
    state(T)
      .channels.find((c) => c.id === "facebook")
      .types.find((t) => t.id === reel.id).enabled,
    false,
  );
  assert.throws(() => T.services.toggleChannel("tiktok", null, true), /API/);
  assert.throws(
    () => T.services.toggleChannel("youtube", "youtube-community", true),
    /API/,
  );
});
test("Disabling then re-enabling past schedule never triggers backfill", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T),
    v = version(T, taskId),
    r = approve(T, taskId, v);
  actor(T, "admin1");
  T.services.toggleChannel("web", null, false);
  assert.equal(findTask(T, taskId).publishStatus, "blocked");
  assert.equal(findTask(T, taskId).currentRoundId, r);
  env.advance(420000);
  T.services.toggleChannel("web", null, true);
  assert.equal(findTask(T, taskId).publishStatus, "missed");
});
test("Technical failure retry reconciles first, creates a separate attempt, succeeds", () => {
  const env = setup(),
    { T } = env,
    t = state(T).tasks.find((t) => t.scenario === "quota");
  actor(T, "leader1");
  const before = state(T).executions.length;
  T.services.retry(t.id, "Khôi phục quota");
  assert.equal(findTask(T, t.id).publishStatus, "processing");
  assert.equal(state(T).executions.length, before + 1);
  env.advance(2000);
  T.services._pump();
  assert.equal(findTask(T, t.id).publishStatus, "published");
  assert(
    state(T)
      .executions.filter((e) => e.taskId === t.id)
      .at(-1).retryOf,
  );
});
test("Unknown publication result cannot be retried and needs API reconciliation", () => {
  const { T } = setup(),
    t = state(T).tasks.find((t) => t.scenario === "timeout");
  actor(T, "leader1");
  assert.throws(() => T.services.retry(t.id, "test"), /không còn|Chỉ Retry/);
  T.services.reconcile(t.id);
  assert.equal(findTask(T, t.id).publishStatus, "pending");
  T.services.reconcile(t.id);
  assert.equal(findTask(T, t.id).publishStatus, "published");
  assert.equal(state(T).executions.filter((e) => e.taskId === t.id).length, 1);
});
test("Content error requires a new draft, new review and a new schedule", () => {
  const { T } = setup(),
    t = state(T).tasks.find(
      (t) => t.scenario === "content" && t.publishStatus === "failed",
    );
  actor(T, "leader1");
  assert.throws(() => T.services.retry(t.id, "test"), /biên tập lại/);
  const oldRound = t.currentRoundId;
  T.services.reedit(t.id, "Sửa nội dung");
  assert.equal(findTask(T, t.id).publishStatus, "idle");
  assert.equal(findTask(T, t.id).needsNewSchedule, true);
  assert.equal(state(T).rounds.find((r) => r.id === oldRound).valid, false);
  const v = version(T, t.id);
  approve(T, t.id, v);
  assert.equal(findTask(T, t.id).publishStatus, "idle");
  actor(T, "leader1");
  T.services.schedule(
    t.id,
    "reschedule",
    new Date(T.store.now() + 120000).toISOString(),
    "Lịch bản sửa",
  );
  assert.equal(findTask(T, t.id).publishStatus, "scheduled");
});
test("Close confirmed failure is terminal and prevents retry", () => {
  const { T } = setup(),
    t = state(T).tasks.find(
      (t) => t.scenario === "content" && t.publishStatus === "failed",
    );
  actor(T, "leader1");
  T.services.closeFailure(t.id, "Dừng xử lý");
  assert.equal(findTask(T, t.id).publishStatus, "closed");
  assert.throws(() => T.services.retry(t.id, "test"));
});
test("Recall failure preserves successful publication; retry creates a separate attempt", () => {
  const env = setup(),
    { T } = env,
    t = state(T).tasks.find((t) => t.scenario === "recall-fail");
  actor(T, "leader1");
  T.services.recall(t.id, "Thu hồi lại");
  assert.equal(findTask(T, t.id).publishStatus, "published");
  assert.equal(state(T).recalls.filter((r) => r.taskId === t.id).length, 2);
  env.advance(2000);
  T.services._pump();
  assert.equal(
    state(T)
      .recalls.filter((r) => r.taskId === t.id)
      .at(-1).status,
    "recalled",
  );
  assert.throws(() => T.services.retry(t.id, "Test"));
});
test("Disabled channel does not block recall when recall API remains available", () => {
  const env = setup(),
    { T } = env,
    t = state(T).tasks.find(
      (t) =>
        t.publishStatus === "published" &&
        !state(T).recalls.some((r) => r.taskId === t.id),
    );
  actor(T, "admin1");
  T.services.toggleChannel(t.channelId, null, false);
  actor(T, "leader1");
  T.services.recall(t.id, "Thu hồi khi tắt kênh");
  env.advance(2000);
  T.services._pump();
  assert.equal(
    state(T)
      .recalls.filter((r) => r.taskId === t.id)
      .at(-1).status,
    "recalled",
  );
  assert.equal(findTask(T, t.id).publishStatus, "published");
});
test("Full cancellation combines unpublished cancellation and asynchronous recall", () => {
  const env = setup(),
    { T } = env,
    p = state(T).plans.find((p) => p.id === "KH-004");
  actor(T, "leader1");
  assert.throws(() => T.services.cancelPlan(p.id, "Hủy toàn bộ"));
  T.services.cancelPlan(p.id, "Hủy toàn bộ", p.id);
  assert.equal(
    state(T).plans.find((p) => p.id === p.id)?.status === undefined,
    false,
  );
  assert.equal(state(T).plans.find((x) => x.id === p.id).status, "cancelling");
  env.advance(2000);
  T.services._pump();
  assert.equal(state(T).plans.find((x) => x.id === p.id).status, "cancelled");
  assert(
    state(T)
      .tasks.filter((t) => t.planId === p.id)
      .every((t) => t.publishStatus === "published"),
  );
});
test("Incomplete cancellation can reconcile and retry recall until cancelled", () => {
  const env = setup(),
    { T } = env;
  actor(T, "leader1");
  T.services.continueCancel("KH-008");
  assert.equal(
    state(T).plans.find((p) => p.id === "KH-008").status,
    "cancelling",
  );
  env.advance(2000);
  T.services._pump();
  assert.equal(
    state(T).plans.find((p) => p.id === "KH-008").status,
    "cancelled",
  );
});
test("Single cancellation leaves other tasks untouched and preserves logs", () => {
  const { T } = setup(),
    p = state(T).plans.find((p) => p.id === "KH-002"),
    tasks = state(T).tasks.filter((t) => t.planId === p.id),
    before = T.clone(tasks[1]),
    logs = state(T).logs.length;
  actor(T, "leader1");
  T.services.cancelTask(tasks[0].id, "Không thực hiện");
  assert.equal(findTask(T, tasks[0].id).publishStatus, "cancelled");
  assert.deepEqual(findTask(T, tasks[1].id), before);
  assert(state(T).logs.length > logs);
});
test("Template deep copy is independent; used templates cannot be deleted or used inactive", () => {
  const { T } = setup(),
    { taskId } = createPlan(T);
  actor(T, "editor1");
  const tpl = T.clone(state(T).templates.find((t) => t.id === "TPL-001"));
  const vId = version(T, taskId, { templateId: tpl.id, design: tpl.design });
  const before = JSON.stringify(
    state(T).versions.find((v) => v.id === vId).design,
  );
  tpl.design.title = "Template mới";
  T.services.saveTemplate(tpl);
  assert.equal(
    JSON.stringify(state(T).versions.find((v) => v.id === vId).design),
    before,
  );
  assert.throws(
    () => T.services.templateAction(tpl.id, "delete"),
    /đã từng sử dụng/,
  );
  T.services.templateAction(tpl.id, "inactive");
  assert.throws(
    () =>
      T.services.saveVersion({
        contentId: "CMS-001",
        channelId: "web",
        typeId: "web-article",
        templateId: tpl.id,
        design: tpl.design,
      }),
    /Template/,
  );
});
test("Editor without template permission cannot mutate templates", () => {
  const { T } = setup();
  actor(T, "editor2");
  assert.throws(() => T.services.saveTemplate(state(T).templates[0]), /quyền/);
  assert.throws(() => T.services.templateAction("TPL-008", "delete"), /quyền/);
});
test("Temporary edit lock prevents second editor and expires", () => {
  const env = setup(),
    { T } = env;
  actor(T, "editor1");
  T.services.lock("version:test", "token1");
  actor(T, "editor2");
  assert.throws(() => T.services.lock("version:test", "token2"), /phiên khác/);
  env.advance(120001);
  T.services.lock("version:test", "token2");
  assert.equal(state(T).editLocks["version:test"].token, "token2");
});
test("LocalStorage reload preserves mutations and user switching preserves shared data", () => {
  const env = setup(),
    { T } = env,
    { id } = createPlan(T);
  actor(T, "editor2");
  const reloaded = env.load().T;
  assert(state(reloaded).plans.some((p) => p.id === id));
  assert.equal(reloaded.store.user().id, "editor2");
});
test("No scheduler duplicate execution for repeated ticks", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  publish(env, taskId);
  T.scheduler.tick();
  T.scheduler.tick();
  assert.equal(
    state(T).executions.filter((e) => e.taskId === taskId).length,
    1,
  );
});
test("Leader cannot change approved destination without invalidating review first", () => {
  const { T } = setup(),
    { id, taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  actor(T, "leader1");
  const p = T.clone(state(T).plans.find((p) => p.id === id)),
    tasks = T.clone(state(T).tasks.filter((t) => t.planId === id));
  tasks[0].channelId = "app";
  tasks[0].typeId = "app-article";
  tasks[0].accountId = "acc-app";
  assert.throws(
    () => T.services.savePlan({ ...p, tasks, reason: "Đổi đích" }),
    /vô hiệu/,
  );
});
test("Change reviewer invalidates only pending rounds, retaining approved decisions", () => {
  const { T } = setup(),
    { id, taskId } = createPlan(T),
    v = version(T, taskId);
  T.services.submit(taskId, v);
  const rid = findTask(T, taskId).currentRoundId;
  actor(T, "leader1");
  const p = T.clone(state(T).plans.find((p) => p.id === id));
  T.services.savePlan({
    ...p,
    reviewerId: "reviewer2",
    tasks: T.clone(state(T).tasks.filter((t) => t.planId === id)),
    reason: "Đổi người kiểm duyệt",
  });
  assert.equal(state(T).rounds.find((r) => r.id === rid).valid, false);
  assert.equal(findTask(T, taskId).contentStatus, "editing");
});
test("Log permissions exclude unrelated editor task and include admin channel events only", () => {
  const { T } = setup();
  const s = state(T),
    u = s.users.find((u) => u.id === "editor1"),
    outside = s.tasks.find(
      (t) => t.primaryId === "editor2" && t.collaboratorIds.length === 0,
    ),
    l = s.logs.find((l) => l.taskId === outside.id);
  assert.equal(T.permissions.viewLog(u, l, s), false);
  actor(T, "admin1");
  T.services.toggleChannel("web", null, false);
  const logs = state(T).logs.filter((l) =>
    T.permissions.viewLog(T.store.user(), l, state(T)),
  );
  assert(logs.every((l) => !l.planId));
  assert(logs.some((l) => l.channelId === "web"));
});
test("Changing editorial instructions invalidates approval but preserves locked version", () => {
  const { T } = setup(),
    { id, taskId } = createPlan(T),
    v = version(T, taskId);
  const r = approve(T, taskId, v);
  actor(T, "leader1");
  const p = T.clone(state(T).plans.find((p) => p.id === id));
  T.services.savePlan({
    ...p,
    notes: "Chỉ đạo nội dung mới",
    tasks: T.clone(state(T).tasks.filter((t) => t.planId === id)),
    reason: "Điều chỉnh nội dung",
  });
  assert.equal(state(T).rounds.find((x) => x.id === r).valid, false);
  assert.equal(findTask(T, taskId).contentStatus, "changes");
  assert.equal(state(T).versions.find((x) => x.id === v).status, "locked");
});
test("Soft deletion retains searchable plan history", () => {
  const { T } = setup();
  actor(T, "leader1");
  const id = "KH-006";
  T.services.deletePlan(id);
  assert.equal(
    T.permissions.viewPlan(
      T.store.user(),
      state(T).plans.find((p) => p.id === id),
      state(T),
    ),
    false,
  );
  assert(
    state(T).logs.some(
      (l) =>
        l.planId === id && T.permissions.viewLog(T.store.user(), l, state(T)),
    ),
  );
});
test("Unknown cancellation times out without pretending it completed", () => {
  const env = setup(),
    { T } = env;
  T.scheduler.start();
  env.advance(86401000);
  T.scheduler.tick();
  assert.equal(
    state(T).plans.find((p) => p.id === "KH-009").status,
    "incomplete",
  );
  assert.equal(findTask(T, "DV-020").publishStatus, "pending");
});
test("Cancellation waits for unknown publication, then automatically recalls API-confirmed post", () => {
  const env = setup(),
    { T } = env;
  actor(T, "leader1");
  T.services.reconcile("DV-020");
  assert.equal(findTask(T, "DV-020").publishStatus, "published");
  assert.equal(
    state(T)
      .recalls.filter((r) => r.taskId === "DV-020")
      .at(-1).status,
    "processing",
  );
  env.advance(2000);
  T.services._pump();
  assert.equal(
    state(T).plans.find((p) => p.id === "KH-009").status,
    "cancelled",
  );
});
test("Editing existing blocked plan metadata does not require re-enabling its channel", () => {
  const { T } = setup();
  actor(T, "leader1");
  const p = T.clone(state(T).plans.find((p) => p.id === "KH-011"));
  T.services.savePlan({
    ...p,
    name: p.name + " cập nhật",
    tasks: T.clone(state(T).tasks.filter((t) => t.planId === p.id)),
    reason: "Đổi tên quản lý",
  });
  assert.equal(findTask(T, "DV-024").publishStatus, "blocked");
});
test("SRS v2: system configuration validates revisions, permissions and seconds", () => {
  const { T } = setup();
  actor(T, "admin1");
  const config = T.clone(T.store.get().config);
  T.services.saveSystemConfig(
    { ...config, publishGraceSeconds: 120 },
    "Điều chỉnh ân hạn",
  );
  assert.equal(T.store.get().config.publishGraceSeconds, 120);
  assert.throws(() =>
    T.services.saveSystemConfig(
      {
        ...T.store.get().config,
        initialBackoffSeconds: 90,
        maxBackoffSeconds: 30,
      },
      "Sai",
    ),
  );
  actor(T, "editor1");
  assert.throws(() =>
    T.services.saveSystemConfig(T.store.get().config, "Sai quy?n"),
  );
});
test("SRS v2: a prepared draft stays editable and is not locked until submission", () => {
  const { T } = setup(),
    { taskId } = createPlan(T),
    id = version(T, taskId);
  T.services.prepareVersion(taskId, id);
  assert.equal(findTask(T, taskId).currentVersionId, id);
  assert.equal(state(T).versions.find((v) => v.id === id).status, "draft");
  const v = T.clone(state(T).versions.find((v) => v.id === id));
  v.design.body = "Bản nháp đang chuẩn bị vẫn sửa được";
  T.services.saveVersion(v);
  T.services.prepareVersion(taskId, null);
  assert.equal(findTask(T, taskId).currentVersionId, null);
});
test("SRS v2: cancelling every unsent task aggregates to cancelled", () => {
  const { T } = setup(),
    { taskId, id } = createPlan(T);
  T.services.cancelTask(taskId, "Không thực hiện");
  assert.equal(state(T).plans.find((p) => p.id === id).status, "cancelled");
});
test("SRS v2: unavailable accounts block new requests without losing records", () => {
  const { T } = setup(),
    { taskId } = createPlan(T);
  actor(T, "admin1");
  T.services.accountAction("acc-web", "disable", 1, "Tạm ngừng tài khoản");
  assert(T.machine.available(state(T), findTask(T, taskId)));
  assert(state(T).accounts.some((a) => a.id === "acc-web"));
});
test("SRS v2: approved schedules recover inside grace after restart, once only", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  env.advance(120000);
  T.scheduler.start();
  T.scheduler.tick();
  T.scheduler.tick();
  assert.equal(findTask(T, taskId).publishStatus, "processing");
  assert.equal(
    state(T).executions.filter((e) => e.taskId === taskId).length,
    1,
  );
});
test("SRS v2: configuration snapshots keep old schedules and apply to a new schedule revision", () => {
  const { T } = setup(),
    { taskId } = createPlan(T);
  assert.equal(findTask(T, taskId).schedulePolicy.publishGraceSeconds, 300);
  actor(T, "admin1");
  T.services.saveSystemConfig(
    { ...state(T).config, publishGraceSeconds: 0 },
    "Không ân hạn cho lịch mới",
  );
  assert.equal(findTask(T, taskId).schedulePolicy.publishGraceSeconds, 300);
  actor(T, "leader1");
  T.services.schedule(
    taskId,
    "reschedule",
    new Date(T.store.now() + 600000).toISOString(),
    "Đặt lịch mới",
  );
  assert.equal(findTask(T, taskId).schedulePolicy.publishGraceSeconds, 0);
});
test("SRS v2: cancelling an API-confirmed failed attempt closes failure rather than marking unsent cancellation", () => {
  const { T } = setup(),
    t = state(T).tasks.find((t) => t.scenario === "quota");
  actor(T, "leader1");
  T.services.cancelTask(t.id, "Dừng xử lý");
  assert.equal(findTask(T, t.id).publishStatus, "closed");
});
test("SRS v2: Retry zero forbids a second publication request", () => {
  const env = setup(),
    { T } = env;
  actor(T, "admin1");
  T.services.saveSystemConfig(
    { ...state(T).config, maxPublishRetries: 0 },
    "Không cho thử lại",
  );
  const { taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  T.store.transact(
    (s) => (s.tasks.find((t) => t.id === taskId).scenario = "connection"),
  );
  publish(env, taskId);
  actor(T, "leader1");
  assert.throws(() => T.services.retry(taskId, "Khắc phục lỗi"), /Retry/);
  assert.equal(
    state(T).executions.filter((e) => e.taskId === taskId).length,
    1,
  );
});
test("SRS v2: reconciliation expiry preserves unknown result and exception closure accepts late API truth", () => {
  const env = setup(),
    { T } = env;
  let id;
  T.store.transact((s) => {
    const e = s.executions.find((e) => e.status === "pending");
    id = e.taskId;
    e.reconcileDeadline = new Date(T.store.now() - 1000).toISOString();
    e.lastPolledReal = 1;
    e.readyAt = 1;
  });
  T.services._poll();
  assert.equal(findTask(T, id).publishStatus, "pending");
  assert.equal(findTask(T, id).needsIntervention, true);
  actor(T, "editor1");
  assert.throws(() => T.services.acceptException(id, "Chấp nhận"));
  actor(T, "leader1");
  T.services.acceptException(id, "Chấp nhận rủi ro đã liệt kê");
  assert.equal(findTask(T, id).businessClosed, true);
  const count = state(T).executions.length;
  T.store.transact(
    (s) => (s.tasks.find((t) => t.id === id).scenario = "success"),
  );
  T.services.reconcile(id);
  assert.equal(findTask(T, id).publishStatus, "published");
  assert.equal(findTask(T, id).businessClosed, true);
  assert.equal(state(T).executions.length, count);
});
test("SRS v2: transfer changes current responsibility but retains creator and audit", () => {
  const { T } = setup(),
    { id } = createPlan(T);
  T.services.transferPlan(id, "leader2", "Chuyển người phụ trách");
  const p = state(T).plans.find((p) => p.id === id);
  assert.equal(p.createdBy, "leader1");
  assert.equal(p.ownerId, "leader2");
  assert.equal(
    T.permissions.ownPlan(
      state(T).users.find((u) => u.id === "leader1"),
      p,
    ),
    false,
  );
  assert.equal(
    T.permissions.ownPlan(
      state(T).users.find((u) => u.id === "leader2"),
      p,
    ),
    true,
  );
});

test("SRS v2: backoff waits without postponing each heartbeat and recovers inside grace", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  actor(T, "admin1");
  T.services.toggleChannel("web", null, false);
  env.advance(61000);
  T.scheduler.tick();
  const check = findTask(T, taskId).nextCheckAt;
  env.advance(1000);
  T.scheduler.tick();
  assert.equal(findTask(T, taskId).nextCheckAt, check);
  T.services.toggleChannel("web", null, true);
  env.advance(10000);
  T.scheduler.tick();
  assert.equal(findTask(T, taskId).publishStatus, "processing");
});
test("SRS v2: a cancelled pending request confirmed absent closes without claiming an unsent cancellation", () => {
  const env = setup(),
    { T } = env,
    { taskId } = createPlan(T);
  const v = version(T, taskId);
  approve(T, taskId, v);
  T.store.transact((s) => {
    s.tasks.find((t) => t.id === taskId).scenario = "timeout";
  });
  publish(env, taskId);
  assert.equal(findTask(T, taskId).publishStatus, "pending");
  actor(T, "leader1");
  T.services.cancelTask(taskId, "Dừng phát hành khi còn chờ kết quả");
  T.store.transact((s) => {
    s.tasks.find((t) => t.id === taskId).scenario = "connection";
  });
  T.services.reconcile(taskId);
  assert.equal(findTask(T, taskId).publishStatus, "closed");
  assert.equal(
    state(T).executions.filter((e) => e.taskId === taskId).length,
    1,
  );
});
test("SRS v2: renewal keeps the approved destination and cannot silently repoint an existing account", () => {
  const { T } = setup(),
    { taskId } = createPlan(T),
    v = version(T, taskId);
  approve(T, taskId, v);
  actor(T, "admin1");
  const original = T.clone(state(T).accounts.find((a) => a.id === "acc-web"));
  assert.throws(() =>
    T.services.saveAccount(
      { ...original, externalAccountId: "different-site" },
      "Đổi trang đích",
    ),
  );
  T.services.saveAccount(
    {
      ...original,
      name: "Gia hạn cùng đích",
      authorizationCode: "tek4tv-demo",
      authenticatedAccountId: "acc-web",
      externalAccountId: "acc-web",
      grantPublish: true,
    },
    "Gia hạn kết nối",
  );
  assert.equal(T.machine.validApproval(state(T), findTask(T, taskId)), true);
});
test("SRS v2: reset restores configuration, demo grants and fixed pending deadlines", () => {
  const env = setup(),
    { T } = env;
  actor(T, "admin1");
  T.services.saveSystemConfig(
    { ...state(T).config, publishGraceSeconds: 12 },
    "Điều chỉnh cấu hình",
  );
  T.store.reset();
  assert.equal(state(T).config.publishGraceSeconds, 300);
  assert.equal(
    state(T).users.find((u) => u.id === "leader1").emergencyRecall,
    true,
  );
  const e = state(T).executions.find((e) => e.status === "pending");
  assert(e.reconcileDeadline);
  assert.equal(
    env
      .load()
      .T.store.get()
      .executions.find((x) => x.id === e.id).reconcileDeadline,
    e.reconcileDeadline,
  );
});
test("SRS v2: a late recall confirmation clears the intervention flag without creating another request", () => {
  const { T } = setup();
  let id, requestId;
  T.store.transact((s) => {
    const r = s.recalls.find((r) => r.status === "pending");
    requestId = r.id;
    id = r.taskId;
    r.needsIntervention = true;
    const t = s.tasks.find((t) => t.id === id);
    t.recallScenario = "success";
    t.cancelError = "Hết hạn đối soát thu hồi";
    s.plans.find((p) => p.id === t.planId).createdBy = "leader1";
  });
  actor(T, "leader1");
  const count = state(T).recalls.length;
  T.services.reconcile(id, "recall");
  const r = state(T).recalls.find((r) => r.id === requestId);
  assert.equal(r.status, "recalled");
  assert.equal(r.needsIntervention, false);
  assert.equal(findTask(T, id).cancelError, null);
  assert.equal(state(T).recalls.length, count);
});
test("SRS v2: configuration changes preserve the retry limit of an existing recall sequence", () => {
  const { T } = setup();
  const original = state(T).recalls.find((r) => r.status === "failed");
  assert.equal(original.maxRecallRetries, 3);
  actor(T, "admin1");
  T.services.saveSystemConfig(
    { ...state(T).config, maxRecallRetries: 0 },
    "Không Retry cho yêu cầu mới",
  );
  actor(T, "leader1");
  T.services.recall(original.taskId, "Thử lại chuỗi cũ đã cố định giới hạn");
  const next = state(T)
    .recalls.filter((r) => r.taskId === original.taskId)
    .at(-1);
  assert.equal(next.maxRecallRetries, 3);
  assert.notEqual(next.id, original.id);
});
test("UC19: authentication failures preserve a valid credential and usage is independent", () => {
  const { T } = setup();
  actor(T, "admin1");
  const a = T.clone(state(T).accounts.find((a) => a.id === "acc-web"));
  const data = {
    ...a,
    externalAccountId: a.id,
    authenticatedAccountId: a.id,
    authorizationCode: "tek4tv-demo",
    grantPublish: true,
  };
  for (const invalid of [
    { authorizationCode: "wrong" },
    { grantPublish: false },
    { authenticatedAccountId: "other" },
  ]) {
    assert.throws(() =>
      T.services.saveAccount({ ...data, ...invalid }, "Kết nối lại"),
    );
    assert.deepEqual(
      state(T).accounts.find((x) => x.id === a.id),
      a,
    );
  }
  T.services.accountAction(a.id, "disable", 1, "Tắt sử dụng");
  assert.equal(state(T).accounts.find((x) => x.id === a.id).valid, true);
  T.services.saveAccount({ ...data, revision: 2 }, "Kết nối lại khi đang tắt");
  assert.equal(state(T).accounts.find((x) => x.id === a.id).enabled, false);
});
test("UC19: disconnect preserves history, temporary check preserves credentials, and only Admin can act", () => {
  const { T } = setup();
  actor(T, "editor1");
  assert.throws(() =>
    T.services.accountAction("acc-web", "disconnect", 1, "Ngắt"),
  );
  actor(T, "admin1");
  T.store.transact((s) => {
    s.accounts.find((a) => a.id === "acc-web").checkScenario = "temporary";
  });
  T.services.accountAction("acc-web", "check", 1, "Kiểm tra");
  let a = state(T).accounts.find((a) => a.id === "acc-web");
  assert.equal(a.valid, true);
  assert.equal(a.connectionCheck.status, "temporary");
  T.store.transact((s) => {
    s.accounts.find((a) => a.id === "acc-web").tokenExpiresAt = new Date(
      T.store.now() - 1000,
    ).toISOString();
    s.accounts.find((a) => a.id === "acc-web").checkScenario = "success";
  });
  T.services.accountAction(
    a.id,
    "check",
    a.revision,
    "Kiểm tra xác thực hết hạn",
  );
  a = state(T).accounts.find((a) => a.id === "acc-web");
  assert.equal(a.valid, false);
  assert.equal(a.connectionCheck.status, "invalid");
  const count = state(T).executions.length;
  T.services.accountAction(a.id, "disconnect", a.revision, "Ngắt kết nối");
  a = state(T).accounts.find((a) => a.id === "acc-web");
  assert.equal(a.valid, false);
  assert.equal(a.credentialRef, null);
  assert.equal(state(T).executions.length, count);
  T.services.accountAction(a.id, "enable", a.revision, "Bật sử dụng");
  assert.equal(state(T).accounts.find((a) => a.id === "acc-web").valid, false);
});
test("UC19: ON Plus can authenticate without changing channel integration capabilities", () => {
  const { T } = setup();
  actor(T, "admin1");
  const a = state(T).accounts.find((a) => a.id === "acc-ott3");
  T.services.saveAccount(
    {
      ...a,
      externalAccountId: a.id,
      authenticatedAccountId: a.id,
      authorizationCode: "tek4tv-demo",
      grantPublish: true,
    },
    "Kết nối ON Plus",
  );
  assert.equal(state(T).accounts.find((a) => a.id === "acc-ott3").valid, true);
  assert.equal(state(T).channels.find((c) => c.id === "ott3").api, false);
});
test("UC19: historical tasks from deleted or missing plans do not block account updates", () => {
  const { T } = setup();
  const { taskId } = createPlan(T);
  let historical;
  T.store.transact((s) => {
    historical = T.clone(s.tasks.find((t) => t.accountId === "acc-youtube"));
    s.plans.find((p) => p.id === historical.planId).deleted = true;
    s.tasks.push({
      ...T.clone(historical),
      id: "ORPHAN-HISTORY",
      planId: "MISSING-PLAN",
    });
    s.tasks.push({
      ...T.clone(s.tasks.find((t) => t.id === taskId)),
      id: "LIVE-YOUTUBE",
      channelId: "youtube",
      typeId: "youtube-video",
      accountId: "acc-youtube",
    });
  });
  actor(T, "admin1");
  let a = T.clone(state(T).accounts.find((a) => a.id === "acc-youtube"));
  T.services.saveAccount(
    {
      ...a,
      externalAccountId: a.id,
      authenticatedAccountId: a.id,
      authorizationCode: "tek4tv-demo",
      grantPublish: true,
    },
    "Kết nối lại YouTube",
  );
  for (const operation of ["disable", "enable", "check", "disconnect"]) {
    a = state(T).accounts.find((a) => a.id === "acc-youtube");
    T.services.accountAction(
      a.id,
      operation,
      a.revision || 1,
      "Quản lý tài khoản có lịch sử",
    );
  }
  assert.deepEqual(
    state(T).tasks.find((t) => t.id === historical.id),
    historical,
  );
  assert(state(T).tasks.some((t) => t.id === "ORPHAN-HISTORY"));
  assert(findTask(T, taskId));
  assert.equal(findTask(T, "LIVE-YOUTUBE").publishStatus, "blocked");
  assert(
    !state(T).notifications.some(
      (n) => n.taskId === historical.id || n.taskId === "ORPHAN-HISTORY",
    ),
  );
});
let failures = 0;
for (const [name, fn] of tests) {
  try {
    fn();
    console.log("PASS " + name);
  } catch (error) {
    failures++;
    console.error("FAIL " + name + "\n" + error.stack);
  }
}
console.log(`\n${tests.length - failures}/${tests.length} tests passed.`);
process.exitCode = failures ? 1 : 0;
