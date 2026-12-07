"use strict";
(() => {
  const T = Tek,
    S = T.store,
    U = T.ui;
  const update = () => {
    document.getElementById("demo-clock").textContent = U.date(S.now());
    const locks = Object.entries(S.get().editLocks).filter(
      ([, l]) => l.expires > Date.now(),
    );
    document.getElementById("edit-locks").innerHTML = locks.length
      ? locks
          .map(
            ([key, l]) =>
              `<div class="row"><span class="small">${U.esc(key)} · ${U.esc(U.person(l.owner)?.name)}</span>${S.user().role === "admin" ? `<button class="btn sm" data-lock="${U.esc(key)}">Thu hồi khóa</button>` : ""}</div>`,
          )
          .join("")
      : '<p class="small muted">Không có khóa biên tập đang hoạt động.</p>';
  };
  const run = (fn) => {
    try {
      fn();
      document.getElementById("demo-result").textContent =
        "Đã cập nhật thời gian. Scheduler chỉ thực thi đầu việc đủ điều kiện.";
    } catch (error) {
      U.toast(error.message, true);
    }
    update();
  };
  document.getElementById("next-due").onclick = () =>
    run(() => T.scheduler.next());
  document.getElementById("advance-minute").onclick = () =>
    run(() => T.scheduler.advance(1));
  document.getElementById("advance-hour").onclick = () =>
    run(() => T.scheduler.advance(60));
  document.getElementById("reset-demo").onclick = () =>
    U.confirm(
      "Khôi phục dữ liệu demo?",
      "Dữ liệu thay đổi trong trình diễn sẽ được thay bằng dữ liệu mẫu ban đầu.",
      () => {
        S.reset();
        update();
      },
      { needsReason: false, label: "Khôi phục dữ liệu" },
    );
  document.getElementById("edit-locks").onclick = (e) => {
    const b = e.target.closest("[data-lock]");
    if (!b) return;
    run(() =>
      S.transact((s) => {
        T.assert(S.user().role === "admin", "Chỉ Admin được thu hồi khóa.");
        delete s.editLocks[b.dataset.lock];
      }),
    );
  };
  S.subscribe(update);
  T.scheduler.start();
  update();
  setInterval(update, 1000);
})();
