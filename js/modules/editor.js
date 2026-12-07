"use strict";
(() => {
  const T = Tek,
    U = T.ui,
    S = T.store,
    E = U.esc;
  const assetImage = (d) => {
    const a =
      d.assetIds
        .map((id) => S.get().assets.find((a) => a.id === id))
        .find((a) => a?.type === "image" && a.id !== "asset-logo") ||
      S.get().assets.find((a) => a.id === "asset-city");
    return U.safeURL(a?.url || a?.poster);
  };
  function preview(d) {
    if (d.pages?.length && ["image", "print"].includes(d.group))
      return d.pages
        .map((page, i) =>
          preview({
            ...d,
            ...page,
            ...(i === (d.activePage || 0)
              ? {
                  title: d.title,
                  subtitle: d.subtitle,
                  body: d.body,
                  layers: d.layers,
                  assetIds: d.assetIds,
                }
              : {}),
            pages: null,
          }),
        )
        .join("");
    if (d.group === "text" && T.editorProfiles) return T.editorProfiles.post(d);
    if (d.group === "print" && T.editorProfiles)
      return T.editorProfiles.printPreview(d);
    if (["article", "text"].includes(d.group))
      return `<div class="preview-stage"><article class="preview-paper" style="font-family:${E(d.font)};background:${E(d.background)}"><span class="small text-blue">TEK4TV</span><h2 style="color:${E(d.color)}">${E(d.title || "Chưa có tiêu đề")}</h2>${d.subtitle ? `<p class="sapo">${E(d.subtitle)}</p>` : ""}${d.assetIds.some((id) => S.get().assets.find((a) => a.id === id)?.type === "image") ? `<img src="${assetImage(d)}" alt="Hình minh họa nội dung">` : ""}<div class="body-copy ${d.bold ? "bold" : ""} ${d.italic ? "italic" : ""}" style="text-align:${["left", "center", "right"].includes(d.align) ? d.align : "left"}">${E(d.body)}${T.editorProfiles?.articleParts(d) || ""}</div></article></div>`;
    if (d.group === "print")
      return `<div class="preview-stage"><div class="template-preview print-preview" style="background:${E(d.background)};max-width:540px;margin:auto"><div class="print-masthead">TEK4TV</div><h2 style="font-family:${E(d.font)};color:${E(d.color)}">${E(d.title)}</h2><p class="small" style="margin:12px 0">${E(d.subtitle)}</p>${d.assetIds.length ? `<img src="${assetImage(d)}" alt="Minh họa dàn trang" style="height:180px;object-fit:cover;margin-bottom:15px">` : ""}<div class="print-columns" style="column-count:${+d.columns}">${E(d.body)}</div></div></div>`;
    const video = d.assetIds
      .map((id) => S.get().assets.find((a) => a.id === id))
      .find((a) => a?.type === "video");
    const ratio =
      { "16:9": "16/9", "9:16": "9/16", "1:1": "1", "4:5": "4/5" }[d.ratio] ||
      "16/9";
    const geometry = (l) =>
      `position:absolute;width:${Number(l.width) || (l.type === "image" ? 24 : 65)}%;left:${Number(l.x)}%;top:${Number(l.y)}%;transform:rotate(${Number(l.rotation) || 0}deg);${l.height ? `height:${Number(l.height)}%;` : ""}`;
    return `<div class="preview-stage"><div class="template-preview" style="aspect-ratio:${ratio};max-width:${d.ratio === "9:16" ? "300" : "650"}px;max-height:550px;margin:auto;background:${E(d.background)}">${video?.url ? `<video controls src="${U.safeURL(video.url)}" aria-label="Video thành phẩm"></video>` : `<img src="${video?.poster ? U.safeURL(video.poster) : assetImage(d)}" alt="${E(d.title || "Bản xem trước thiết kế")}">`}${d.logo ? '<span class="canvas-logo">TEK4TV</span>' : ""}${d.layers.map((l) => (l.type === "image" ? `<img src="${assetImage(d)}" alt="Đối tượng ảnh" style="${geometry(l)}">` : `<div class="overlay-title" style="${geometry(l)};font-family:${E(d.font)};font-size:${Math.min(+d.fontSize, 38)}px;background:${E(d.color)}dd">${E(l.id === "title" ? d.title : l.text)}</div>`)).join("")}</div>${d.group === "video" ? `<p class="transcript">${E(video?.transcript || "Bản xem trước bố cục video và các đoạn trên timeline.")} · ${d.trimStart}–${d.trimEnd} giây</p>` : ""}</div>`;
  }
  function open(kind, data) {
    const original = T.clone(data),
      design = T.clone(data.design),
      u = S.user();
    let model = design,
      selectedLayer = design.layers[0]?.id || "",
      history = [T.clone(model)],
      cursor = 0,
      playing = false,
      playTimer,
      playTime = 0,
      dirty = false,
      profile;
    const token = T.id("EDIT"),
      key = data.id ? kind + ":" + data.id : null;
    if (key) T.services.lock(key, token);
    const type = U.type(data.typeId),
      group = design.group,
      isGraphic = ["image", "video"].includes(group),
      isMedia = group === "video";
    const d = U.dialog(
      kind === "template" ? "Thiết kế Template" : "Biên tập phiên bản nội dung",
      `<div class="editor-toolbar"><span class="editor-type">${E(S.get().channels.find((c) => c.id === data.channelId)?.name)} · ${E(type.name)}</span><span class="toolbar-divider"></span>${U.iconBtn("Hoàn tác", "editor-undo", "undo", "disabled")}${U.iconBtn("Làm lại", "editor-redo", "redo", "disabled")}<span class="toolbar-divider"></span><div class="editor-font-tools">${!isGraphic ? '<button type="button" class="icon-btn" data-action="editor-bold" aria-label="In đậm nội dung" title="In đậm" aria-pressed="false"><strong>B</strong></button><button type="button" class="icon-btn" data-action="editor-italic" aria-label="In nghiêng nội dung" title="In nghiêng" aria-pressed="false"><i>I</i></button>' : ""}${isGraphic ? U.btn("Thêm chữ", "editor-add-text", "sm", "text") + U.btn("Thêm ảnh", "editor-add-image", "sm", "image") : ""}</div><span class="spacer"></span>${U.btn("Xem trước", "editor-preview", "sm", "eye")}</div><div class="editor-workspace"><aside class="asset-panel"><h2>Tài nguyên nội dung</h2><p>Từ CMS và tệp tải lên</p><div class="asset-grid" id="editor-assets"></div><label class="asset-upload">${U.icon("upload")} Tải tài nguyên<input type="file" name="media-upload" accept="image/png,image/jpeg,image/webp,audio/wav,audio/mpeg,audio/ogg,video/mp4,video/webm,application/pdf"></label><p class="asset-details">Chọn tài nguyên để thêm vào thiết kế.<br>Tệp tải lên tối đa 1 MB trong môi trường mô phỏng.</p></aside><div class="editor-main"><span class="editor-stage-label">${group === "print" ? "Dàn trang báo in" : isGraphic ? "Vùng thiết kế" : "Nội dung bài viết"}</span><div id="editor-canvas-container" style="width:100%;display:contents"></div><div class="editor-shortcuts"><span>Ctrl + Z: hoàn tác</span><span>Ctrl + Shift + Z: làm lại</span>${isGraphic ? "<span>Kéo đối tượng để thay đổi vị trí</span>" : ""}</div></div><aside class="inspector" id="editor-inspector"></aside></div>${isMedia ? `<div class="editor-timeline"><div class="timeline-controls">${U.iconBtn("Phát / tạm dừng xem trước", "editor-play", "play")}<span id="play-time">00:00 / ${Math.round(model.duration)}s</span><span class="spacer"></span><label>Vị trí phát <input type="range" name="play-seek" min="0" max="${model.duration}" value="0" step=".1" style="width:160px;vertical-align:middle" aria-label="Vị trí phát xem trước"></label></div><div class="timeline-ruler">${Array.from({ length: 7 }, (_, i) => `<span>${Math.round((i * model.duration) / 6)}s</span>`).join("")}</div><div class="timeline-track" id="timeline-track"></div></div>` : ""}`,
      `<span class="save-indicator" id="save-indicator" role="status" aria-live="polite">${data.id ? "Đã khôi phục thiết kế đã lưu" : "Thiết kế mới · chưa lưu"}</span><div class="render-progress"><progress max="100" value="0" aria-label="Tiến độ kết xuất"></progress><span>Đang kết xuất thành phẩm…</span></div><span class="spacer"></span>${U.btn("Đóng Editor", "editor-close")}${U.btn("Lưu thiết kế", "editor-save", "primary", "save")}`,
      "editor-dialog",
      original.name || "",
    );
    let heartbeat = key
      ? setInterval(() => {
          try {
            T.services.lock(key, token);
          } catch (error) {
            clearInterval(heartbeat);
            U.error(d, error);
          }
        }, 30000)
      : null;
    d.addEventListener("close", () => {
      clearInterval(heartbeat);
      clearInterval(playTimer);
      if (key) T.services.lock(key, token, true);
    });
    d.addEventListener("cancel", (e) => {
      if (dirty) {
        e.preventDefault();
        closeEditor();
      }
    });
    const getAsset = (id) => S.get().assets.find((a) => a.id === id);
    const markDirty = () => {
      dirty = true;
      d.querySelector("#save-indicator").textContent = "Có thay đổi chưa lưu";
    };
    const record = () => {
      if (JSON.stringify(model) !== JSON.stringify(history[cursor])) {
        history = history.slice(0, cursor + 1);
        history.push(T.clone(model));
        if (history.length > 60) history.shift();
        cursor = history.length - 1;
        markDirty();
      }
      buttons();
    };
    const buttons = () => {
      d.querySelector('[data-action="editor-undo"]').disabled = cursor === 0;
      d.querySelector('[data-action="editor-redo"]').disabled =
        cursor === history.length - 1;
      for (const prop of ["bold", "italic"])
        d.querySelector(`[data-action="editor-${prop}"]`)?.setAttribute(
          "aria-pressed",
          model[prop],
        );
    };
    const assets = () => {
      d.querySelector("#editor-assets").innerHTML = U.newestFirst(
        S.get().assets,
      )
        .filter((a) =>
          group === "text"
            ? a.type === "image"
            : group === "image"
              ? a.type === "image"
              : true,
        )
        .map(
          (a) =>
            `<button type="button" class="asset-tile ${model.assetIds.includes(a.id) ? "selected" : ""}" data-action="editor-asset" data-id="${a.id}" title="${E(a.name)}">${a.type === "image" ? `<img src="${U.safeURL(a.url)}" alt="">` : a.poster ? `<img src="${U.safeURL(a.poster)}" alt="">` : `<span class="asset-placeholder">${U.icon(a.type === "audio" ? "audio" : "video")}</span>`}<small>${E(a.name)}</small></button>`,
        )
        .join("");
    };
    const canvas = () => {
      const host = d.querySelector("#editor-canvas-container");
      if (group === "text" && T.editorProfiles) {
        host.innerHTML = T.editorProfiles.post(model, true);
        return;
      }
      if (!isGraphic) {
        host.innerHTML = `<article class="editor-canvas article-canvas ${group === "print" ? "print-canvas" : ""}" style="font-family:${E(model.font)};background:${E(model.background)}">${group === "print" ? '<div class="print-masthead">TEK4TV</div>' : '<div class="article-label">TEK4TV · NỘI DUNG BIÊN TẬP</div>'}<textarea name="design-title" class="article-title" aria-label="Tiêu đề nội dung" placeholder="Nhập tiêu đề nội dung…" style="color:${E(model.color)}">${E(model.title)}</textarea><textarea name="design-subtitle" class="article-subtitle" aria-label="Mô tả ngắn / Sapo" placeholder="Nhập mô tả ngắn hoặc sapo…">${E(model.subtitle)}</textarea>${model.assetIds.some((id) => getAsset(id)?.type === "image") ? `<img src="${assetImage(model)}" alt="Ảnh được chọn cho nội dung">` : ""}<textarea name="design-body" class="article-body" aria-label="Nội dung văn bản" placeholder="Bắt đầu biên tập nội dung tại đây…" style="font-weight:${model.bold ? "700" : "400"};font-style:${model.italic ? "italic" : "normal"};text-align:${model.align}">${E(model.body)}</textarea></article>`;
      } else {
        const vid = model.assetIds
          .map(getAsset)
          .find((a) => a?.type === "video");
        host.innerHTML = `<div class="editor-canvas graphic ${model.ratio === "9:16" ? "portrait" : model.ratio === "1:1" ? "square" : model.ratio === "4:5" ? "fourfive" : ""}" style="background:${E(model.background)}" id="design-stage">${vid?.url ? `<video class="canvas-video" src="${U.safeURL(vid.url)}" aria-label="Video nguồn" muted></video>` : model.assetIds.length ? `<img class="canvas-background" src="${vid?.poster ? U.safeURL(vid.poster) : assetImage(model)}" alt="Tài nguyên thiết kế">` : ""}<div class="canvas-shade"></div>${model.logo ? '<span class="canvas-logo">TEK4TV</span>' : ""}${model.layers.map((l) => (l.type === "image" ? `<img class="canvas-layer-image ${selectedLayer === l.id ? "selected" : ""}" data-layer="${E(l.id)}" style="left:${+l.x}%;top:${+l.y}%" src="${assetImage(model)}" alt="Đối tượng ảnh">` : `<div class="canvas-layer ${selectedLayer === l.id ? "selected" : ""}" data-layer="${E(l.id)}" style="left:${+l.x}%;top:${+l.y}%;font-family:${E(model.font)};font-size:${+model.fontSize}px;background:${E(model.color)}bd">${E(l.id === "title" ? model.title : l.text)}</div>`)).join("")}</div>`;
      }
      T.editorProfiles?.stage(d, model);
    };
    const inspector = () => {
      const layer = model.layers.find((l) => l.id === selectedLayer);
      d.querySelector("#editor-inspector").innerHTML =
        `<h2>${isGraphic ? "Thuộc tính thiết kế" : "Định dạng nội dung"}</h2><label class="field">Tên ${kind === "template" ? "Template" : "phiên bản"}<input name="editor-name" value="${E(original.name)}" maxlength="200"></label>${kind === "template" ? `<label class="field">Mô tả<textarea name="editor-description">${E(original.description || "")}</textarea></label>` : ""}<label class="field">Font chữ<select data-design="font">${["Arial", "Georgia", "Tahoma"].map((f) => `<option ${model.font === f ? "selected" : ""}>${f}</option>`).join("")}</select></label><div class="form-grid"><label class="field">Màu chữ<input type="color" data-design="color" value="${E(model.color)}"></label><label class="field">Màu nền<input type="color" data-design="background" value="${E(model.background)}"></label></div>${
          isGraphic
            ? `<label class="field">Cỡ chữ<input type="number" min="12" max="96" data-design="fontSize" value="${+model.fontSize}"></label><label class="field">Tỷ lệ khung hình<select data-design="ratio">${["16:9", "9:16", "1:1", "4:5"].map((r) => `<option ${model.ratio === r ? "selected" : ""}>${r}</option>`).join("")}</select></label><label class="check-label"><input type="checkbox" data-design="logo" ${model.logo ? "checked" : ""}>Hiển thị logo</label>`
            : `<label class="field">Căn nội dung<select data-design="align">${U.options(
                [
                  ["left", "Căn trái"],
                  ["center", "Căn giữa"],
                  ["right", "Căn phải"],
                ],
                model.align,
                "Chọn căn lề",
              )}</select></label>`
        }${group === "print" ? `<label class="field">Khổ giấy<select data-design="pageSize"><option ${model.pageSize === "A4" ? "selected" : ""}>A4</option><option ${model.pageSize === "A3" ? "selected" : ""}>A3</option></select></label><label class="field">Số cột<select data-design="columns">${[1, 2, 3].map((n) => `<option value="${n}" ${+model.columns === n ? "selected" : ""}>${n} cột</option>`).join("")}</select></label>` : ""}${isGraphic ? `<h3>Đối tượng đang chọn</h3>${layer ? `${layer.type === "text" ? `<label class="field">Nội dung chữ<textarea name="layer-text">${E(layer.id === "title" ? model.title : layer.text)}</textarea></label>` : ""}<div class="form-grid"><label class="field">Vị trí X (%)<input type="number" min="0" max="95" step="1" name="layer-x" value="${Math.round(layer.x)}"></label><label class="field">Vị trí Y (%)<input type="number" min="0" max="95" step="1" name="layer-y" value="${Math.round(layer.y)}"></label></div>${U.btn("Xóa đối tượng", "editor-delete-layer", "sm danger", "trash")}` : '<p class="hint">Chọn đối tượng trên vùng thiết kế.</p>'}<h3>Layer</h3><div class="layer-list">${model.layers.map((l) => `<button type="button" data-action="editor-layer" data-id="${E(l.id)}" class="layer-row ${l.id === selectedLayer ? "selected" : ""}">${U.icon(l.type === "text" ? "text" : "image")}<span class="truncate">${E(l.type === "text" ? (l.id === "title" ? model.title : l.text) || "Văn bản" : "Hình ảnh")}</span></button>`).join("")}</div>` : ""}${isMedia ? `<h3>Timeline & cắt đoạn</h3><label class="field">Thời lượng (giây)<input type="number" min="1" max="3600" data-design="duration" value="${model.duration}"></label><div class="form-grid"><label class="field">Điểm đầu<input type="number" min="0" data-design="trimStart" value="${model.trimStart}"></label><label class="field">Điểm cuối<input type="number" min="1" data-design="trimEnd" value="${model.trimEnd}"></label></div><p class="hint">Kéo các đoạn để đổi thứ tự. Thành phẩm được lưu cùng dữ liệu thiết kế.</p>` : ""}`;
    };
    const timeline = () => {
      const track = d.querySelector("#timeline-track");
      if (track)
        track.innerHTML =
          model.clips
            .map(
              (clip, i) =>
                `<button type="button" class="timeline-clip" draggable="true" data-clip-index="${i}" title="${E(getAsset(clip.assetId)?.name)}">${U.icon(getAsset(clip.assetId)?.type === "audio" ? "audio" : "video")} ${E(getAsset(clip.assetId)?.name || "Đoạn media")} · ${clip.end - clip.start}s</button>`,
            )
            .join("") + '<span class="playhead"></span>';
    };
    const draw = () => {
      assets();
      canvas();
      inspector();
      T.searchSelect?.enhance(d.querySelector("#editor-inspector"));
      timeline();
      buttons();
      profile?.render();
    };
    profile = T.editorProfiles?.mount(d, {
      kind,
      original,
      getModel: () => model,
      getSelected: () => selectedLayer,
      record,
      draw,
    });
    draw();
    function closeEditor() {
      if (!dirty) d.close();
      else
        U.confirm(
          "Đóng thiết kế chưa lưu?",
          "Các thay đổi chưa lưu của phiên biên tập này sẽ bị bỏ.",
          () => d.close(),
          { needsReason: false, label: "Bỏ thay đổi" },
        );
    }
    d.querySelector('[data-action="close-dialog"]').onclick = closeEditor;
    d.addEventListener("input", (e) => {
      const el = e.target;
      if (el.name === "editor-name") {
        original.name = el.value;
        markDirty();
        return;
      }
      if (el.name === "editor-description") {
        original.description = el.value;
        markDirty();
        return;
      }
      if (el.name.startsWith("design-")) {
        const prop = el.name.replace("design-", "");
        model[prop] = el.value;
        if (prop === "title" && model.layers.find((l) => l.id === "title"))
          model.layers.find((l) => l.id === "title").text = model.title;
        markDirty();
      }
      if (el.name === "layer-text") {
        const l = model.layers.find((l) => l.id === selectedLayer);
        if (l) {
          l.text = el.value;
          if (l.id === "title") model.title = el.value;
          canvas();
          markDirty();
        }
      }
      if (el.name === "play-seek") {
        playTime = +el.value;
        d.querySelector(".playhead").style.left =
          (100 * playTime) / model.duration + "%";
        const vid = d.querySelector("video");
        if (vid) vid.currentTime = playTime;
      }
    });
    d.addEventListener("change", async (e) => {
      const el = e.target;
      try {
        if (el.dataset.design) {
          const prop = el.dataset.design;
          model[prop] =
            el.type === "checkbox"
              ? el.checked
              : [
                    "fontSize",
                    "duration",
                    "trimStart",
                    "trimEnd",
                    "columns",
                  ].includes(prop)
                ? +el.value
                : el.value;
          if (prop === "duration")
            model.trimEnd = Math.min(model.trimEnd, model.duration);
          record();
          canvas();
          timeline();
          buttons();
          profile?.render();
        }
        if (el.name === "layer-x" || el.name === "layer-y") {
          const l = model.layers.find((l) => l.id === selectedLayer);
          if (l) {
            l[el.name === "layer-x" ? "x" : "y"] = Math.max(
              0,
              Math.min(95, +el.value),
            );
            record();
            canvas();
          }
        }
        if (el.name.startsWith("design-") || el.name === "layer-text") record();
        if (el.name === "media-upload" && el.files[0]) {
          const file = el.files[0];
          T.assert(
            file.size <= 1024 * 1024,
            "Tệp vượt giới hạn mô phỏng 1 MB.",
          );
          T.assert(
            [
              "image/png",
              "image/jpeg",
              "image/webp",
              "audio/wav",
              "audio/mpeg",
              "audio/ogg",
              "video/mp4",
              "video/webm",
              "application/pdf",
            ].includes(file.type),
            "Định dạng tệp chưa được hỗ trợ.",
          );
          const url = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          const id = T.services.uploadAsset({
            name: file.name,
            url,
            type:
              file.type.split("/")[0] === "application"
                ? "document"
                : file.type.split("/")[0],
            duration: 30,
          });
          model.assetIds.push(id);
          if (isMedia && ["audio", "video"].includes(file.type.split("/")[0]))
            model.clips.push({
              id: T.id("CLIP"),
              assetId: id,
              start: 0,
              end: model.duration,
            });
          record();
          draw();
        }
      } catch (error) {
        U.error(d, error);
      }
    });
    d.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-action]");
      if (!b) return;
      const action = b.dataset.action;
      try {
        if (action === "editor-close") {
          closeEditor();
          return;
        }
        if (action === "editor-preview") {
          record();
          T.services.validateDesign(model);
          U.dialog(
            "Xem trước thành phẩm",
            preview(model),
            U.btn("Đóng", "cancel-dialog"),
            "wide",
          );
        }
        if (action === "editor-undo" && cursor > 0) {
          model = T.clone(history[--cursor]);
          markDirty();
          draw();
        }
        if (action === "editor-redo" && cursor < history.length - 1) {
          model = T.clone(history[++cursor]);
          markDirty();
          draw();
        }
        if (["editor-bold", "editor-italic"].includes(action)) {
          const key = action.replace("editor-", "");
          model[key] = !model[key];
          record();
          canvas();
          buttons();
        }
        if (action === "editor-add-text") {
          const l = {
            id: T.id("L"),
            type: "text",
            text: "Nội dung mới",
            x: 10,
            y: 30,
          };
          model.layers.push(l);
          selectedLayer = l.id;
          record();
          draw();
        }
        if (action === "editor-add-image") {
          const l = { id: T.id("L"), type: "image", text: "", x: 15, y: 15 };
          l.assetId =
            model.assetIds.find((id) => getAsset(id)?.type === "image") ||
            "asset-city";
          model.layers.push(l);
          selectedLayer = l.id;
          if (!model.assetIds.some((id) => getAsset(id)?.type === "image"))
            model.assetIds.push("asset-city");
          record();
          draw();
        }
        if (action === "editor-layer") {
          selectedLayer = b.dataset.id;
          canvas();
          inspector();
          profile?.render();
        }
        if (action === "editor-delete-layer") {
          model.layers = model.layers.filter((l) => l.id !== selectedLayer);
          selectedLayer = model.layers[0]?.id || "";
          record();
          draw();
        }
        if (action === "editor-asset") {
          const a = getAsset(b.dataset.id);
          if (a.type === "image") {
            model.assetIds = model.assetIds.filter(
              (id) => getAsset(id)?.type !== "image",
            );
            model.assetIds.push(a.id);
          } else {
            if (!model.assetIds.includes(a.id)) model.assetIds.push(a.id);
            if (isMedia && ["video", "audio"].includes(a.type))
              model.clips.push({
                id: T.id("CLIP"),
                assetId: a.id,
                start: 0,
                end: Math.min(a.duration || model.duration, model.duration),
              });
          }
          record();
          draw();
        }
        if (action === "editor-play") {
          playing = !playing;
          b.innerHTML = U.icon(playing ? "pause" : "play");
          d.querySelector(".editor-canvas").classList.toggle(
            "is-playing",
            playing,
          );
          const vid = d.querySelector("video");
          if (vid) {
            vid.volume = Math.min(
              1,
              Math.max(0, (model.clips[0]?.volume ?? 100) / 100),
            );
            if (playing) vid.play().catch(() => {});
            else vid.pause();
          }
          clearInterval(playTimer);
          if (playing) {
            if (playTime >= model.trimEnd) playTime = model.trimStart;
            playTimer = setInterval(() => {
              playTime += 0.1;
              for (const el of d.querySelectorAll("[data-layer]")) {
                const l = model.layers.find((l) => l.id === el.dataset.layer);
                if (l)
                  el.style.visibility =
                    playTime >= (l.start || 0) &&
                    playTime <= (l.end || model.duration)
                      ? "visible"
                      : "hidden";
              }
              if (playTime > model.trimEnd) playTime = model.trimStart;
              d.querySelector("#play-time").textContent =
                playTime.toFixed(1) + "s / " + model.duration + "s";
              d.querySelector(".playhead").style.left =
                (100 * playTime) / model.duration + "%";
              d.querySelector('[name="play-seek"]').value = playTime;
            }, 100);
          }
        }
        if (action === "editor-save") {
          record();
          T.services.validateDesign(model);
          if (key)
            T.assert(
              S.get().editLocks[key]?.token === token,
              "Khóa biên tập đã bị thu hồi hoặc hết hạn. Vui lòng mở lại đối tượng.",
            );
          b.disabled = true;
          const indicator = d.querySelector(".render-progress");
          indicator.classList.add("active");
          const progress = indicator.querySelector("progress");
          for (const n of [25, 60, 100]) {
            await new Promise((r) => setTimeout(r, 180));
            progress.value = n;
          }
          if (model.pages?.length) {
            model.pages[model.activePage || 0] = T.clone({
              title: model.title,
              subtitle: model.subtitle,
              body: model.body,
              layers: model.layers,
              assetIds: model.assetIds,
            });
          }
          const payload = { ...original, design: T.clone(model) };
          const id =
            kind === "template"
              ? T.services.saveTemplate(payload)
              : T.services.saveVersion(payload);
          if (!payload.id)
            T.app.firstPage(kind === "template" ? "templates" : "content");
          const saved = (
            kind === "template" ? S.get().templates : S.get().versions
          ).find((v) => v.id === id);
          Object.assign(original, T.clone(saved));
          dirty = false;
          d.querySelector("#save-indicator").textContent =
            "Đã lưu · " + U.time(saved.updatedAt);
          indicator.classList.remove("active");
          b.disabled = false;
          U.toast("Đã lưu thiết kế và thành phẩm.");
        }
      } catch (error) {
        U.error(d, error);
        if (action === "editor-save") {
          b.disabled = false;
          d.querySelector(".render-progress").classList.remove("active");
        }
      }
    });
    d.addEventListener("keydown", (e) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "z" &&
        !["TEXTAREA", "INPUT"].includes(e.target.tagName)
      ) {
        e.preventDefault();
        d.querySelector(
          `[data-action="editor-${e.shiftKey ? "redo" : "undo"}"]`,
        ).click();
      }
    });
    let drag = null;
    d.addEventListener("pointerdown", (e) => {
      const layerEl = e.target.closest("[data-layer]");
      if (!layerEl) return;
      selectedLayer = layerEl.dataset.layer;
      const l = model.layers.find((l) => l.id === selectedLayer),
        rect = d.querySelector("#design-stage").getBoundingClientRect();
      drag = {
        el: layerEl,
        l,
        rect,
        x: e.clientX,
        y: e.clientY,
        ox: l.x,
        oy: l.y,
      };
      layerEl.setPointerCapture(e.pointerId);
      layerEl.classList.add("selected");
    });
    d.addEventListener("pointermove", (e) => {
      if (!drag) return;
      drag.l.x = Math.max(
        0,
        Math.min(95, drag.ox + ((e.clientX - drag.x) / drag.rect.width) * 100),
      );
      drag.l.y = Math.max(
        0,
        Math.min(95, drag.oy + ((e.clientY - drag.y) / drag.rect.height) * 100),
      );
      drag.el.style.left = drag.l.x + "%";
      drag.el.style.top = drag.l.y + "%";
    });
    d.addEventListener("pointerup", () => {
      if (drag) {
        drag = null;
        record();
        inspector();
      }
    });
    let dragClip = null;
    d.addEventListener("dragstart", (e) => {
      const clip = e.target.closest("[data-clip-index]");
      if (clip) {
        dragClip = +clip.dataset.clipIndex;
        e.dataTransfer.setData("text/plain", String(dragClip));
      }
    });
    d.addEventListener("dragover", (e) => {
      if (e.target.closest("[data-clip-index]")) e.preventDefault();
    });
    d.addEventListener("drop", (e) => {
      const clip = e.target.closest("[data-clip-index]");
      if (!clip || dragClip === null) return;
      e.preventDefault();
      const [moved] = model.clips.splice(dragClip, 1);
      model.clips.splice(+clip.dataset.clipIndex, 0, moved);
      dragClip = null;
      record();
      timeline();
      profile?.render();
    });
    return d;
  }
  T.editor = { open, preview, assetImage };
})();
