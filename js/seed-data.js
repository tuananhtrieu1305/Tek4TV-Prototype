"use strict";
(() => {
  const T = Tek;
  T.blankDesign = (group = "article", title = "", typeId = "") => ({
    group,
    title,
    subtitle: "",
    body: "",
    color: "#2457d6",
    background: "#ffffff",
    font: "Arial",
    fontSize: 32,
    ratio: /reel|shorts|story|tiktok/.test(typeId)
      ? "9:16"
      : group === "video"
        ? typeId
          ? "16:9"
          : "9:16"
        : group === "image"
          ? "1:1"
          : "16:9",
    assetIds: [],
    logo: true,
    columns: 2,
    pageSize: "A4",
    duration: 30,
    trimStart: 0,
    trimEnd: 30,
    layers: [{ id: "title", type: "text", x: 8, y: 65, text: title }],
    clips: [],
    bold: false,
    italic: false,
    align: "left",
  });
  T.makeSeed = () => {
    const now = Date.now(),
      iso = (minutes) => new Date(now + minutes * 60000).toISOString();
    const channels = [
      [
        "web",
        "Báo điện tử",
        "BĐT",
        "#24758a",
        true,
        [["article", "Bài viết", "article", true]],
      ],
      [
        "facebook",
        "Facebook",
        "f",
        "#1877f2",
        true,
        [
          ["text", "Text Post", "text", true],
          ["photo", "Photo Post", "image", true],
          ["video", "Video", "video", true],
          ["reel", "Reel", "video", true],
        ],
      ],
      [
        "youtube",
        "YouTube",
        "▶",
        "#e73737",
        true,
        [
          ["video", "Video", "video", true],
          ["shorts", "Shorts", "video", true],
          ["community", "Community Post", "text", false],
        ],
      ],
      [
        "instagram",
        "Instagram",
        "◎",
        "#bd3c83",
        true,
        [
          ["photo", "Photo", "image", true],
          ["carousel", "Carousel", "image", true],
          ["reel", "Reel", "video", true],
          ["story", "Story", "image", true],
        ],
      ],
      [
        "x",
        "X",
        "𝕏",
        "#253244",
        true,
        [
          ["text", "Text", "text", true],
          ["photo", "Photo", "image", true],
          ["video", "Video", "video", true],
        ],
      ],
      [
        "app",
        "Ứng dụng di động",
        "APP",
        "#6571c5",
        true,
        [["article", "Bài viết", "article", true]],
      ],
      [
        "print",
        "Báo in",
        "IN",
        "#9a724b",
        true,
        [["pdf", "Dàn trang PDF", "print", true]],
      ],
      [
        "tiktok",
        "TikTok",
        "♪",
        "#263244",
        false,
        [
          ["video", "Video", "video", false],
          ["photo", "Photo", "image", false],
        ],
      ],
      ...["VTVGo", "FPTPlay", "VieON", "ON Plus"].map((n, i) => [
        "ott" + i,
        n,
        "OTT",
        "#655b8d",
        false,
        [["video", "Video", "video", false]],
      ]),
    ].map(([id, name, mark, color, api, types]) => ({
      id,
      name,
      mark,
      color,
      enabled: api,
      api,
      reason: api ? "" : "Chờ xác minh quyền và điều kiện tích hợp API",
      types: types.map(([code, label, group, ready]) => ({
        id: id + "-" + code,
        code,
        name: label,
        group,
        enabled: ready,
        api: ready,
        supportsPublish: ready,
        supportsRecall: ready,
        supportsStatusQuery: ready,
        supportsWebhook: ready,
        reason: ready ? "" : "Chưa đủ quyền tích hợp API",
      })),
    }));
    const users = [
      {
        id: "leader1",
        name: "Nguyễn Minh Anh",
        initials: "MA",
        role: "leader",
        acceptExceptions: true,
        transferPlans: true,
      },
      {
        id: "editor1",
        name: "Trần Thu Hà",
        initials: "TH",
        role: "editor",
        manageTemplates: true,
      },
      {
        id: "editor2",
        name: "Lê Hoàng Nam",
        initials: "HN",
        role: "editor",
        manageTemplates: false,
      },
      {
        id: "reviewer1",
        name: "Phạm Thanh Tùng",
        initials: "TT",
        role: "reviewer",
      },
      { id: "admin1", name: "Vũ Đức Huy", initials: "DH", role: "admin" },
      { id: "leader2", name: "Đặng Hải Yến", initials: "HY", role: "leader" },
      {
        id: "reviewer2",
        name: "Đỗ Ngọc Linh",
        initials: "NL",
        role: "reviewer",
      },
    ];
    const titles = [
      [
        "Bài",
        "Chuyển đổi số: Động lực mới cho đô thị thông minh",
        "Công nghệ đang thay đổi cách đô thị vận hành, kết nối người dân và nâng cao chất lượng dịch vụ công.",
        "news-city.svg",
      ],
      [
        "Tin",
        "Năng lượng xanh và hành trình phát triển bền vững",
        "Các dự án năng lượng tái tạo mở ra hướng đi mới cho tăng trưởng xanh tại Việt Nam.",
        "news-green.svg",
      ],
      [
        "Chương trình",
        "Nhịp sống hôm nay: Kết nối những giá trị Việt",
        "Chương trình ghi lại những chuyển động tích cực của đời sống và những câu chuyện từ cộng đồng.",
        "news-city.svg",
      ],
      [
        "Chiến dịch",
        "Việt Nam xanh: Hành động từ những điều nhỏ nhất",
        "Lan tỏa các sáng kiến bảo vệ môi trường, xây dựng cộng đồng sống xanh.",
        "news-green.svg",
      ],
      [
        "Tin",
        "Hà Nội mở rộng các tuyến giao thông công cộng",
        "Hệ thống giao thông công cộng từng bước đáp ứng nhu cầu đi lại của người dân.",
        "news-city.svg",
      ],
      [
        "Bài",
        "Kinh tế sáng tạo: Cơ hội cho thế hệ trẻ",
        "Những mô hình mới kết hợp văn hóa, công nghệ và tinh thần sáng tạo.",
        "news-green.svg",
      ],
      [
        "Chương trình",
        "Góc nhìn tuần: Thành phố đáng sống",
        "Những giải pháp phát triển hạ tầng và không gian xanh.",
        "news-city.svg",
      ],
      [
        "Chiến dịch",
        "Đồng hành cùng cộng đồng số",
        "Nâng cao kỹ năng số và tiếp cận thông tin cho cộng đồng.",
        "news-green.svg",
      ],
    ];
    const contents = titles.map(([type, title, summary, image], i) => ({
      id: "CMS-" + String(i + 1).padStart(3, "0"),
      type,
      title,
      summary,
      body:
        summary +
        "\n\nTại nhiều địa phương, các giải pháp mới đang được triển khai đồng bộ với sự tham gia của cơ quan quản lý, doanh nghiệp và người dân. Những thay đổi này góp phần nâng cao chất lượng cuộc sống và tạo nền tảng cho phát triển bền vững.\n\nTheo các chuyên gia, cần chú trọng hiệu quả thực tế, tăng cường kết nối và bảo đảm mọi người đều có cơ hội tiếp cận.",
      image: "assets/" + image,
      assetIds: [
        "asset-city",
        "asset-green",
        "asset-video",
        "asset-audio",
        "asset-logo",
      ],
      updatedAt: iso(-120),
    }));
    const assets = [
      {
        id: "asset-city",
        name: "Đô thị thông minh.svg",
        type: "image",
        url: "assets/news-city.svg",
        source: "CMS",
        width: 1200,
        height: 700,
      },
      {
        id: "asset-green",
        name: "Năng lượng xanh.svg",
        type: "image",
        url: "assets/news-green.svg",
        source: "CMS",
        width: 1200,
        height: 700,
      },
      {
        id: "asset-logo",
        name: "Logo Tek4TV.svg",
        type: "image",
        url: "assets/favicon.svg",
        source: "CMS",
        width: 40,
        height: 40,
      },
      {
        id: "asset-video",
        name: "Chuyển động đô thị · 30 giây",
        type: "video",
        url: "",
        source: "CMS",
        duration: 30,
        poster: "assets/news-city.svg",
        transcript:
          "Toàn cảnh đô thị và hạ tầng giao thông. Tòa soạn Tek4TV giới thiệu những chuyển động tích cực trong hành trình phát triển đô thị thông minh.",
      },
      {
        id: "asset-audio",
        name: "Bản tin phát thanh · 5 giây",
        type: "audio",
        url: "assets/news-audio.wav",
        source: "CMS",
        duration: 5,
        transcript:
          "Âm hiệu bản tin mẫu: ba nốt nhạc mở đầu, không có lời nói.",
      },
    ];
    const accounts = channels.map((c) => ({
      id: "acc-" + c.id,
      channelId: c.id,
      name:
        c.id === "web"
          ? "Tek4TV · Báo điện tử"
          : c.id === "print"
            ? "Tòa soạn · Báo in"
            : "Tek4TV · " + c.name,
      valid: c.api,
      externalId: "tek4tv-" + c.id,
    }));
    const templates = [
      ["Bản tin thời sự", "web", "web-article", "article"],
      ["Tin nhanh · Ảnh ngang", "facebook", "facebook-photo", "image"],
      ["Video dọc · Bản tin 60s", "facebook", "facebook-reel", "video"],
      ["Tạp chí · Trang đôi", "print", "print-pdf", "print"],
      ["Bản tin cộng đồng", "facebook", "facebook-text", "text"],
      ["Shorts · Nhịp sống", "youtube", "youtube-shorts", "video"],
      ["Ảnh chuyên đề", "instagram", "instagram-carousel", "image"],
      ["Mẫu lưu trữ", "web", "web-article", "article"],
    ].map(([name, channelId, typeId, group], i) => ({
      id: "TPL-" + String(i + 1).padStart(3, "0"),
      name,
      description:
        "Mẫu thiết kế dùng chung cho nội dung " + name.toLowerCase() + ".",
      channelId,
      typeId,
      status: i === 7 ? "inactive" : "active",
      usedEver: i < 6,
      createdBy: "editor1",
      revision: 1,
      createdAt: iso(-180),
      updatedAt: iso(-180),
      design: {
        ...T.blankDesign(group, "Tiêu đề bản tin", typeId),
        subtitle: "Cập nhật thông tin từ tòa soạn",
        body: "Nội dung bài viết được biên tập tại đây.",
        assetIds: group === "video" ? ["asset-video"] : ["asset-city"],
        clips:
          group === "video"
            ? [{ id: "clip-1", assetId: "asset-video", start: 0, end: 30 }]
            : [],
      },
    }));
    const plans = [],
      tasks = [],
      versions = [],
      rounds = [],
      executions = [],
      recalls = [],
      logs = [];
    const addLog = (
      event,
      context,
      actor = "system",
      before = null,
      after = null,
    ) =>
      logs.push({
        id: "LOG-" + String(logs.length + 1).padStart(4, "0"),
        event,
        time: iso(-90 + logs.length / 20),
        actorId: actor,
        actorType: actor === "system" ? "system" : "user",
        before,
        after,
        reason: "",
        result: "Thành công",
        ...context,
      });
    const specifications = [
      [
        "Chuyển đổi số: Đô thị thông minh",
        0,
        "progress",
        [
          ["web", "article", "editing", "idle", 180],
          ["facebook", "photo", "review", "idle", 220],
          ["youtube", "shorts", "approved", "scheduled", 260],
        ],
      ],
      [
        "Năng lượng xanh cho tương lai",
        1,
        "assigned",
        [
          ["facebook", "text", "waiting", "idle", 90],
          ["instagram", "photo", "waiting", "idle", 150],
        ],
      ],
      [
        "Bản tin Nhịp sống hôm nay",
        2,
        "progress",
        [
          ["web", "article", "approved", "scheduled", 5],
          ["facebook", "video", "approved", "paused", 60],
          ["app", "article", "changes", "idle", 120],
        ],
      ],
      [
        "Việt Nam xanh · Đợt phát hành 01",
        3,
        "completed",
        [
          ["web", "article", "approved", "published", -60],
          ["facebook", "photo", "approved", "published", -45],
        ],
      ],
      [
        "Giao thông công cộng Hà Nội",
        4,
        "progress",
        [
          ["web", "article", "approved", "failed", -30, "quota"],
          ["facebook", "photo", "approved", "failed", -25, "content"],
          ["x", "text", "approved", "pending", -20, "timeout"],
        ],
      ],
      [
        "Kinh tế sáng tạo · Chuyên đề",
        5,
        "draft",
        [["web", "article", "waiting", "idle", 360]],
      ],
      [
        "Góc nhìn tuần · Không gian xanh",
        6,
        "exception",
        [
          ["web", "article", "approved", "published", -120],
          ["facebook", "video", "approved", "closed", -100, "content"],
          ["x", "text", "waiting", "cancelled", -90],
        ],
      ],
      [
        "Đồng hành cùng cộng đồng số",
        7,
        "incomplete",
        [
          ["web", "article", "approved", "published", -150, "recall-fail"],
          ["facebook", "text", "waiting", "cancelled", -140],
        ],
      ],
      [
        "Bản tin chiều · Điều chỉnh phát hành",
        2,
        "cancelling",
        [["facebook", "photo", "approved", "pending", -8, "slow"]],
      ],
      [
        "Việt Nam xanh · Đợt phát hành cũ",
        3,
        "cancelled",
        [
          ["web", "article", "approved", "published", -240, "recalled"],
          ["facebook", "photo", "waiting", "cancelled", -220],
        ],
      ],
      [
        "Đô thị thông minh · Lịch bổ sung",
        0,
        "progress",
        [
          ["web", "article", "approved", "missed", -15],
          ["facebook", "reel", "approved", "blocked", 100],
          ["x", "text", "waiting", "idle", 300],
        ],
      ],
      [
        "Nhịp sống · Hồ sơ biên tập",
        2,
        "draft",
        [["print", "pdf", "waiting", "idle", 1440]],
      ],
      [
        "Kết nối cộng đồng · Cuối tuần",
        7,
        "assigned",
        [["web", "article", "waiting", "idle", 1600]],
      ],
      [
        "Năng lượng tái tạo · Tọa đàm",
        1,
        "progress",
        [
          ["youtube", "video", "approved", "processing", -1, "slow"],
          ["facebook", "text", "editing", "idle", 340],
        ],
      ],
      [
        "Bản tin sáng · Ban thời sự",
        4,
        "assigned",
        [["web", "article", "waiting", "idle", 1500]],
      ],
      [
        "Báo in · Chuyên đề tháng",
        5,
        "assigned",
        [["print", "pdf", "waiting", "idle", 2880]],
      ],
      [
        "Bản tin nhanh · Kết nối API",
        0,
        "progress",
        [
          ["web", "article", "approved", "failed", -10, "auth"],
          ["facebook", "text", "approved", "failed", -9, "connection"],
        ],
      ],
      [
        "Phát triển bền vững · Thông tin tổng hợp",
        1,
        "progress",
        [
          ["web", "article", "approved", "published", -20, "recall-pending"],
          ["facebook", "photo", "approved", "published", -18, "recalled"],
        ],
      ],
    ];
    for (const [
      index,
      [name, sourceIndex, status, specs],
    ] of specifications.entries()) {
      const planId = "KH-" + String(index + 1).padStart(3, "0");
      const plan = {
        id: planId,
        name,
        contentId: contents[sourceIndex].id,
        notes:
          "Ưu tiên thông tin chính xác, trình bày rõ ràng và phù hợp từng kênh.",
        reviewerId: "reviewer1",
        createdBy: index === 14 ? "leader2" : "leader1",
        status,
        createdAt: iso(-180 + index),
        revision: 1,
        cancelRequested: ["cancelling", "incomplete", "cancelled"].includes(
          status,
        ),
        cancelReason: ["cancelling", "incomplete", "cancelled"].includes(status)
          ? "Điều chỉnh kế hoạch truyền thông."
          : "",
        deleted: false,
      };
      plans.push(plan);
      addLog(
        "Tạo kế hoạch",
        { planId, contentId: plan.contentId },
        plan.createdBy,
        null,
        "draft",
      );
      if (status !== "draft")
        addLog(
          "Giao kế hoạch",
          { planId, contentId: plan.contentId },
          plan.createdBy,
          "draft",
          "assigned",
        );
      for (const [
        si,
        [
          channelId,
          code,
          contentStatus,
          publishStatus,
          minutes,
          scenario = "success",
        ],
      ] of specs.entries()) {
        const taskId = "DV-" + String(tasks.length + 1).padStart(3, "0"),
          typeId = channelId + "-" + code;
        const group = channels
          .find((c) => c.id === channelId)
          .types.find((t) => t.id === typeId).group;
        const task = {
          id: taskId,
          planId,
          createdAt: plan.createdAt,
          channelId,
          typeId,
          accountId: "acc-" + channelId,
          primaryId: index === 14 ? "editor2" : "editor1",
          collaboratorIds: index === 14 ? [] : ["editor2"],
          notes:
            si === 0
              ? "Giữ góc nhìn chuyên sâu, làm rõ thông tin trọng tâm."
              : "Điều chỉnh cách thể hiện phù hợp với nền tảng.",
          schedule: iso(minutes),
          scheduleRevision: 1,
          scheduleValid: status !== "draft",
          needsNewSchedule: false,
          contentStatus,
          publishStatus,
          currentVersionId: null,
          currentRoundId: null,
          everPublished: publishStatus === "published",
          cancelRequested: plan.cancelRequested,
          revision: 1,
          scenario,
          recallScenario:
            scenario === "recall-fail"
              ? "connection"
              : scenario === "recall-pending"
                ? "timeout"
                : "success",
          blockReason:
            publishStatus === "blocked" ? "Loại hình xuất bản đang tắt" : "",
          lastReason:
            contentStatus === "changes"
              ? "Bổ sung thông tin và làm rõ nội dung mở đầu."
              : "",
        };
        tasks.push(task);
        if (publishStatus === "blocked")
          channels
            .find((c) => c.id === channelId)
            .types.find((t) => t.id === typeId).enabled = false;
        addLog(
          "Phân công đầu việc",
          { planId, taskId, contentId: plan.contentId, channelId, typeId },
          plan.createdBy,
          null,
          contentStatus,
        );
        if (contentStatus !== "waiting") {
          const content = contents[sourceIndex],
            versionId = "PB-" + String(versions.length + 1).padStart(3, "0");
          const locked = ["review", "approved", "changes"].includes(
              contentStatus,
            ),
            template = templates.find((t) => t.typeId === typeId);
          const design = {
            ...T.blankDesign(group, content.title, typeId),
            subtitle: content.summary,
            body: content.body,
            assetIds: group === "video" ? ["asset-video"] : ["asset-city"],
            clips:
              group === "video"
                ? [{ id: "clip-1", assetId: "asset-video", start: 0, end: 30 }]
                : [],
          };
          const version = {
            id: versionId,
            name:
              content.title +
              " · " +
              channels.find((c) => c.id === channelId).name,
            contentId: plan.contentId,
            channelId,
            typeId,
            templateId: template?.id || null,
            createdBy: "editor1",
            createdAt: iso(-30),
            taskContextId: taskId,
            status: locked ? "locked" : "draft",
            design,
            revision: 1,
            artifact: {
              design: T.clone(design),
              format:
                group === "print" ? "PDF" : group === "video" ? "MP4" : "HTML",
              generatedAt: iso(-30),
            },
            updatedAt: iso(-30),
          };
          versions.push(version);
          addLog(
            "Tạo phiên bản",
            {
              planId,
              taskId,
              contentId: plan.contentId,
              channelId,
              typeId,
              versionId,
            },
            "editor1",
            null,
            version.status,
          );
          if (locked) {
            const roundId = "VD-" + String(rounds.length + 1).padStart(3, "0");
            const round = {
              id: roundId,
              taskId,
              versionId,
              number: 1,
              reviewerId: plan.reviewerId,
              submittedBy: "editor1",
              submittedAt: iso(-45),
              decision:
                contentStatus === "review"
                  ? null
                  : contentStatus === "changes"
                    ? "changes"
                    : "approved",
              decidedAt: contentStatus === "review" ? null : iso(-40),
              reason: task.lastReason,
              valid: contentStatus !== "changes",
              snapshot:
                contentStatus === "approved"
                  ? {
                      versionId,
                      design: T.clone(design),
                      artifact: T.clone(version.artifact),
                      channelId,
                      typeId,
                      accountId: task.accountId,
                      approvedAt: iso(-40),
                    }
                  : null,
            };
            rounds.push(round);
            if (contentStatus !== "changes") {
              task.currentVersionId = versionId;
              task.currentRoundId = roundId;
            }
            addLog(
              "Gửi kiểm duyệt",
              { planId, taskId, contentId: plan.contentId, versionId, roundId },
              "editor1",
              "editing",
              "review",
            );
            if (round.decision)
              addLog(
                round.decision === "approved"
                  ? "Phê duyệt"
                  : "Yêu cầu chỉnh sửa",
                {
                  planId,
                  taskId,
                  contentId: plan.contentId,
                  versionId,
                  roundId,
                },
                "reviewer1",
                "review",
                contentStatus,
              );
            if (
              [
                "published",
                "failed",
                "closed",
                "pending",
                "processing",
              ].includes(publishStatus)
            ) {
              const ex = {
                id: "XB-" + String(executions.length + 1).padStart(3, "0"),
                taskId,
                roundId,
                attemptNo: 1,
                retryOf: null,
                status: publishStatus === "closed" ? "failed" : publishStatus,
                startedAt: iso(minutes),
                completedAt: ["published", "failed", "closed"].includes(
                  publishStatus,
                )
                  ? iso(minutes + 0.1)
                  : null,
                postId: publishStatus === "published" ? "tek4-" + taskId : null,
                url:
                  publishStatus === "published"
                    ? "https://example.invalid/tek4tv/" + taskId
                    : null,
                errorCategory: ["failed", "closed"].includes(publishStatus)
                  ? scenario
                  : null,
                errorCode: ["failed", "closed"].includes(publishStatus)
                  ? "API_" + scenario.toUpperCase()
                  : null,
                message: ["failed", "closed"].includes(publishStatus)
                  ? {
                      quota: "Vượt giới hạn API. Có thể thử lại sau đối soát.",
                      content: "Nội dung chưa đáp ứng yêu cầu nền tảng.",
                      auth: "Phiên xác thực API đã hết hạn.",
                      connection: "Kết nối nền tảng bị gián đoạn.",
                    }[scenario] || "Yêu cầu chưa hoàn tất."
                  : "",
                confirmedAbsent: ["failed", "closed"].includes(publishStatus),
                checks: 0,
                sent: true,
                readyAt:
                  now +
                  (["processing"].includes(publishStatus) ? 7000 : 3600000),
                response: { status: publishStatus },
              };
              executions.push(ex);
              if (status === "cancelling") ex.startedAt = iso(-0.25);
              addLog(
                publishStatus === "published"
                  ? "Xuất bản thành công"
                  : "Kết quả xuất bản",
                {
                  planId,
                  taskId,
                  executionId: ex.id,
                  roundId,
                  versionId,
                  contentId: plan.contentId,
                },
                "system",
                "processing",
                publishStatus,
              );
              if (
                ["recall-fail", "recalled", "recall-pending"].includes(scenario)
              ) {
                const rs =
                  scenario === "recall-fail"
                    ? "failed"
                    : scenario === "recalled"
                      ? "recalled"
                      : "pending";
                recalls.push({
                  id: "TH-" + String(recalls.length + 1).padStart(3, "0"),
                  taskId,
                  executionId: ex.id,
                  attemptNo: 1,
                  retryOf: null,
                  status: rs,
                  reason: "Điều chỉnh thông tin phát hành.",
                  startedAt: iso(-10),
                  completedAt: rs === "pending" ? null : iso(-9),
                  confirmedAbsent: rs === "failed",
                  checks: 0,
                  errorCode: rs === "failed" ? "RECALL_CONNECTION" : null,
                  message:
                    rs === "failed" ? "Kết nối API thu hồi bị gián đoạn." : "",
                  readyAt: now + 3600000,
                  response: { status: rs },
                });
                addLog(
                  "Kết quả thu hồi",
                  { planId, taskId, contentId: plan.contentId },
                  "system",
                  "processing",
                  rs,
                );
              }
            }
          }
        }
      }
    }
    const exceptionPlan = {
      ...T.clone(plans[0]),
      id: "KH-019",
      name: "Kết thúc hủy có ngoại lệ",
      status: "cancelException",
      cancelRequested: true,
    };
    plans.push(exceptionPlan);
    tasks.push({
      ...T.clone(tasks[0]),
      id: "DV-EXCEPTION",
      planId: exceptionPlan.id,
      publishStatus: "closed",
      businessClosed: true,
      exceptionReason: "Đã xác nhận rủi ro còn lại",
      currentRoundId: null,
      currentVersionId: null,
      scheduleValid: false,
    });
    return {
      schema: 1,
      revision: 1,
      meta: {
        initializedAt: new Date(now).toISOString(),
        clockOffset: 0,
        lastTick: now,
      },
      users,
      channels,
      accounts,
      contents,
      assets,
      plans,
      tasks,
      versions,
      templates,
      rounds,
      executions,
      recalls,
      logs,
      notifications: [],
      editLocks: {},
    };
  };
})();
