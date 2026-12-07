"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    E = U.esc;
  const names = {
    text: "Text Post Editor",
    image: "Image Editor",
    video: "Video Editor",
    article: "Article Editor",
    print: "Print Editor",
  };
  const field = (name, label, value, type = "text", attrs = "") =>
    `<label class="field">${label}<input type="${type}" data-extra="${name}" value="${E(value ?? "")}" ${attrs}></label>`;
  function post(d, editable = false) {
    return `<section class="social-composer"><header><span class="avatar">T4</span><div><strong>${E(d.platform || "Tek4TV")}</strong><p class="muted small">${editable ? "Soạn bài đăng" : "Xem trước bài đăng"}</p></div></header>${editable ? `<label class="field">Tiêu đề<input name="design-title" value="${E(d.title)}"></label><label class="field">Nội dung bài đăng<textarea name="design-body" rows="10" placeholder="Bạn muốn chia sẻ điều gì?">${E(d.body)}</textarea></label>` : `<h2>${E(d.title)}</h2><p class="pre-wrap">${E(d.body)}</p>`}${d.publishing?.linkURL ? `<div class="social-link">${E(d.publishing.linkURL)}</div>` : ""}<footer>♡ Thích　 ▢ Bình luận　 ↗ Chia sẻ</footer></section>`;
  }
  function printFrames(model, editable = false) {
    const columns = Math.max(1, Number(model.columns) || 1);
    return `<div class="print-frames" aria-label="Khung dàn trang" style="background-size:${100 / columns}% 100%;background-image:linear-gradient(90deg,transparent 97%,#edf0f5 97%)">${model.layers
      .map((l) => {
        const asset = T.store
          .get()
          .assets.find(
            (a) =>
              a.id ===
              (l.assetId ||
                model.assetIds.find(
                  (id) =>
                    T.store.get().assets.find((a) => a.id === id)?.type ===
                    "image",
                )),
          );
        const tag = editable ? "button" : "div";
        return `<${tag} class="print-frame" ${editable ? `type="button" data-action="editor-layer" data-id="${E(l.id)}"` : ""} style="left:${Number(l.x)}%;top:${Number(l.y)}%;width:${Number(l.width) || 65}%;height:${Number(l.height) || 20}%;transform:rotate(${Number(l.rotation) || 0}deg);font-size:${Number(model.fontSize) / 2}px;text-align:${E(model.align)}">${l.type === "image" ? (asset ? `<img src="${U.safeURL(asset.url)}" alt="Ảnh trong khung">` : "Khung hình ảnh") : E(l.text || model.title)}</${tag}>`;
      })
      .join("")}</div>`;
  }
  function printPreview(model) {
    return `<div class="preview-stage"><article class="print-preview" style="max-width:540px;margin:auto;background:${E(model.background)};font-family:${E(model.font)};padding:24px"><div class="print-masthead">TEK4TV</div>${printFrames(model)}<h2 style="color:${E(model.color)}">${E(model.title)}</h2><p>${E(model.subtitle)}</p><div class="pre-wrap" style="column-count:${Number(model.columns)};text-align:${E(model.align)}">${E(model.body)}</div></article></div>`;
  }
  function stage(dialog, model) {
    for (const el of dialog.querySelectorAll("[data-layer]")) {
      const layer = model.layers.find((l) => l.id === el.dataset.layer);
      if (!layer) continue;
      el.style.width =
        (layer.width || (layer.type === "image" ? 24 : 65)) + "%";
      el.style.transform = `rotate(${Number(layer.rotation) || 0}deg)`;
      if (el.classList.contains("canvas-layer"))
        el.style.fontSize = (Number(model.fontSize) / 6.5).toFixed(3) + "cqi";
      if (layer.height) el.style.height = layer.height + "%";
      if (layer.assetId && el.tagName === "IMG")
        el.src = U.safeURL(
          T.store.get().assets.find((a) => a.id === layer.assetId)?.url || "",
        );
    }
    if (model.group === "print") {
      const paper = dialog.querySelector(".print-canvas");
      if (paper) {
        paper.querySelector(".print-frames")?.remove();
        paper
          .querySelector(".print-masthead")
          .insertAdjacentHTML("afterend", printFrames(model, true));
      }
    }
  }
  function mount(
    dialog,
    { kind, original, getModel, getSelected, record, draw },
  ) {
    const group = getModel().group;
    getModel().platform =
      T.store.get().channels.find((c) => c.id === original.channelId)?.name ||
      "Tek4TV";
    dialog.classList.add("editor-profile", "editor-" + group);
    const header = document.createElement("div");
    header.className = "editor-context";
    const source = T.store
      .get()
      .contents.find((c) => c.id === original.contentId);
    header.innerHTML = `<div><span class="editor-eyebrow">${kind === "template" ? "THIẾT KẾ MẪU DÙNG CHUNG" : "BIÊN TẬP NỘI DUNG XUẤT BẢN"}</span><h2>${names[group] || names.video}</h2></div><div class="editor-source"><strong>${kind === "template" ? "Vùng chứa nội dung có thể tái sử dụng" : E(source?.title || "Nội dung từ CMS")}</strong><p>${E(source?.summary || original.name || "Bố cục, font chữ, màu sắc và tài nguyên mẫu")}</p></div>`;
    dialog.querySelector(".editor-toolbar").before(header);
    const collection = () => {
      const model = getModel();
      if (!["image", "print"].includes(group)) return "";
      const pages = model.pages || [];
      return `<div class="editor-pages"><strong>${group === "image" ? "Danh sách ảnh" : "Quản lý trang"}</strong>${U.btn("Thêm " + (group === "image" ? "ảnh" : "trang"), "profile-page-add", "sm")}${pages.map((p, i) => `<button type="button" class="page-thumbnail ${model.activePage === i ? "active" : ""}" data-action="profile-page" data-index="${i}">${i + 1}<span>${E(p.title || "Trang mới")}</span></button>`).join("")}</div>`;
    };
    function render() {
      const model = getModel();
      model.publishing ||= {};
      model.platform =
        T.store.get().channels.find((c) => c.id === original.channelId)?.name ||
        "Tek4TV";
      if (["image", "print"].includes(group) && !model.pages) {
        model.pages = [
          T.clone({
            title: model.title,
            subtitle: model.subtitle,
            body: model.body,
            layers: model.layers,
            assetIds: model.assetIds,
          }),
        ];
        model.activePage = 0;
      }
      dialog.querySelector(".profile-publication")?.remove();
      dialog.querySelector(".editor-pages")?.remove();
      const panel = document.createElement("section");
      panel.className = "profile-publication";
      const p = model.publishing;
      let fields =
        group === "text"
          ? field("linkURL", "Liên kết", p.linkURL, "url")
          : group === "article"
            ? field("categoryId", "Chuyên mục", p.categoryId) +
              field("slug", "Đường dẫn bài viết", p.slug)
            : group === "print"
              ? field("edition", "Số báo", p.edition) +
                field(
                  "margin",
                  "Lề trang (mm)",
                  p.margin ?? 15,
                  "number",
                  'min="0" max="50"',
                )
              : `<label class="field">${group === "image" ? "Caption" : "Mô tả video"}<textarea data-extra="caption" rows="3">${E(p.caption || "")}</textarea></label>`;
      if (group === "video")
        fields +=
          `<label class="field">Quyền riêng tư<select data-extra="privacy">${U.options(
            [
              ["public", "Công khai"],
              ["unlisted", "Không công khai"],
              ["private", "Riêng tư"],
            ],
            p.privacy || "public",
            "Chọn quyền riêng tư",
          )}</select></label>` +
          field("tags", "Tags", p.tags) +
          `<label class="check-label"><input type="checkbox" data-extra="madeForKids" ${p.madeForKids ? "checked" : ""}>Nội dung dành cho trẻ em</label>`;
      if (original.channelId === "instagram")
        fields += field("locationExternalId", "Địa điểm", p.locationExternalId);
      if (original.typeId.endsWith("story"))
        fields += `<label class="field">Định dạng Story<select data-story-format="true">${U.options(
          [
            ["image", "Hình ảnh"],
            ["video", "Video"],
          ],
          group,
        )}</select></label>`;
      if (original.channelId === "tiktok")
        fields += `<label class="check-label"><input type="checkbox" data-extra="disableComment" ${p.disableComment ? "checked" : ""}>Tắt bình luận</label>`;
      if (original.channelId === "youtube")
        fields +=
          field(
            "categoryExternalId",
            "Chuyên mục YouTube",
            p.categoryExternalId,
          ) +
          `<label class="check-label"><input type="checkbox" data-extra="containsSyntheticMedia" ${p.containsSyntheticMedia ? "checked" : ""}>Có nội dung tổng hợp</label>`;
      if (original.typeId.includes("reel"))
        fields +=
          field(
            "coverFrameMs",
            "Thời điểm ảnh bìa (ms)",
            p.coverFrameMs || 0,
            "number",
            'min="0"',
          ) +
          `<label class="check-label"><input type="checkbox" data-extra="shareToFeed" ${p.shareToFeed ? "checked" : ""}>Chia sẻ lên Feed</label>`;
      if (original.channelId === "tiktok")
        fields += `<label class="check-label"><input type="checkbox" data-extra="disableDuet" ${p.disableDuet ? "checked" : ""}>Tắt Duet</label><label class="check-label"><input type="checkbox" data-extra="disableStitch" ${p.disableStitch ? "checked" : ""}>Tắt Stitch</label>`;
      if (original.channelId === "x")
        fields += field(
          "replySettings",
          "Quyền trả lời",
          p.replySettings || "everyone",
        );
      panel.innerHTML = `<h3>${kind === "template" ? "Thuộc tính mẫu" : "Thông tin xuất bản"}</h3><div class="form-grid">${fields}</div>`;
      if (group === "article")
        panel.insertAdjacentHTML(
          "beforeend",
          `<div class="row wrap section-space">${U.btn("Thêm tiêu đề phụ", "profile-block-heading", "sm")}${U.btn("Thêm đoạn văn", "profile-block-paragraph", "sm")}${U.btn("Thêm danh sách", "profile-block-list", "sm")}</div><div class="article-blocks">${(model.blocks || []).map((block, i) => `<label class="field">${block.type === "heading" ? "Tiêu đề phụ" : block.type === "list" ? "Danh sách (mỗi dòng một mục)" : "Đoạn văn"}<textarea rows="3" data-block-index="${i}">${E(block.text)}</textarea></label>`).join("")}</div>`,
        );
      dialog.querySelector(".editor-main").append(panel);
      const pages = collection();
      if (pages)
        dialog
          .querySelector(".editor-main")
          .insertAdjacentHTML("afterbegin", pages);
      const inspector = dialog.querySelector("#editor-inspector");
      inspector.querySelector(".profile-object")?.remove();
      const layer = model.layers.find((l) => l.id === getSelected());
      if (["image", "video", "print"].includes(group))
        inspector.insertAdjacentHTML(
          "beforeend",
          `<section class="profile-object"><h3>Biến đổi & thứ tự đối tượng</h3>${layer ? `<div class="form-grid">${field("layer.width", "Rộng (%)", layer.width || 65, "number", 'min="1" max="100"')}${field("layer.height", "Cao (%)", layer.height || 20, "number", 'min="1" max="100"')}${field("layer.rotation", "Xoay (°)", layer.rotation || 0, "number", 'min="-360" max="360"')}</div>${U.btn("Đưa lên trên", "profile-layer-up", "sm")}${U.btn("Đưa xuống dưới", "profile-layer-down", "sm")}` : "Chọn đối tượng để chỉnh sửa"}${group === "print" ? U.btn("Thêm khung văn bản", "editor-add-text", "sm") + U.btn("Thêm khung ảnh", "editor-add-image", "sm") : ""}</section>`,
        );
      if (group === "video") {
        if (layer)
          inspector
            .querySelector(".profile-object")
            .insertAdjacentHTML(
              "beforeend",
              `<div class="form-grid">${field("layer.start", "Xuất hiện từ (giây)", layer.start || 0, "number", 'min="0"')}${field("layer.end", "Kết thúc (giây)", layer.end || model.duration, "number", 'min="1"')}</div>`,
            );
        const track = dialog.querySelector("#timeline-track");
        track.innerHTML =
          ["video", "audio", "text"]
            .map(
              (type) =>
                `<div class="multi-track"><strong>${type === "video" ? "Video / hình ảnh" : type === "audio" ? "Âm thanh" : "Văn bản / logo"}</strong><div>${
                  type === "text"
                    ? model.layers
                        .map(
                          (l) =>
                            `<span class="track-label">${E(l.text || l.type)}</span>`,
                        )
                        .join("")
                    : model.clips
                        .map((c, i) => ({ c, i }))
                        .filter(
                          ({ c }) =>
                            (T.store
                              .get()
                              .assets.find((a) => a.id === c.assetId)?.type ===
                            "audio"
                              ? "audio"
                              : "video") === type,
                        )
                        .map(
                          ({ c, i }) =>
                            `<button type="button" class="timeline-clip" draggable="true" data-clip-index="${i}" data-action="profile-clip" data-index="${i}">${E(T.store.get().assets.find((a) => a.id === c.assetId)?.name)} ${c.start}–${c.end}s</button>`,
                        )
                        .join("")
                }</div></div>`,
            )
            .join("") + `<span class="playhead"></span>`;
      }
      if (group === "print" && layer) {
        inspector
          .querySelector(".profile-object")
          ?.insertAdjacentHTML(
            "beforeend",
            `<div class="form-grid">${field("layer.x", "Vị trí X (%)", layer.x, "number", 'min="0" max="95"')}${field("layer.y", "Vị trí Y (%)", layer.y, "number", 'min="0" max="95"')}</div><label class="field">Cỡ chữ<input type="number" min="12" max="96" data-design="fontSize" value="${model.fontSize}"></label>`,
          );
        if (layer.type === "text")
          inspector
            .querySelector(".profile-object")
            ?.insertAdjacentHTML(
              "beforeend",
              field("layer.text", "Nội dung khung", layer.text),
            );
      }
      T.searchSelect?.enhance(dialog);
      stage(dialog, model);
    }
    dialog.addEventListener("input", (e) => {
      if (e.target.dataset.blockIndex !== undefined) {
        getModel().blocks[Number(e.target.dataset.blockIndex)].text =
          e.target.value;
        record();
        return;
      }
      const key = e.target.dataset.extra;
      if (!key) return;
      const model = getModel(),
        value =
          e.target.type === "checkbox"
            ? e.target.checked
            : e.target.type === "number"
              ? Number(e.target.value)
              : e.target.value;
      if (key.startsWith("layer.")) {
        const l = model.layers.find((l) => l.id === getSelected());
        if (l) {
          l[key.slice(6)] = value;
          if (key === "layer.text" && l.id === "title") model.title = value;
        }
      } else {
        model.publishing ||= {};
        model.publishing[key] = value;
      }
      record();
      stage(dialog, model);
    });
    dialog.addEventListener("change", (e) => {
      if (e.target.dataset.storyFormat) {
        const model = getModel();
        model.group = e.target.value;
        model.ratio = "9:16";
        dialog.close();
        T.editor.open(kind, { ...original, design: T.clone(model) });
        return;
      }
      if (e.target.dataset.extra && e.target.tagName === "SELECT")
        e.target.dispatchEvent(new Event("input", { bubbles: true }));
    });
    dialog.addEventListener("click", (e) => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      const action = b.dataset.action,
        model = getModel();
      if (action.startsWith("profile-block-")) {
        model.blocks ||= [];
        model.blocks.push({ type: action.slice(14), text: "" });
        record();
        draw();
      }
      if (action === "profile-layer-up" || action === "profile-layer-down") {
        const i = model.layers.findIndex((l) => l.id === getSelected()),
          j = i + (action.endsWith("up") ? 1 : -1);
        if (i >= 0 && j >= 0 && j < model.layers.length)
          [model.layers[i], model.layers[j]] = [
            model.layers[j],
            model.layers[i],
          ];
        record();
        draw();
      }
      if (action === "profile-page-add" || action === "profile-page") {
        const snapshot = () =>
          T.clone({
            title: model.title,
            subtitle: model.subtitle,
            body: model.body,
            layers: model.layers,
            assetIds: model.assetIds,
          });
        model.pages ||= [snapshot()];
        model.activePage ||= 0;
        model.pages[model.activePage] = snapshot();
        if (action === "profile-page-add") {
          model.pages.push({
            ...snapshot(),
            title: "Trang " + (model.pages.length + 1),
          });
          model.activePage = model.pages.length - 1;
        } else model.activePage = Number(b.dataset.index);
        Object.assign(model, T.clone(model.pages[model.activePage]));
        record();
        draw();
      }
      if (action === "profile-clip") {
        const clip = model.clips[Number(b.dataset.index)];
        const d = U.dialog(
          "Thuộc tính đoạn media",
          `<form class="form-grid"><label class="field">Cắt từ (giây)<input name="start" type="number" min="0" value="${clip.start}"></label><label class="field">Cắt đến (giây)<input name="end" type="number" value="${clip.end}"></label><label class="field">Vị trí Timeline (giây)<input name="offset" type="number" min="0" value="${clip.offset || 0}"></label><label class="field">Âm lượng (%)<input name="volume" type="number" min="0" max="100" value="${clip.volume ?? 100}"></label></form>`,
          U.btn("Quay lại", "cancel-dialog") +
            U.btn("Lưu đoạn", "clip-save", "primary"),
        );
        d.querySelector('[data-action="clip-save"]').onclick = () => {
          try {
            const f = d.querySelector("form"),
              n = (k) => Number(f.elements.namedItem(k).value);
            T.assert(
              n("start") >= 0 &&
                n("end") > n("start") &&
                n("offset") >= 0 &&
                n("volume") >= 0 &&
                n("volume") <= 100,
              "Khoảng cắt hoặc âm lượng không hợp lệ.",
            );
            Object.assign(clip, {
              start: n("start"),
              end: n("end"),
              offset: n("offset"),
              volume: n("volume"),
            });
            record();
            draw();
            d.close();
          } catch (e) {
            U.error(d, e);
          }
        };
      }
    });
    return { render };
  }
  function articleParts(model) {
    const blocks = (model.blocks || [])
      .map((b) =>
        b.type === "heading"
          ? `<h3>${E(b.text)}</h3>`
          : b.type === "list"
            ? `<ul>${b.text
                .split("\n")
                .map((line) => `<li>${E(line)}</li>`)
                .join("")}</ul>`
            : `<p>${E(b.text)}</p>`,
      )
      .join("");
    const media = model.assetIds
      .map((id) => T.store.get().assets.find((a) => a.id === id))
      .filter((a) => a && ["video", "audio"].includes(a.type) && a.url)
      .map(
        (a) =>
          `<${a.type} controls src="${U.safeURL(a.url)}" aria-label="${E(a.name)}"></${a.type}>`,
      )
      .join("");
    return blocks + media;
  }
  T.editorProfiles = { mount, stage, post, names, articleParts, printPreview };
})();
