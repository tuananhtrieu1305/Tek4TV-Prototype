"use strict";
(() => {
  const T = Tek;
  // A deterministic adapter. No network request or real social account is used.
  T.api = {
    cms: () => T.clone(T.store.get().contents),
    resources: () => T.clone(T.store.get().assets),
    publishResult(task, execution, query = false) {
      const scenario = task.scenario || "success";
      if (scenario === "slow" && !query)
        return {
          status: "pending",
          message: "Nền tảng đã tiếp nhận; đang xử lý thành phẩm.",
        };
      if (["timeout", "pending"].includes(scenario) && execution.checks < 2)
        return {
          status: "pending",
          message:
            "Chưa xác định kết quả. Tiếp tục đối soát, không gửi lại yêu cầu.",
        };
      if (
        [
          "connection",
          "auth",
          "quota",
          "content",
          "resource",
          "policy",
        ].includes(scenario) &&
        execution.attemptNo === 1
      ) {
        return {
          status: "failed",
          confirmedAbsent: true,
          errorCategory: scenario,
          errorCode: "API_" + scenario.toUpperCase(),
          message: {
            connection:
              "Mất kết nối đến nền tảng. Đối soát xác nhận chưa đăng.",
            auth: "Xác thực API của lần gửi đã hết hạn. Adapter demo đã làm mới kết nối.",
            quota:
              "Nền tảng từ chối do giới hạn API. Adapter demo đã qua thời gian chờ.",
            content:
              "Thành phẩm chưa đáp ứng yêu cầu nội dung. Cần biên tập và duyệt bản mới.",
            resource:
              "Tài nguyên không đáp ứng định dạng. Cần tạo phiên bản mới.",
            policy:
              "Nội dung chưa đáp ứng chính sách nền tảng. Cần biên tập lại.",
          }[scenario],
        };
      }
      return {
        status: "published",
        postId: "tek4tv-" + execution.id,
        url: "https://example.invalid/tek4tv/" + execution.id,
        message: "API xác nhận xuất bản thành công.",
        confirmedAbsent: false,
      };
    },
    recallResult(task, recall, query = false) {
      const scenario = task.recallScenario || "success";
      if (scenario === "timeout" && recall.checks < 2)
        return {
          status: "pending",
          message:
            "API chưa xác nhận thu hồi. Không gửi lại khi kết quả chưa rõ.",
        };
      if (scenario === "connection" && recall.attemptNo === 1)
        return {
          status: "failed",
          confirmedAbsent: true,
          errorCode: "RECALL_CONNECTION",
          message: "Lỗi kết nối; API xác nhận nội dung chưa được thu hồi.",
        };
      return {
        status: "recalled",
        confirmedAbsent: false,
        message: "API xác nhận đã thu hồi.",
      };
    },
  };
})();
