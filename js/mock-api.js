"use strict";
(() => {
  const T = Tek;
  // A deterministic adapter. No network request or real social account is used.
  T.api = {
    authenticateAccount(data) {
      T.assert(
        typeof data.externalAccountId === "string" &&
          data.externalAccountId.trim() &&
          typeof data.authenticatedAccountId === "string" &&
          data.authenticatedAccountId.trim(),
        "Cần định danh tài khoản đích và tài khoản xác thực.",
      );
      T.assert(
        data.authorizationCode === "tek4tv-demo",
        "Xác thực thất bại. Dùng mã thử nghiệm tek4tv-demo; không nhập token thật.",
      );
      T.assert(
        data.grantPublish === true,
        "Tài khoản chưa cấp đủ quyền API xuất bản.",
      );
      T.assert(
        data.authenticatedAccountId?.trim() === data.externalAccountId?.trim(),
        "Tài khoản xác thực không khớp tài khoản đích.",
      );
      return {
        externalAccountId: data.authenticatedAccountId.trim(),
        credentialRef: "demo-vault:" + T.id("AUTH"),
      };
    },
    checkAccount(account, now) {
      if (account.checkScenario === "temporary")
        return {
          status: "temporary",
          message:
            "Lỗi kết nối tạm thời. Thông tin xác thực được giữ nguyên; vui lòng kiểm tra lại.",
        };
      if (
        !account.valid ||
        (account.tokenExpiresAt && Date.parse(account.tokenExpiresAt) <= now) ||
        ["invalid", "permissions"].includes(account.checkScenario)
      )
        return {
          status: "invalid",
          message:
            "Chưa kết nối, xác thực hết hạn hoặc thiếu quyền API. Cần kết nối lại.",
        };
      return {
        status: "connected",
        message: "Thông tin xác thực và quyền API hợp lệ.",
      };
    },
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
