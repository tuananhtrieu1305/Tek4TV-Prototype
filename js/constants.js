"use strict";
window.Tek = window.Tek || {};
Tek.C = Object.freeze({
  plan: {
    draft: "Nháp",
    assigned: "Đã giao",
    progress: "Đang triển khai",
    completed: "Hoàn tất",
    exception: "Hoàn tất có ngoại lệ",
    cancelling: "Đang hủy",
    incomplete: "Hủy chưa hoàn tất",
    cancelled: "Đã hủy",
    cancelException: "Kết thúc hủy có ngoại lệ",
  },
  content: {
    waiting: "Chờ biên tập",
    editing: "Đang biên tập",
    review: "Chờ duyệt",
    approved: "Đã duyệt",
    changes: "Yêu cầu chỉnh sửa",
  },
  publish: {
    idle: "Chưa thực thi",
    scheduled: "Đã lên lịch",
    processing: "Đang xử lý",
    pending: "Chờ xác nhận",
    published: "Đã xuất bản",
    paused: "Tạm hoãn",
    failed: "Thất bại",
    missed: "Lỡ lịch",
    cancelled: "Đã hủy",
    closed: "Đã kết thúc thất bại",
    blocked: "Bị chặn",
  },
  version: { draft: "Nháp", locked: "Đã khóa" },
  recall: {
    processing: "Đang thu hồi",
    pending: "Chờ xác nhận thu hồi",
    recalled: "Đã thu hồi",
    failed: "Thu hồi thất bại",
  },
  template: { active: "Đang sử dụng", inactive: "Ngừng sử dụng" },
  roles: {
    leader: "Lãnh đạo tòa soạn",
    editor: "Biên tập viên",
    reviewer: "Người kiểm duyệt",
    admin: "Quản trị viên",
  },
  terminal: ["published", "cancelled", "closed"],
  schedulable: ["idle", "scheduled", "paused", "missed", "blocked"],
  activePlan: ["assigned", "progress"],
  cancellingPlan: ["cancelling", "incomplete", "cancelled"],
  errors: {
    connection: "Lỗi kết nối",
    auth: "Lỗi xác thực",
    quota: "Giới hạn API",
    content: "Lỗi nội dung",
    resource: "Lỗi tài nguyên",
    policy: "Lỗi chính sách",
    timeout: "Chưa rõ kết quả",
  },
  timezone: "Asia/Ho_Chi_Minh",
});
Tek.clone = (value) => JSON.parse(JSON.stringify(value));
Tek.id = (prefix) =>
  prefix +
  "-" +
  Date.now().toString(36) +
  "-" +
  Math.random().toString(36).slice(2, 7);
Tek.assert = (condition, message) => {
  if (!condition) throw new Error(message);
};

Tek.defaultConfig = Object.freeze({
  publishGraceSeconds: 300,
  publishReconcileSeconds: 86400,
  recallReconcileSeconds: 86400,
  initialBackoffSeconds: 10,
  maxBackoffSeconds: 60,
  maxPublishRetries: 3,
  maxRecallRetries: 3,
  revision: 1,
});
Tek.schedulePolicy = (s, t) => {
  if (!t.schedulePolicy || t.schedulePolicy.revision !== t.scheduleRevision)
    t.schedulePolicy = {
      ...Tek.clone(s.config || Tek.defaultConfig),
      revision: t.scheduleRevision,
    };
  return t.schedulePolicy;
};
