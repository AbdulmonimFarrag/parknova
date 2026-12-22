/* Real getUserMedia capture + locally bundled OCR. The plate/confidence feed
   the existing gate.scan command; permission and capacity decisions stay Python. */
(() => {
  const scan = {
    host: null,
    state: null,
    stream: null,
    worker: null,
    language: null,
    source: "example",
    frozen: true,
    busy: false,
    generation: 0,
    crop: { x: 0.28, y: 0.6, w: 0.44, h: 0.16 },
    last: null,
    loop: null,
  };
  const q = (s) => scan.host?.querySelector(s);
  function view(state) {
    return `<div id="camera-workspace">${autoHero("SECURITY / OPTICAL PLATE RECOGNITION", "See the car. Read the plate.", "Use a live camera or a car photo. The plate is read on this device, then checked against the real campus parking records.", navButton("Back to gate control", "gates", "gate", "subtle"), "scanner-hero")}<div class="camera-layout"><section class="glass camera-panel"><div class="camera-panel-header"><h2>${icon("eye")}License plate camera</h2><span class="badge neutral" id="camera-source-badge">Example photo</span></div><div class="camera-stage" id="camera-stage"><video id="camera-video" autoplay muted playsinline></video><canvas id="camera-canvas" width="1280" height="720" aria-label="Car camera image. Drag a rectangle around the license plate."></canvas><div class="camera-vignette"></div><div class="camera-reticle" id="camera-reticle"><div class="scan-sweep"></div></div><div class="camera-hud-top"><span class="camera-feed-tag" id="camera-feed-tag">PHOTO INPUT</span><span>ANPR / SMART CAMPUS</span></div><div class="camera-hud-bottom"><span id="camera-frame-meta">LOCAL OCR · NO IMAGE UPLOAD</span><span>DRAG TO FRAME THE NUMBER PLATE</span></div></div><div class="camera-source-note"><span id="camera-source-caption">AI-generated example car photo · its visible plate is read by the actual OCR engine</span><span>Images stay on your device</span></div><div class="camera-controls"><button class="btn subtle" data-camera="start">${icon("eye")}Start camera</button><button class="btn subtle" data-camera="upload">${icon("file")}Upload car photo</button><button class="btn subtle" data-camera="example">${icon("car")}Example photo</button><button class="btn primary capture-button" data-camera="capture">${icon("search")}Capture & check entry</button><input id="camera-photo" type="file" accept="image/png,image/jpeg,image/webp" hidden></div><div class="camera-settings"><div class="field"><label for="camera-gate">Entry gate</label><select id="camera-gate">${state.gates.map((g) => `<option value="${attr(g.id)}">${esc(g.name)}</option>`).join("")}</select></div><div class="field"><label for="camera-language">Plate language</label><select id="camera-language"><option value="eng">English letters & numbers</option><option value="ara+eng">Arabic / Egyptian plates</option></select></div></div><div class="camera-guidance">Draw a close rectangle around the number plate, then capture. A <strong>green result grants entry</strong> using the existing permit and capacity rules. Red means denied or human review is required. Capture creates a real gate decision in the demo system.</div></section><aside class="glass camera-result" id="camera-result"><div class="eyebrow">OPTICAL RECOGNITION → CAMPUS DECISION</div><h2>Your plate. In focus.</h2><div class="plate-zoom-wrap" id="plate-zoom"><span class="plate-placeholder">${icon("car")}The captured plate appears here</span></div><div class="recognized-plate" id="recognized-plate">— — —</div><div class="scan-result-state" id="scan-result-state">${icon("eye")}Ready to capture</div><p class="scan-result-reason" id="scan-result-reason">Start your camera or choose a photo. OCR reads the actual pixels, and Python decides whether the vehicle may enter.</p><div class="ocr-progress"><span id="ocr-progress"></span></div><div class="scan-metadata"><div><small>OCR confidence</small><strong id="scan-confidence">Not read yet</strong></div><div><small>Input source</small><strong id="scan-source">Example photo</strong></div><div><small>Recognition engine</small><strong>Local Tesseract OCR</strong></div><div><small>Decision reference</small><strong id="scan-event">Awaiting capture</strong></div></div><div class="scanner-error" id="scanner-error" role="alert"></div><button class="btn subtle" data-camera="manual">${icon("shield")}Manual review / correction</button><button class="btn subtle" data-camera="resume">${icon("refresh")}New capture</button><p class="scanner-readonly-label">A camera needs browser permission. If the camera is unavailable or permission is denied, upload a clear car photo instead. Arabic OCR quality depends on plate layout and lighting; uncertain readings request review.</p></aside></div></div>`;
  }
  function message(text, error = false) {
    const el = q(error ? "#scanner-error" : "#scan-result-reason");
    if (el) el.textContent = text;
  }
  function status(text) {
    const el = q("#scan-result-state");
    if (el) el.innerHTML = icon(scan.busy ? "refresh" : "eye") + esc(text);
  }
  function progress(n) {
    const el = q("#ocr-progress");
    if (el) el.style.width = Math.round(n * 100) + "%";
  }
  function clearResult() {
    scan.last = null;
    scan.attempts = [];
    q("#camera-result").classList.remove("verified", "denied");
    q("#recognized-plate").textContent = "— — —";
    q("#scan-confidence").textContent = "Not read yet";
    q("#scan-event").textContent = "Awaiting capture";
    q("#plate-zoom").innerHTML =
      `<span class="plate-placeholder">${icon("car")}The captured plate appears here</span>`;
    q("#scanner-error").textContent = "";
    progress(0);
  }
  function setBusy(value) {
    scan.busy = value;
    for (const b of scan.host?.querySelectorAll("[data-camera]") || [])
      b.disabled = value;
    if (q("#camera-stage"))
      q("#camera-stage").classList.toggle("scanning", value);
  }
  function stopStream() {
    if (scan.stream) {
      scan.stream.getTracks().forEach((t) => t.stop());
      scan.stream = null;
    }
    cancelAnimationFrame(scan.loop);
    const v = q("#camera-video");
    if (v) v.srcObject = null;
  }
  function stop() {
    scan.generation++;
    stopStream();
    scan.host = null;
    scan.busy = false;
    scan.last = null;
    scan.attempts = [];
  }
  function logout() {
    stop();
    const worker = scan.worker;
    scan.worker = null;
    scan.language = null;
    if (worker) worker.terminate().catch(() => {});
  }
  function source(name, caption, live = false) {
    scan.source = name;
    q("#camera-source-badge").textContent = live
      ? "Live camera"
      : name === "example"
        ? "Example photo"
        : "Uploaded photo";
    q("#scan-source").textContent = live
      ? "Live camera"
      : name === "example"
        ? "Example photo"
        : "Car photo";
    q("#camera-feed-tag").textContent = live ? "LIVE CAMERA" : "PHOTO INPUT";
    q("#camera-feed-tag").classList.toggle("live", live);
    q("#camera-source-caption").textContent = caption;
  }
  function drawImage(image) {
    const canvas = q("#camera-canvas"),
      stage = q("#camera-stage"),
      expectedHeight = Math.round(
        (canvas.width * stage.clientHeight) / stage.clientWidth,
      );
    if (canvas.height !== expectedHeight) canvas.height = expectedHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.fillStyle = "#05090e";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const width = image.videoWidth || image.naturalWidth || image.width,
      height = image.videoHeight || image.naturalHeight || image.height;
    const ratio = Math.min(canvas.width / width, canvas.height / height),
      w = width * ratio,
      h = height * ratio;
    ctx.drawImage(image, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h);
    q("#camera-frame-meta").textContent =
      `${width} × ${height} INPUT · LOCAL OCR`;
  }
  function cropOverlay() {
    const r = q("#camera-reticle");
    if (r)
      Object.assign(r.style, {
        left: scan.crop.x * 100 + "%",
        top: scan.crop.y * 100 + "%",
        width: scan.crop.w * 100 + "%",
        height: scan.crop.h * 100 + "%",
      });
  }
  async function photo(url, name = "example") {
    if (scan.busy) return;
    stopStream();
    scan.frozen = true;
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
      if (!scan.host?.isConnected) return;
      clearResult();
      drawImage(img);
      scan.crop = { x: 0.28, y: 0.6, w: 0.44, h: 0.16 };
      cropOverlay();
      source(
        name,
        name === "example"
          ? "AI-generated example car photo · its visible plate is read by the actual OCR engine"
          : "Your uploaded car photo · processed locally in this browser",
      );
      status("Frame the plate, then capture");
      message(
        "Drag a rectangle tightly around the number plate. Then capture to read and validate entry.",
      );
    } catch (e) {
      message(
        "Could not open this photo. Choose a clear PNG, JPEG or WebP image.",
        true,
      );
    }
  }
  async function start() {
    if (scan.busy) return;
    q("#scanner-error").textContent = "";
    stopStream();
    if (!navigator.mediaDevices?.getUserMedia) {
      message(
        "Camera access is unavailable in this browser. Open the local site in Chrome/Edge or upload a car photo.",
        true,
      );
      return;
    }
    try {
      scan.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      });
      if (!scan.host?.isConnected) {
        stopStream();
        return;
      }
      clearResult();
      const v = q("#camera-video");
      v.srcObject = scan.stream;
      await v.play();
      scan.frozen = false;
      source(
        "camera",
        "Live camera · the number plate will be read from the captured car frame",
        true,
      );
      status("Live camera connected");
      message(
        "Place the real car plate inside the frame, or drag to adjust the reading area.",
      );
      const render = () => {
        if (!scan.host?.isConnected || !scan.stream) return;
        if (!scan.frozen && v.readyState >= 2) drawImage(v);
        scan.loop = requestAnimationFrame(render);
      };
      render();
    } catch (error) {
      const text =
        error.name === "NotAllowedError"
          ? "Camera permission was denied. Allow camera access in your browser, or upload a car photo."
          : error.name === "NotFoundError"
            ? "No camera was found. Connect a camera or upload a car photo."
            : "The camera could not start. Check that another application is not using it, or upload a photo.";
      message(text, true);
    }
  }
  let scriptPromise;
  async function engine(language) {
    if (!window.Tesseract) {
      scriptPromise ||= new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.src = "/parknova/vendor/ocr/tesseract.min.js";
        script.onload = resolve;
        script.onerror = () =>
          reject(new Error("The local OCR library could not load."));
        document.head.append(script);
      });
      await scriptPromise;
    }
    if (scan.worker && scan.language === language) return scan.worker;
    if (scan.worker) await scan.worker.terminate();
    status("Preparing local recognition engine");
    scan.worker = await Tesseract.createWorker(language, 1, {
      workerPath: location.origin + "/parknova/vendor/ocr/worker.min.js",
      corePath: location.origin + "/parknova/vendor/ocr",
      langPath: location.origin + "/parknova/vendor/ocr/lang",
      gzip: false,
      workerBlobURL: false,
      cacheMethod: "none",
      logger: (m) => {
        if (!scan.busy) return;
        const p = m.progress || 0;
        if (m.status === "recognizing text") {
          progress(0.3 + p * 0.55);
          status("Reading the plate pixels…");
        } else {
          progress(0.03 + p * 0.24);
          status("Preparing local OCR…");
        }
      },
    });
    scan.language = language;
    return scan.worker;
  }
  function normalize(text) {
    return String(text)
      .normalize("NFKC")
      .toUpperCase()
      .replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 1632))
      .replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 1776))
      .replace(/[^\p{L}\p{N}]/gu, "");
  }
  function cropCanvas() {
    const full = q("#camera-canvas"),
      r = scan.crop,
      c = document.createElement("canvas");
    c.width = Math.min(2200, Math.round(full.width * r.w * 2));
    c.height = Math.round((c.width * (full.height * r.h)) / (full.width * r.w));
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(
      full,
      full.width * r.x,
      full.height * r.y,
      full.width * r.w,
      full.height * r.h,
      0,
      0,
      c.width,
      c.height,
    );
    return tightenPlate(c);
  }
  function tightenPlate(source) {
    // Detect a light, elongated plate panel inside the user-selected area.
    // This uses image pixels only; registered plate numbers never influence OCR.
    const ctx = source.getContext("2d", { willReadFrequently: true }),
      w = source.width,
      h = source.height,
      pixels = ctx.getImageData(0, 0, w, h).data;
    let best = null;
    for (const threshold of [165, 140, 115]) {
      const mask = new Uint8Array(w * h),
        seen = new Uint8Array(w * h),
        queue = new Int32Array(w * h);
      for (let i = 0; i < w * h; i++) {
        const j = i * 4;
        mask[i] =
          (pixels[j] + pixels[j + 1] + pixels[j + 2]) / 3 > threshold ? 1 : 0;
      }
      for (let i = 0; i < mask.length; i++) {
        if (!mask[i] || seen[i]) continue;
        let head = 0,
          tail = 1,
          count = 0,
          minX = w,
          maxX = 0,
          minY = h,
          maxY = 0;
        queue[0] = i;
        seen[i] = 1;
        while (head < tail) {
          const at = queue[head++],
            x = at % w,
            y = Math.floor(at / w);
          count++;
          minX = Math.min(minX, x);
          maxX = Math.max(maxX, x);
          minY = Math.min(minY, y);
          maxY = Math.max(maxY, y);
          for (const n of [
            x > 0 ? at - 1 : -1,
            x < w - 1 ? at + 1 : -1,
            y > 0 ? at - w : -1,
            y < h - 1 ? at + w : -1,
          ])
            if (n >= 0 && mask[n] && !seen[n]) {
              seen[n] = 1;
              queue[tail++] = n;
            }
        }
        const bw = maxX - minX + 1,
          bh = maxY - minY + 1,
          aspect = bw / bh,
          fill = count / (bw * bh);
        if (
          bw < w * 0.22 ||
          bh < h * 0.12 ||
          bh > h * 0.94 ||
          aspect < 2 ||
          aspect > 7.5 ||
          fill < 0.32
        )
          continue;
        const score =
          bw * bh * fill * (1 - Math.abs((minX + maxX) / 2 - w / 2) / w);
        if (!best || score > best.score)
          best = { x: minX, y: minY, w: bw, h: bh, score };
      }
    }
    const region = best || { x: 0, y: 0, w, h };
    // Remove the plate's dark physical frame, which OCR can mistake for I or |.
    const b = best
      ? {
          x: region.x + region.w * 0.045,
          y: region.y + region.h * 0.075,
          w: region.w * 0.91,
          h: region.h * 0.85,
        }
      : region;
    const result = document.createElement("canvas");
    result.width = Math.min(2000, Math.max(800, b.w));
    result.height = Math.round((result.width * b.h) / b.w);
    const out = result.getContext("2d", { willReadFrequently: true });
    out.fillStyle = "white";
    out.fillRect(0, 0, result.width, result.height);
    out.drawImage(
      source,
      b.x,
      b.y,
      b.w,
      b.h,
      0,
      0,
      result.width,
      result.height,
    );
    // A clean margin and contrast normalization improve recognition of real plates.
    const data = out.getImageData(0, 0, result.width, result.height);
    let low = 255,
      high = 0;
    for (let i = 0; i < data.data.length; i += 4) {
      const gray = (data.data[i] + data.data[i + 1] + data.data[i + 2]) / 3;
      low = Math.min(low, gray);
      high = Math.max(high, gray);
    }
    for (let i = 0; i < data.data.length; i += 4) {
      let gray = (data.data[i] + data.data[i + 1] + data.data[i + 2]) / 3;
      gray = Math.max(
        0,
        Math.min(255, ((gray - low) / Math.max(1, high - low)) * 255),
      );
      gray = gray < 125 ? 0 : 255;
      data.data[i] = data.data[i + 1] = data.data[i + 2] = gray;
    }
    out.putImageData(data, 0, 0);
    const padded = document.createElement("canvas");
    padded.width = result.width + 48;
    padded.height = result.height + 40;
    const p = padded.getContext("2d");
    p.fillStyle = "white";
    p.fillRect(0, 0, padded.width, padded.height);
    p.drawImage(result, 24, 20);
    return padded;
  }
  async function capture() {
    if (scan.busy || !scan.host) return;
    const current = ++scan.generation;
    scan.frozen = true;
    q("#scanner-error").textContent = "";
    q("#camera-result").classList.remove("verified", "denied");
    setBusy(true);
    progress(0.02);
    const plateCrop = cropCanvas(),
      image = new Image();
    image.src = plateCrop.toDataURL("image/png");
    image.alt = "Magnified plate cropped from the captured car frame";
    q("#plate-zoom").replaceChildren(image);
    q("#recognized-plate").textContent = "READING…";
    try {
      const language = q("#camera-language").value,
        worker = await engine(language);
      await worker.setParameters({
        tessedit_pageseg_mode: "7",
        tessedit_char_whitelist: "",
        user_defined_dpi: "150",
      });
      let output = await worker.recognize(
        plateCrop,
        {},
        { text: true, blocks: true },
      );
      scan.attempts = [
        { text: output.data.text, confidence: output.data.confidence },
      ];
      let plate = normalize(output.data.text),
        confidence = Number(output.data.confidence) || 0;
      // Sparse-text fallback is real OCR over the full frame, not a registry guess.
      if (plate.length < 2 || plate.length > 24 || confidence < 40) {
        await worker.setParameters({ tessedit_pageseg_mode: "11" });
        const second = await worker.recognize(
          q("#camera-canvas"),
          {},
          { text: true, blocks: true },
        );
        scan.attempts.push({
          text: second.data.text,
          confidence: second.data.confidence,
        });
        const lines = second.data.text
          .split("\n")
          .map(normalize)
          .filter((v) => v.length >= 2 && v.length <= 24);
        const candidate = lines.sort(
          (a, b) =>
            (/\d/.test(b) ? 1 : 0) - (/\d/.test(a) ? 1 : 0) ||
            b.length - a.length,
        )[0];
        if (
          candidate &&
          Number(second.data.confidence) > confidence &&
          (/\d/.test(candidate) || !/\d/.test(plate))
        ) {
          plate = candidate;
          confidence = Number(second.data.confidence) || 0;
        }
      }
      if (current !== scan.generation || !scan.host?.isConnected) return;
      q("#recognized-plate").textContent = plate || "NOT READ";
      q("#scan-confidence").textContent = Math.round(confidence) + "%";
      scan.last = { plate, confidence };
      if (plate.length < 2 || plate.length > 24) {
        q("#camera-result").classList.add("denied");
        status("No readable plate found");
        message(
          "Crop closer to the plate and try again with a clearer photo or better lighting.",
        );
        progress(1);
        return;
      }
      status("Checking campus authorization…");
      progress(0.9);
      const gate = q("#camera-gate").value;
      const result = await api("action", {
        action: "gate.scan",
        data: {
          gate_id: gate,
          plate,
          confidence: Math.min(1, Math.max(0, confidence / 100)),
        },
      });
      if (current !== scan.generation || !scan.host?.isConnected) return;
      q("#camera-result").classList.add(result.granted ? "verified" : "denied");
      q("#scan-result-state").innerHTML =
        icon(result.granted ? "check" : "shield") +
        (result.granted
          ? "Entry granted · verified"
          : "Entry denied · review required");
      message(result.message);
      q("#scan-event").textContent =
        result.event_id?.slice(0, 12) || "Recorded";
      progress(1);
      await refresh(false);
    } catch (error) {
      if (current === scan.generation && scan.host?.isConnected) {
        q("#camera-result").classList.add("denied");
        q("#recognized-plate").textContent = scan.last?.plate || "REVIEW";
        status("Scan needs attention");
        message(
          error.message ||
            "The recognition engine could not complete this scan. Please retry.",
          true,
        );
      }
    } finally {
      if (current === scan.generation) {
        if (scan.host?.isConnected) setBusy(false);
        stopStream();
        if (scan.host?.isConnected && scan.source === "camera") {
          q("#camera-feed-tag").textContent = "CAPTURED FRAME";
          q("#camera-feed-tag").classList.remove("live");
          q("#camera-source-badge").textContent = "Captured camera";
          q("#camera-source-caption").textContent =
            "Captured camera frame · camera stopped after capture";
        }
      }
    }
  }
  function mount(page, state) {
    if (page !== "scanner") {
      if (scan.host) stop();
      return;
    }
    const host = document.querySelector("#camera-workspace");
    if (!host || host === scan.host) {
      update(state);
      return;
    }
    stop();
    scan.host = host;
    scan.state = state;
    let startPoint;
    const stage = q("#camera-stage");
    stage.addEventListener("pointerdown", (e) => {
      if (scan.busy) return;
      const r = stage.getBoundingClientRect();
      startPoint = {
        x: (e.clientX - r.left) / r.width,
        y: (e.clientY - r.top) / r.height,
      };
      stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener("pointermove", (e) => {
      if (!startPoint || scan.busy) return;
      const r = stage.getBoundingClientRect(),
        x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
        y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
      scan.crop = {
        x: Math.min(x, startPoint.x),
        y: Math.min(y, startPoint.y),
        w: Math.abs(x - startPoint.x),
        h: Math.abs(y - startPoint.y),
      };
      cropOverlay();
    });
    stage.addEventListener("pointerup", () => {
      if (scan.crop.w < 0.03 || scan.crop.h < 0.025)
        scan.crop = { x: 0.28, y: 0.6, w: 0.44, h: 0.16 };
      startPoint = null;
      cropOverlay();
    });
    q("#camera-photo").addEventListener("change", (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 15 * 1024 * 1024) {
        message("Choose a car photo up to 15 MB.", true);
        return;
      }
      const url = URL.createObjectURL(f);
      photo(url, "photo").finally(() => URL.revokeObjectURL(url));
    });
    photo("/parknova/assets/scan-car-example.png");
  }
  function update(state) {
    scan.state = state;
    const select = q("#camera-gate");
    if (select && state?.gates) {
      const keys = state.gates.map((g) => g.id).join("|"),
        current = Array.from(select.options, (o) => o.value).join("|");
      if (keys !== current) {
        const selected = select.value;
        select.innerHTML = state.gates
          .map((g) => `<option value="${attr(g.id)}">${esc(g.name)}</option>`)
          .join("");
        if (state.gates.some((g) => g.id === selected)) select.value = selected;
      }
    }
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-camera]");
    if (!b || !scan.host) return;
    switch (b.dataset.camera) {
      case "start":
        start();
        break;
      case "upload":
        q("#camera-photo").click();
        break;
      case "example":
        photo("/parknova/assets/scan-car-example.png");
        break;
      case "capture":
        capture();
        break;
      case "resume":
        if (scan.source === "camera") start();
        else {
          status("Ready for another capture");
          message(
            "Adjust the frame if needed, then capture the actual plate again.",
          );
        }
        break;
      case "manual":
        action("gate-manual", { gate_id: q("#camera-gate").value });
        break;
    }
  });
  window.addEventListener("pagehide", stop);
  window.CameraScan = {
    view,
    mount,
    update,
    stop,
    logout,
    getState: () => ({
      source: scan.source,
      busy: scan.busy,
      plate: scan.last?.plate,
      confidence: scan.last?.confidence,
      streaming: !!scan.stream,
      attempts: scan.attempts,
    }),
  };
})();
