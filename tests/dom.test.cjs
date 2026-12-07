/* Optional DOM integration suite. See README for the isolated test-runtime setup. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const { JSDOM } = require(
  process.env.TEK4_JSDOM_PATH || "../.work/test-runtime/node_modules/jsdom",
);
const root = path.join(__dirname, "..");
function setup() {
  const errors = [];
  const dom = new JSDOM(
    fs.readFileSync(path.join(root, "index.html"), "utf8"),
    {
      url: "https://tek4tv.test/index.html",
      runScripts: "outside-only",
      pretendToBeVisual: true,
    },
  );
  const w = dom.window;
  w.console.error = (...args) => errors.push(args.map(String).join(" "));
  w.addEventListener("error", (e) => errors.push(e.message));
  w.setInterval = () => 1;
  w.clearInterval = () => {};
  w.HTMLElement.prototype.scrollIntoView = function () {};
  w.HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  w.HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
    this.dispatchEvent(new w.Event("close"));
  };
  w.HTMLMediaElement.prototype.play = function () {
    return Promise.resolve();
  };
  w.HTMLMediaElement.prototype.pause = function () {};
  w.URL.createObjectURL = () => "blob:test";
  w.URL.revokeObjectURL = () => {};
  const files = [...w.document.querySelectorAll("script[src]")].map((s) =>
    s.getAttribute("src"),
  );
  files.forEach((file) =>
    w.eval(
      fs.readFileSync(path.join(root, file), "utf8") +
        "\n//# sourceURL=" +
        file,
    ),
  );
  const q = (selector, scope = w.document) => {
    const el = scope.querySelector(selector);
    assert(el, "Element not found: " + selector);
    return el;
  };
  const click = (selector, scope) => q(selector, scope).click();
  const fill = (selector, value, scope) => {
    const el = q(selector, scope);
    el.value = value;
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
    el.dispatchEvent(new w.Event("change", { bubbles: true }));
    return el;
  };
  const user = (id) => fill("#demo-user", id);
  const dialog = () => [...w.document.querySelectorAll("dialog[open]")].at(-1);
  return {
    w,
    T: w.Tek,
    q,
    click,
    fill,
    user,
    dialog,
    errors,
    close: () => dom.window.close(),
  };
}
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
test("All permitted screens render for all seven demo accounts without JS errors", (env) => {
  const { T, user, q } = env;
  for (const u of T.store.get().users) {
    user(u.id);
    for (const page of T.permissions.menus(T.store.user())) {
      T.app.navigate(page);
      assert(q("h1#page-title").textContent);
      assert(!q("#app").textContent.includes("Không thể mở nội dung"));
      T.app.setFilter("q", "zzzz no results");
      assert(!q("#app").textContent.includes("Không thể mở nội dung"));
      T.app.filters[page] = {};
      T.app.render();
    }
  }
});
test("Planning form creates and assigns real shared tasks; modal closes", (env) => {
  const { T, q, click, fill, dialog } = env;
  const before = T.store.get().plans.length;
  click('[data-action="new-plan"]');
  const d = dialog();
  fill('[name="name"]', "Kế hoạch tạo từ DOM", d);
  click('[data-action="add-task"]', d);
  assert.equal(d.querySelectorAll(".plan-task-form").length, 2);
  click('[data-action="assign-plan"]', d);
  assert.equal(T.store.get().plans.length, before + 1);
  const p = T.store.get().plans.at(-1);
  assert.equal(p.status, "assigned");
  assert.equal(T.store.get().tasks.filter((t) => t.planId === p.id).length, 2);
  assert(!env.w.document.querySelector("dialog"));
  assert(q("#app").textContent.includes("Kế hoạch"));
});
test("Search, pagination, filters and empty state are interactive", async (env) => {
  const { T, fill, click, q } = env;
  click('[data-action="page"][data-page="2"]');
  assert.equal(T.app.filters.plans.page, 2);
  click('[data-action="advanced-filters"]');
  assert(q(".advanced-filters").classList.contains("open"));
  fill('[data-filter="status"]', "draft");
  assert.equal(q("tbody").querySelectorAll("tr").length, 2);
  fill('[data-filter="q"]', "not-a-real-plan");
  await pause(250);
  assert(q(".empty").textContent.includes("Không tìm thấy"));
  click('[data-action="clear-filters"]');
  assert(q("tbody").querySelectorAll("tr").length > 0);
});
test("Version template selection persists and Editor saves/restores edited text", async (env) => {
  const { T, user, click, fill, dialog, q } = env;
  user("editor1");
  click('[data-action="new-version"]');
  let d = dialog();
  fill('[name="method"]', "template", d);
  fill('[name="source"]', "TPL-001", d);
  assert.equal(q('[name="source"]', d).value, "TPL-001");
  click('[data-action="open-version-editor"]', d);
  d = dialog();
  assert(d.classList.contains("editor-dialog"));
  fill('[name="design-title"]', "Tiêu đề sửa trong DOM", d);
  fill('[name="design-body"]', "Nội dung phiên bản đã chỉnh sửa.", d);
  click('[data-action="editor-bold"]', d);
  click('[data-action="editor-save"]', d);
  await pause(650);
  const v = T.store.get().versions.at(-1);
  assert.equal(v.design.title, "Tiêu đề sửa trong DOM");
  assert(v.design.bold);
  assert.equal(v.design.body, "Nội dung phiên bản đã chỉnh sửa.");
  assert(T.store.get().templates.find((t) => t.id === "TPL-001").usedEver);
  click('[data-action="editor-close"]', d);
  T.editor.open("version", v);
  d = dialog();
  assert.equal(q('[name="design-title"]', d).value, "Tiêu đề sửa trong DOM");
  assert.equal(
    q('[name="design-body"]', d).value,
    "Nội dung phiên bản đã chỉnh sửa.",
  );
  click('[data-action="editor-close"]', d);
});
test("Template copy source is selectable and saved clone remains independent", async (env) => {
  const { T, user, click, fill, dialog, q } = env;
  user("editor1");
  T.app.navigate("templates");
  click('[data-action="new-template"]');
  let d = dialog();
  fill('[name="name"]', "Template mới từ DOM", d);
  fill('[name="method"]', "copy", d);
  fill('[name="source"]', "TPL-001", d);
  assert.equal(q('[name="source"]', d).value, "TPL-001");
  click('[data-action="open-template-editor"]', d);
  d = dialog();
  fill('[name="design-title"]', "Bản sao độc lập", d);
  click('[data-action="editor-save"]', d);
  await pause(650);
  assert.equal(T.store.get().templates.at(-1).design.title, "Bản sao độc lập");
  assert.equal(
    T.store.get().templates.find((t) => t.id === "TPL-001").design.title,
    "Tiêu đề bản tin",
  );
});
test("Image Editor changes text, adds layers, supports undo/redo and saves position", async (env) => {
  const { T, user, click, fill, dialog, q } = env;
  user("editor1");
  const tpl = T.store.get().templates.find((t) => t.id === "TPL-002");
  T.editor.open("template", tpl);
  const d = dialog();
  fill('[name="layer-text"]', "Tin ảnh đã chỉnh", d);
  fill('[name="layer-x"]', "25", d);
  fill('[name="layer-y"]', "40", d);
  click('[data-action="editor-add-text"]', d);
  assert.equal(d.querySelectorAll("[data-layer]").length, 2);
  click('[data-action="editor-undo"]', d);
  assert.equal(d.querySelectorAll("[data-layer]").length, 1);
  click('[data-action="editor-redo"]', d);
  assert.equal(d.querySelectorAll("[data-layer]").length, 2);
  click('[data-action="editor-save"]', d);
  await pause(650);
  const saved = T.store.get().templates.find((t) => t.id === tpl.id);
  assert.equal(saved.design.title, "Tin ảnh đã chỉnh");
  assert.equal(saved.design.layers[0].x, 25);
  assert.equal(saved.design.layers[0].y, 40);
});
test("Video and print Editors expose only relevant controls and retain timeline/layout", async (env) => {
  const { T, user, click, fill, dialog, q } = env;
  user("editor1");
  for (const id of ["TPL-003", "TPL-004"]) {
    T.editor.open(
      "template",
      T.store.get().templates.find((t) => t.id === id),
    );
    const d = dialog();
    if (id === "TPL-003") {
      assert(q("#timeline-track", d));
      assert.equal(d.querySelector('[name="design-body"]'), null);
      fill('[data-design="trimStart"]', "2", d);
      fill('[data-design="trimEnd"]', "20", d);
      click('[data-action="editor-asset"][data-id="asset-audio"]', d);
      assert.equal(d.querySelectorAll(".timeline-clip").length, 2);
    } else {
      assert.equal(d.querySelector("#timeline-track"), null);
      fill('[data-design="columns"]', "3", d);
      fill('[data-design="pageSize"]', "A3", d);
    }
    click('[data-action="editor-save"]', d);
    await pause(650);
    const saved = T.store.get().templates.find((t) => t.id === id);
    if (id === "TPL-003") {
      assert.equal(saved.design.trimStart, 2);
      assert.equal(saved.design.clips.length, 2);
    } else {
      assert.equal(saved.design.columns, 3);
      assert.equal(saved.design.pageSize, "A3");
    }
    click('[data-action="editor-close"]', d);
  }
});
test("Task drawer buttons open real submission and reviewer forms", (env) => {
  const { T, user, click, fill, dialog, q } = env;
  user("editor1");
  T.app.filters.content = { tab: "tasks" };
  T.app.render();
  T.monitor.detail("DV-001");
  let d = dialog();
  click('[data-action="submit-task"]', d);
  d = dialog();
  const version = T.store
    .get()
    .versions.find((v) => v.taskContextId === "DV-001");
  fill('[name="version"]', version.id, d);
  assert(
    q("#submission-preview", d).textContent.includes(version.design.title),
  );
  click('[data-action="send-review"]', d);
  assert.equal(
    T.store.get().tasks.find((t) => t.id === "DV-001").contentStatus,
    "review",
  );
  user("reviewer1");
  T.monitor.detail("DV-001");
  d = dialog();
  click('[data-action="review-task"]', d);
  d = dialog();
  click('[data-action="approve-review"]', d);
  assert.equal(
    T.store.get().tasks.find((t) => t.id === "DV-001").contentStatus,
    "approved",
  );
});
test("Calendar day/week/month, detail panel and reschedule modal render correctly", (env) => {
  const { T, click, fill, dialog, q } = env;
  T.app.navigate("calendar");
  click('[data-action="calendar-mode"][data-value="week"]');
  assert(q(".calendar-week"));
  click('[data-action="calendar-mode"][data-value="day"]');
  assert(q(".calendar-day-view"));
  click('[data-action="calendar-mode"][data-value="month"]');
  click('[data-action="calendar-task"]');
  assert(q(".calendar-detail"));
  const b = env.w.document.querySelector(
    '.calendar-detail [data-action="reschedule-task"]',
  );
  if (b) {
    b.click();
    assert(q('[name="new-date"]', dialog()));
  }
});
function crowdedCalendar(T) {
  const date = "2026-12-10";
  let planId, channelId;
  T.store.transact((s) => {
    const plan = s.plans.find(
        (p) => p.status === "assigned" && p.createdBy === "leader1",
      ),
      base = s.tasks.find((t) => t.planId === plan.id);
    planId = plan.id;
    channelId = base.channelId;
    plan.name = "Tiêu đề kế hoạch dài để kiểm tra ô lịch cố định ".repeat(4);
    for (let i = 0; i < 8; i++)
      s.tasks.push({
        ...base,
        id: "CAL-" + i,
        schedule: date + "T" + String(i + 9).padStart(2, "0") + ":00:00+07:00",
        publishStatus: i < 2 ? "idle" : "paused",
      });
  });
  return { date, planId, channelId };
}

test("Calendar fixed cells limit previews and open the selected day with all matching tasks", (env) => {
  const { T, q, click, w } = env,
    { date, planId, channelId } = crowdedCalendar(T);
  for (const mode of ["month", "week"]) {
    T.app.filters.calendar = { date, mode, plan: planId, channel: channelId };
    T.app.navigate("calendar");
    const cell = q(
      `.calendar-cell [data-action="calendar-date"][data-date="${date}"]`,
    ).closest(".calendar-cell");
    assert.equal(cell.querySelectorAll(".calendar-event").length, 2);
    const more = q('[data-action="calendar-more"]', cell);
    assert(more.textContent.includes("6"));
    assert(more.getAttribute("aria-label").includes("10/12/2026"));
    click('[data-action="calendar-task"]', cell);
    assert(q(".calendar-detail"));
    q(`[data-action="calendar-more"][data-date="${date}"]`).click();
    assert.equal(T.app.filters.calendar.mode, "day");
    assert.equal(T.app.filters.calendar.date, date);
    assert.equal(T.app.filters.calendar.plan, planId);
    assert.equal(T.app.filters.calendar.channel, channelId);
    assert.equal(w.document.querySelector(".calendar-detail"), null);
    assert.equal(
      q(".calendar-day-view").querySelectorAll(".calendar-event").length,
      8,
    );
    assert.equal(
      q('.calendar-day-view [data-action="calendar-task"]').dataset.id,
      "CAL-0",
    );
    assert.equal(w.document.activeElement, q(".calendar-toolbar h2"));
  }
});

test("Calendar fixed cells show no more button when filtered tasks fit or the date is empty", (env) => {
  const { T, q, w } = env,
    { date, planId } = crowdedCalendar(T);
  T.app.filters.calendar = {
    date,
    mode: "month",
    plan: planId,
    status: "idle",
  };
  T.app.navigate("calendar");
  const cell = q(`.calendar-cell [data-date="${date}"]`).closest(
    ".calendar-cell",
  );
  assert.equal(cell.querySelectorAll(".calendar-event").length, 2);
  assert.equal(w.document.querySelector('[data-action="calendar-more"]'), null);
  T.app.setFilter("status", "paused");
  assert(q('[data-action="calendar-more"]').textContent.includes("4"));
  T.app.setFilter("status", "published");
  assert.equal(
    q(`.calendar-cell [data-date="${date}"]`)
      .closest(".calendar-cell")
      .querySelectorAll(".calendar-event").length,
    0,
  );
  assert.equal(w.document.querySelector('[data-action="calendar-more"]'), null);
});

test("Channel settings use collapsible channel rows and retain expanded rows after configuration changes", (env) => {
  const { T, user, q, click, dialog, w } = env;
  user("admin1");
  const rows = [...w.document.querySelectorAll("details.channel-settings")];
  assert.equal(rows.length, T.store.get().channels.length);
  assert(rows.every((row) => !row.open));
  const facebook = q('.channel-settings[data-channel="facebook"]');
  q("summary", facebook).click();
  assert(facebook.open);
  assert.equal(
    facebook.querySelectorAll("tbody tr").length,
    T.store.get().channels.find((c) => c.id === "facebook").types.length,
  );
  click('[data-action="toggle-type"][data-type="facebook-reel"]', facebook);
  assert.equal(
    T.store
      .get()
      .channels.find((c) => c.id === "facebook")
      .types.find((t) => t.id === "facebook-reel").enabled,
    false,
  );
  click('[data-action="confirm-run"]', dialog());
  assert(q('.channel-settings[data-channel="facebook"]').open);
  assert.equal(
    T.store
      .get()
      .channels.find((c) => c.id === "facebook")
      .types.find((t) => t.id === "facebook-reel").enabled,
    true,
  );
  const web = q('.channel-settings[data-channel="web"]');
  q("summary", web).click();
  click('[data-action="toggle-channel"]', web);
  click('[data-action="confirm-run"]', dialog());
  assert(q('.channel-settings[data-channel="web"]').open);
  assert(
    q('.channel-settings[data-channel="web"] [data-action="toggle-type"]')
      .disabled,
  );
  assert(q('.channel-settings[data-channel="facebook"]').open);
  const unsupported = T.store.get().channels.find((c) => !c.api);
  if (unsupported)
    assert(
      q(
        `.channel-settings[data-channel="${unsupported.id}"] [data-action="toggle-channel"]`,
      ).disabled,
    );
});

test("Admin channel switch requires confirmation and updates shared state", (env) => {
  const { T, user, click, dialog } = env;
  user("admin1");
  const c = T.store.get().channels.find((c) => c.id === "web");
  assert.equal(c.enabled, true);
  click('[data-action="toggle-channel"][data-channel="web"]');
  assert.equal(
    T.store.get().channels.find((c) => c.id === "web").enabled,
    true,
  );
  click('[data-action="confirm-run"]', dialog());
  assert.equal(
    T.store.get().channels.find((c) => c.id === "web").enabled,
    false,
  );
  assert(T.store.get().logs.some((l) => l.event === "Tắt cấu hình kênh"));
});
test("Semantic tables and labeled controls are present; rendered input is escaped", (env) => {
  const { T, q } = env;
  for (const page of ["plans", "monitor", "logs"]) {
    T.app.navigate(page);
    for (const table of env.w.document.querySelectorAll(".data-table")) {
      assert(table.querySelector("caption"));
      assert(
        [...table.querySelectorAll("th")].every(
          (th) => th.getAttribute("scope") === "col",
        ),
      );
    }
  }
  const value = "<img src=x onerror=alert(1)>";
  const html = T.ui.esc(value);
  assert(!html.includes("<img"));
  assert.equal(T.ui.safeURL("javascript:alert(1)"), "");
});
test("Live plan drawers refresh after transitions and close safely after soft deletion", (env) => {
  const { T, dialog } = env;
  T.plans.detail("KH-002");
  T.services.cancelTask("DV-004", "Hủy đầu việc thử");
  assert(dialog().textContent.includes("Đã hủy"));
  dialog().close();
  T.plans.detail("KH-006");
  T.services.deletePlan("KH-006");
  assert.equal(env.w.document.querySelector("dialog[open]"), null);
});
test("Every rendered select uses the shared searchable picker, including dynamic forms and Editor", async (env) => {
  const { T, user, click, dialog, w } = env;
  const checkSelects = () => {
    for (const select of w.document.querySelectorAll("select"))
      assert(
        select
          .closest(".search-select")
          ?.querySelector(".search-select-trigger"),
        "Unenhanced select: " + select.outerHTML,
      );
  };
  for (const u of T.store.get().users) {
    user(u.id);
    for (const page of T.permissions.menus(T.store.user())) {
      T.app.navigate(page);
      checkSelects();
    }
  }
  user("leader1");
  click('[data-action="new-plan"]');
  checkSelects();
  click('[data-action="add-task"]', dialog());
  await pause(0);
  checkSelects();
  dialog().close();
  user("editor1");
  click('[data-action="new-version"]');
  checkSelects();
  dialog().close();
  T.templates.form();
  checkSelects();
  dialog().close();
  T.editor.open("template", T.store.get().templates[0]);
  await pause(0);
  checkSelects();
  dialog().close();
});
test("Picker has a fixed search row and only its five-row options viewport scrolls", (env) => {
  const { click, q, w } = env;
  click("#demo-user + .search-select-trigger");
  const popup = q(".search-select-popup:not([hidden])"),
    list = q(".search-select-options", popup),
    search = q(".search-select-search", popup);
  assert(!list.contains(search));
  assert.equal(list.children.length, 7);
  assert.equal(list.style.getPropertyValue("--visible-options"), "5");
  assert.equal(w.document.activeElement, search);
  list.scrollTop = 80;
  list.dispatchEvent(new w.Event("scroll", { bubbles: false }));
  assert.equal(popup.hidden, false);
  assert.equal(w.document.activeElement, search);
  assert.equal(
    q("#demo-user + .search-select-trigger").getAttribute("aria-expanded"),
    "true",
  );
});
test("Searching names is accent-insensitive, does not select automatically, and updates dependent options", async (env) => {
  const { T, click, fill, dialog, q, w } = env;
  click('[data-action="new-plan"]');
  const d = dialog();
  const select = q('[name="contentId"]', d),
    before = select.value;
  select.nextElementSibling.click();
  const popup = q(".search-select-popup:not([hidden])");
  fill(".search-select-search", "ha noi", popup);
  assert.equal(q(".search-select-options", popup).children.length, 1);
  assert.equal(select.value, before);
  q('[role="option"]', popup).click();
  assert.equal(select.value, "CMS-005");
  assert(
    q('[name="contentId"] + .search-select-trigger', d).textContent.includes(
      "Hà Nội",
    ),
  );
  const channel = q('.plan-task-form [name="channelId"]', d);
  channel.nextElementSibling.click();
  const channelPopup = q(".search-select-popup:not([hidden])");
  fill(".search-select-search", "facebook", channelPopup);
  q('[role="option"]', channelPopup).click();
  await pause(0);
  const type = q('.plan-task-form [name="typeId"]', d);
  assert(type.value.startsWith("facebook-"));
  assert(
    type.nextElementSibling.textContent.includes(
      type.selectedOptions[0].textContent,
    ),
  );
});
test("Keyboard navigation, empty search, dismissal and disabled controls preserve selection", (env) => {
  const { w, q, click, fill } = env,
    select = q("#demo-user"),
    trigger = select.nextElementSibling,
    before = select.value;
  trigger.click();
  let popup = q(".search-select-popup:not([hidden])"),
    search = q(".search-select-search", popup);
  fill(".search-select-search", "do ngoc linh", popup);
  assert(q('[role="option"]', popup).textContent.includes("Đỗ Ngọc Linh"));
  fill(".search-select-search", "zzzz no such user", popup);
  assert(q(".search-select-empty", popup));
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(select.value, before);
  assert.equal(w.document.activeElement, trigger);
  trigger.click();
  popup = q(".search-select-popup:not([hidden])");
  search = q(".search-select-search", popup);
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "ArrowDown",
      bubbles: true,
      cancelable: true,
    }),
  );
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(env.T.store.user().id, "editor1");
  const fixture = w.document.createElement("select");
  fixture.disabled = true;
  fixture.innerHTML = "<option>Không khả dụng</option>";
  w.document.body.append(fixture);
  env.T.searchSelect.enhance(fixture);
  assert(fixture.nextElementSibling.disabled);
  fixture.nextElementSibling.click();
  assert.equal(
    w.document.querySelector(".search-select-popup:not([hidden])"),
    null,
  );
});
test("Collaborators support inline search, checked choices, removable chips and keyboard selection", async (env) => {
  const { click, q, fill, dialog, w } = env;
  click('[data-action="new-plan"]');
  const d = dialog(),
    select = q('[name="collaborators"][multiple]', d),
    wrapper = select.closest(".search-select"),
    search = q("input.search-select-search", wrapper);
  search.focus();
  const popup = q(".search-select-popup:not([hidden])");
  assert.equal(
    q('[role="listbox"]', popup).getAttribute("aria-multiselectable"),
    "true",
  );
  assert(!popup.contains(search));
  w.document.dispatchEvent(new w.Event("scroll"));
  assert.equal(
    popup.hidden,
    false,
    "Scrolling the form must keep the inline picker anchored and open",
  );
  fill("input.search-select-search", "thu ha", wrapper);
  assert.equal(popup.querySelectorAll('[role="option"]').length, 1);
  q('[role="option"]', popup).click();
  await pause(0);
  assert.equal(search.value, "thu ha");
  assert.equal(popup.hidden, false);
  assert.equal(
    q('[role="option"]', popup).getAttribute("aria-selected"),
    "true",
  );
  fill("input.search-select-search", "hoang nam", wrapper);
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
      isComposing: true,
    }),
  );
  assert.equal(
    select.selectedOptions.length,
    1,
    "IME composition must not toggle a choice",
  );
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Enter",
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(select.selectedOptions.length, 2);
  assert.equal(wrapper.querySelectorAll(".search-select-chip").length, 2);
  q('[role="option"]', popup).click();
  assert.equal(select.selectedOptions.length, 1);
  q('[role="option"]', popup).click();
  assert.equal(
    select.selectedOptions.length,
    2,
    "Selecting again must not duplicate a chip",
  );
  q(
    '.search-select-chip button[aria-label="Bỏ chọn Trần Thu Hà"]',
    wrapper,
  ).click();
  assert.deepEqual(
    [...select.selectedOptions].map((o) => o.value),
    ["editor2"],
  );
  fill("input.search-select-search", "", wrapper);
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Backspace",
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(select.selectedOptions.length, 0);
  search.dispatchEvent(
    new w.KeyboardEvent("keydown", {
      key: "Escape",
      bubbles: true,
      cancelable: true,
    }),
  );
  assert.equal(search.getAttribute("aria-expanded"), "false");
  assert.equal(w.document.activeElement, search);
});

test("Multiple collaborators survive task redraw and save/reopen, and frozen assignments cannot change", async (env) => {
  const { T, click, q, fill, dialog, w } = env;
  T.store.transact((s) =>
    s.users.push({ id: "editor3", role: "editor", name: "BTV thử nghiệm" }),
  );
  click('[data-action="new-plan"]');
  let d = dialog();
  fill('[name="name"]', "Kế hoạch nhiều BTV", d);
  const select = q('[name="collaborators"][multiple]', d),
    wrapper = select.closest(".search-select"),
    search = q("input.search-select-search", wrapper);
  search.focus();
  for (const name of ["hoang nam", "thu nghiem"]) {
    fill("input.search-select-search", name, wrapper);
    q('.search-select-popup:not([hidden]) [role="option"]').click();
  }
  click('[data-action="add-task"]', d);
  await pause(0);
  assert.equal(q('[name="collaborators"]', d).selectedOptions.length, 2);
  click('[data-action="save-draft"]', d);
  const plan = T.store.get().plans.at(-1),
    task = T.store.get().tasks.find((t) => t.planId === plan.id);
  assert.deepEqual(Array.from(task.collaboratorIds), ["editor2", "editor3"]);
  d = T.plans.form(plan.id);
  assert.equal(
    d.querySelectorAll(".plan-task-form:first-child .search-select-chip")
      .length,
    2,
  );
  d.close();
  T.store.transact((s) => {
    s.plans.find((p) => p.id === plan.id).status = "assigned";
    s.tasks.find((t) => t.id === task.id).publishStatus = "published";
  });
  d = T.plans.form(plan.id);
  const frozen = q('[name="collaborators"]', d).closest(".search-select");
  assert(q("input.search-select-search", frozen).disabled);
  assert([...frozen.querySelectorAll("button")].every((b) => b.disabled));
  q("input.search-select-search", frozen).click();
  assert.equal(
    w.document.querySelector(".search-select-popup:not([hidden])"),
    null,
  );
  assert.equal(q('[name="collaborators"]', d).selectedOptions.length, 2);
});

test("Uploaded resources appear first in the Editor asset list", async (env) => {
  const { T, user, q, dialog, w } = env;
  user("editor1");
  T.editor.open("template", T.store.get().templates[0]);
  const input = q('[name="media-upload"]', dialog());
  const file = new w.File(
    [
      Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zl1sAAAAASUVORK5CYII=",
        "base64",
      ),
    ],
    "anh-moi.png",
    { type: "image/png" },
  );
  Object.defineProperty(input, "files", { value: [file] });
  input.dispatchEvent(new w.Event("change", { bubbles: true }));
  for (
    let attempt = 0;
    attempt < 20 && T.store.get().assets.at(-1).name !== file.name;
    attempt++
  )
    await pause(50);
  assert.equal(q(".error-box", dialog()).textContent, "");
  const asset = T.store.get().assets.at(-1);
  assert.equal(asset.name, "anh-moi.png");
  assert.equal(
    q('#editor-assets [data-action="editor-asset"]', dialog()).dataset.id,
    asset.id,
  );
  assert(Number.isFinite(Date.parse(asset.createdAt)));
});

test("Newest-first ordering uses creation instants, resolves ties and preserves stored order", (env) => {
  const { T } = env;
  const items = [
    {
      id: "old",
      createdAt: "2026-12-01T00:00:00Z",
      updatedAt: "2026-12-06T00:00:00Z",
    },
    { id: "offset", createdAt: "2026-12-05T08:00:00+07:00" },
    { id: "new", createdAt: "2026-12-05T02:00:00Z" },
    { id: "tie", createdAt: "2026-12-05T02:00:00Z" },
    { id: "legacy", updatedAt: "2026-12-04T00:00:00Z" },
    { id: "unknown", createdAt: "invalid" },
  ];
  const snapshot = JSON.stringify(items);
  assert.deepEqual(
    Array.from(T.ui.newestFirst(items), (item) => item.id),
    ["tie", "new", "offset", "legacy", "old", "unknown"],
  );
  assert.equal(JSON.stringify(items), snapshot);
  assert.deepEqual(Array.from(T.ui.newestFirst([])), []);
});

test("Entity lists sort before pagination and include legacy tasks in newest-first order", (env) => {
  const { T, q, user } = env;
  const expected = {};
  T.store.transact((s) => {
    const plan = s.plans.find((p) => p.id === "KH-002");
    plan.createdAt = "2090-01-01T00:00:00Z";
    const tasks = s.tasks.filter((t) => t.planId === plan.id);
    tasks.forEach((t) => delete t.createdAt);
    const version = s.versions.at(-1),
      template = s.templates.at(-1);
    version.createdAt = "2092-01-01T00:00:00Z";
    template.createdAt = "2093-01-01T00:00:00Z";
    Object.assign(expected, {
      plan: plan.id,
      name: plan.name,
      task: tasks.at(-1).id,
      version: version.id,
      template: template.id,
    });
  });
  assert.equal(q('tbody [data-action="view-plan"]').dataset.id, expected.plan);
  T.app.navigate("monitor");
  assert(q(".monitor-plan summary").textContent.includes(expected.name));
  assert.equal(
    q('.monitor-plan [data-action="view-task"]').dataset.id,
    expected.task,
  );
  user("editor1");
  assert.equal(
    q('tbody [data-action="view-version"]').dataset.id,
    expected.version,
  );
  T.app.filters.content = { tab: "tasks" };
  T.app.render();
  assert.equal(q('tbody [data-action="view-task"]').dataset.id, expected.task);
  T.app.navigate("templates");
  assert.equal(
    q('.card-grid [data-action="view-template"]').dataset.id,
    expected.template,
  );
});

test("Audit, notifications and task histories show the latest occurrence first", (env) => {
  const { T, click, dialog, q } = env;
  let taskId;
  T.store.transact((s) => {
    taskId = s.executions[0].taskId;
    const execution = {
      ...s.executions[0],
      id: "EX-newest",
      attemptNo: 99,
      startedAt: "2090-01-01T00:00:00Z",
    };
    s.executions.push(execution);
    s.rounds.push({
      id: "ROUND-newest",
      taskId,
      number: 99,
      versionId: "PB-test",
      reviewerId: "reviewer1",
      valid: true,
      decision: "approved",
      submittedAt: "2090-01-01T00:00:00Z",
    });
    s.recalls.push({
      id: "RE-newest",
      taskId,
      attemptNo: 99,
      status: "failed",
      startedAt: "2090-01-01T00:00:00Z",
    });
    s.notifications.unshift({
      id: "N-newest",
      userId: "leader1",
      message: "Thông báo mới nhất",
      time: "2090-01-01T00:00:00Z",
      read: false,
    });
    s.logs.unshift({
      id: "LOG-newest",
      planId: s.tasks.find((t) => t.id === taskId).planId,
      taskId,
      event: "Sự kiện mới nhất",
      time: "2090-01-01T00:00:00Z",
      userId: "leader1",
    });
  });
  const d = T.monitor.detail(taskId);
  for (const heading of d.querySelectorAll(".detail-section h2"))
    assert(
      q(".attempt-head strong", heading.parentElement).textContent.includes(
        "99",
      ),
    );
  d.close();
  T.app.navigate("logs");
  assert(q(".audit-event h3").textContent.includes("Sự kiện mới nhất"));
  click('[data-action="notifications"]');
  assert.equal(
    q(".notification-item h3", dialog()).textContent,
    "Thông báo mới nhất",
  );
});

test("Creating plans, versions and templates from later pages reveals the new item on page one", async (env) => {
  const { T, click, fill, dialog, q, user } = env;
  click('[data-action="page"][data-page="2"]');
  click('[data-action="new-plan"]');
  fill('[name="name"]', "Kế hoạch mới trên đầu", dialog());
  click('[data-action="assign-plan"]', dialog());
  const plan = T.store.get().plans.at(-1),
    task = T.store.get().tasks.find((t) => t.planId === plan.id);
  assert.equal(q('tbody [data-action="view-plan"]').dataset.id, plan.id);
  assert.equal(T.app.filters.plans.page, 1);
  assert(Number.isFinite(Date.parse(task.createdAt)));
  user("editor1");
  for (const kind of ["version", "template"]) {
    const page = kind === "version" ? "content" : "templates";
    T.app.navigate(page);
    click('[data-action="page"][data-page="2"]');
    click(`[data-action="new-${kind}"]`);
    if (kind === "template")
      fill('[name="name"]', "Template mới trên đầu", dialog());
    click(`[data-action="open-${kind}-editor"]`, dialog());
    fill('[name="design-title"]', "Thiết kế mới trên đầu", dialog());
    fill(
      '[name="design-body"]',
      "Nội dung kiểm tra thứ tự danh sách.",
      dialog(),
    );
    click('[data-action="editor-save"]', dialog());
    await pause(650);
    const entity = (
      kind === "version" ? T.store.get().versions : T.store.get().templates
    ).at(-1);
    click('[data-action="editor-close"]', dialog());
    assert.equal(T.app.filters[page].page, 1);
    assert.equal(
      q(
        kind === "version"
          ? 'tbody [data-action="view-version"]'
          : '.card-grid [data-action="view-template"]',
      ).dataset.id,
      entity.id,
    );
  }
});

test("SRS v2: five editor profiles are distinct and platform metadata persists", async (env) => {
  const { T, user, dialog, q, click, w } = env;
  user("editor1");
  for (const [group, channelId, typeId] of [
    ["text", "facebook", "facebook-text"],
    ["image", "instagram", "instagram-carousel"],
    ["video", "youtube", "youtube-video"],
    ["article", "web", "web-article"],
    ["print", "print", "print-pdf"],
  ]) {
    T.editor.open("template", {
      name: "Profile " + group,
      channelId,
      typeId,
      design: T.blankDesign(group, "Template title"),
    });
    const d = dialog();
    assert(d.classList.contains("editor-" + group));
    assert(q(".editor-context", d));
    if (group === "text") {
      assert(q(".social-composer", d));
      assert.equal(d.querySelector(".graphic"), null);
    }
    if (group === "video")
      assert.equal(d.querySelectorAll(".multi-track").length, 3);
    if (group === "image" || group === "print") {
      click('[data-action="profile-page-add"]', d);
      assert.equal(d.querySelectorAll(".page-thumbnail").length, 2);
    }
    d.close();
  }
  T.editor.open("version", {
    name: "Social post",
    contentId: "CMS-001",
    channelId: "facebook",
    typeId: "facebook-text",
    design: T.blankDesign("text", "New post"),
  });
  const d = dialog(),
    input = q('[data-extra="linkURL"]', d);
  input.value = "https://tek4tv.vn/tin";
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  click('[data-action="editor-save"]', d);
  await pause(650);
  assert.equal(
    T.store.get().versions.at(-1).design.publishing.linkURL,
    "https://tek4tv.vn/tin",
  );
});
test("SRS v2: admin config and account screens save through confirmation", (env) => {
  const { T, user, q, fill, click, dialog } = env;
  user("admin1");
  click('[data-action="settings-tab"][data-value="system"]');
  fill('[name="maxPublishRetries"]', "1");
  fill('[name="reason"]', "Điều chỉnh giới hạn Retry");
  click('[data-action="config-save"]');
  click('[data-action="confirm-run"]', dialog());
  assert.equal(T.store.get().config.maxPublishRetries, 1);
  click('[data-action="settings-tab"][data-value="accounts"]');
  click('[data-action="account-new"]');
  const d = dialog();
  fill('[name="name"]', "Trang báo điện tử mới", d);
  fill('[name="externalAccountId"]', "site-02", d);
  fill('[name="authenticatedAccountId"]', "site-02", d);
  fill('[name="authorizationCode"]', "tek4tv-demo", d);
  q('[name="grantPublish"]', d).checked = true;
  fill('[name="reason"]', "Kết nối đích mới", d);
  click('[data-action="account-confirm"]', d);
  assert.equal(T.store.get().accounts.at(-1).externalAccountId, "site-02");
  assert(q("#app").textContent.includes("Trang báo điện tử mới"));
});
test("SRS v2: image transforms, pages and Story format survive editing", async (env) => {
  const { T, user, dialog, fill, click, q } = env;
  user("editor1");
  T.editor.open("template", {
    name: "Carousel",
    channelId: "instagram",
    typeId: "instagram-carousel",
    design: T.blankDesign("image", "Ảnh đầu"),
  });
  const d = dialog();
  fill('[data-extra="layer.width"]', "40", d);
  fill('[data-extra="layer.rotation"]', "25", d);
  click('[data-action="profile-page-add"]', d);
  click('[data-action="editor-save"]', d);
  await pause(650);
  const tpl = T.store.get().templates.at(-1);
  assert.equal(tpl.design.pages.length, 2);
  assert.equal(tpl.design.pages[0].layers[0].width, 40);
  assert.equal(tpl.design.pages[0].layers[0].rotation, 25);
  d.close();
  T.editor.open("template", {
    name: "Story",
    channelId: "instagram",
    typeId: "instagram-story",
    design: T.blankDesign("image", "Story"),
  });
  fill("[data-story-format]", "video", dialog());
  assert(dialog().classList.contains("editor-video"));
  assert.equal(dialog().querySelectorAll(".multi-track").length, 3);
});

test("SRS v2: video tracks edit trims and volume; article blocks render in preview", async (env) => {
  const { T, user, dialog, click, fill, q } = env;
  user("editor1");
  T.editor.open("template", {
    name: "Video tracks",
    channelId: "youtube",
    typeId: "youtube-video",
    design: T.blankDesign("video", "Video demo"),
  });
  let d = dialog();
  click('[data-action="editor-asset"][data-id="asset-video"]', d);
  click('[data-action="editor-asset"][data-id="asset-audio"]', d);
  click('[data-action="editor-add-text"]', d);
  click('[data-action="profile-layer-down"]', d);
  click('[data-action="profile-layer-up"]', d);
  click('[data-action="profile-clip"][data-index="0"]', d);
  const clip = dialog();
  fill('[name="start"]', "2", clip);
  fill('[name="end"]', "12", clip);
  fill('[name="offset"]', "3", clip);
  fill('[name="volume"]', "80", clip);
  click('[data-action="clip-save"]', clip);
  fill('[data-extra="privacy"]', "unlisted", d);
  click('[data-action="editor-save"]', d);
  await pause(650);
  const v = T.store.get().templates.at(-1);
  assert.equal(v.design.clips[0].volume, 80);
  assert.equal(v.design.clips[0].offset, 3);
  assert.equal(v.design.publishing.privacy, "unlisted");
  d.close();
  T.editor.open("template", {
    name: "Article blocks",
    channelId: "web",
    typeId: "web-article",
    design: T.blankDesign("article", "Bài báo"),
  });
  d = dialog();
  click('[data-action="profile-block-heading"]', d);
  fill('[data-block-index="0"]', "Tiêu đề phụ", d);
  click('[data-action="profile-block-list"]', d);
  fill('[data-block-index="1"]', "Dòng một\nDòng hai", d);
  click('[data-action="editor-preview"]', d);
  assert(q("h3", dialog()).textContent.includes("Tiêu đề phụ"));
  assert.equal(dialog().querySelectorAll("li").length, 2);
});

test("SRS v2: intervention details show deadline and keep reconciliation after exception closure", (env) => {
  const { T, user, dialog, q } = env;
  user("leader1");
  let id;
  T.store.transact((s) => {
    const e = s.executions.find((e) => e.status === "pending");
    id = e.taskId;
    e.needsIntervention = true;
    e.reconcileDeadline = new Date(T.store.now() - 1000).toISOString();
    const t = s.tasks.find((t) => t.id === id);
    t.needsIntervention = true;
  });
  T.services.acceptException(id, "Chấp nhận rủi ro chưa rõ kết quả");
  T.monitor.detail(id);
  const d = dialog();
  assert(d.textContent.includes("Hạn đối soát"));
  assert(d.textContent.includes("Đã dừng đối soát định kỳ"));
  assert(q('[data-action="reconcile-publish"]', d));
  assert.equal(d.querySelector('[data-action="retry-publish"]'), null);
  assert.equal(d.querySelector('[data-action="recall-publish"]'), null);
});
test("SRS v2: print preview retains edited frame geometry and column layout", (env) => {
  const { T, user, dialog, fill, click, q } = env;
  user("editor1");
  T.editor.open("template", {
    name: "Print layout",
    channelId: "print",
    typeId: "print-pdf",
    design: T.blankDesign("print", "Trang báo"),
  });
  const d = dialog();
  fill('[data-extra="layer.x"]', "12", d);
  fill('[data-extra="layer.y"]', "18", d);
  fill('[data-extra="layer.width"]', "40", d);
  fill('[data-extra="layer.text"]', "Khung bài báo đã chỉnh", d);
  fill('[data-design="columns"]', "3", d);
  click('[data-action="editor-preview"]', d);
  const frame = q(".print-frame", dialog());
  assert.equal(frame.style.left, "12%");
  assert.equal(frame.style.top, "18%");
  assert.equal(frame.style.width, "40%");
  assert(frame.textContent.includes("Khung bài báo đã chỉnh"));
  assert(dialog().querySelector('[style*="column-count:3"]'));
});
test("UC19: channel account authentication, independent switch, cancellation, disconnect and check", (env) => {
  const { T, user, click, fill, q, dialog } = env;
  user("admin1");
  click('[data-action="settings-tab"][data-value="accounts"]');
  fill('[data-filter="accountChannel"]', "ott3");
  assert.equal(q('[data-filter="accountChannel"]').value, "ott3");
  click('[data-action="account-edit"][data-id="acc-ott3"]');
  let d = dialog();
  fill('[name="reason"]', "Kết nối ON Plus", d);
  fill('[name="authorizationCode"]', "wrong", d);
  q('[name="grantPublish"]', d).checked = true;
  click('[data-action="account-confirm"]', d);
  assert(d.textContent.includes("Xác thực thất bại"));
  assert.equal(
    T.store.get().accounts.find((a) => a.id === "acc-ott3").valid,
    false,
  );
  fill('[name="authorizationCode"]', "tek4tv-demo", d);
  click('[data-action="account-confirm"]', d);
  assert(q("#app").textContent.includes("Đã kết nối"));
  click('[data-action="account-toggle"][data-id="acc-ott3"]');
  fill('[name="reason"]', "Tắt sử dụng", dialog());
  click('[data-action="confirm-run"]', dialog());
  let a = T.store.get().accounts.find((a) => a.id === "acc-ott3");
  assert.equal(a.enabled, false);
  assert.equal(a.valid, true);
  const snapshot = JSON.stringify(a);
  click('[data-action="account-disconnect"][data-id="acc-ott3"]');
  click('[data-action="cancel-dialog"]', dialog());
  assert.equal(
    JSON.stringify(T.store.get().accounts.find((a) => a.id === "acc-ott3")),
    snapshot,
  );
  click('[data-action="account-disconnect"][data-id="acc-ott3"]');
  fill('[name="reason"]', "Ngắt xác thực", dialog());
  click('[data-action="confirm-run"]', dialog());
  a = T.store.get().accounts.find((a) => a.id === "acc-ott3");
  assert.equal(a.valid, false);
  assert.equal(a.enabled, false);
  click('[data-action="account-check"][data-id="acc-ott3"]');
  assert(q("#app").textContent.includes("Chưa kết nối"));
  assert.equal(T.store.get().channels.find((c) => c.id === "ott3").api, false);
});
test("Account reconnect succeeds when YouTube has tasks under a deleted plan", (env) => {
  const { T, user, click, fill, q, dialog } = env;
  T.store.transact((s) => {
    const task = s.tasks.find((t) => t.accountId === "acc-youtube");
    s.plans.find((p) => p.id === task.planId).deleted = true;
  });
  user("admin1");
  click('[data-action="settings-tab"][data-value="accounts"]');
  fill('[data-filter="accountChannel"]', "youtube");
  click('[data-action="account-edit"][data-id="acc-youtube"]');
  const d = dialog();
  fill('[name="authorizationCode"]', "tek4tv-demo", d);
  q('[name="grantPublish"]', d).checked = true;
  fill('[name="reason"]', "Kết nối lại YouTube", d);
  click('[data-action="account-confirm"]', d);
  assert.equal(dialog(), undefined);
  assert(
    T.store.get().accounts.find((a) => a.id === "acc-youtube").credentialRef,
  );
});
(async () => {
  let failures = 0;
  for (const [name, fn] of tests) {
    const env = setup();
    try {
      await fn(env);
      assert.deepEqual(
        env.errors,
        [],
        "JavaScript errors: " + env.errors.join("\n"),
      );
      console.log("PASS " + name);
    } catch (error) {
      failures++;
      console.error(
        "FAIL " +
          name +
          "\n" +
          error.stack +
          "\nWindow errors: " +
          env.errors.join("\n"),
      );
    } finally {
      env.close();
    }
  }
  console.log(`\n${tests.length - failures}/${tests.length} DOM tests passed.`);
  process.exitCode = failures ? 1 : 0;
})();
