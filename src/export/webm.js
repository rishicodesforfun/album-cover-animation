// MediaRecorder starts encoding asynchronously. Start the timeline from its
// start event, pace captures with paints, and drain the last frame before stop.
async function recordAttempt(
  canvas,
  draw,
  mimeType,
  style,
  signal,
  onProgress,
) {
  const stream = canvas.captureStream(style.fps);
  let recorder;
  try {
    recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 8_000_000,
    });
    const chunks = [];
    await new Promise((resolve, reject) => {
      let started = null,
        raf,
        drain,
        done = false,
        previous = -1;
      const watchdog = setTimeout(
        () => fail(new Error("The video encoder timed out.")),
        (style.duration + 15) * 1000,
      );
      const cleanup = () => {
        cancelAnimationFrame(raf);
        clearTimeout(drain);
        clearTimeout(watchdog);
        signal?.removeEventListener("abort", cancel);
      };
      const fail = (error) => {
        if (done) return;
        done = true;
        cleanup();
        if (recorder.state !== "inactive") recorder.stop();
        reject(error);
      };
      const cancel = () =>
        fail(new DOMException("Export canceled.", "AbortError"));
      signal?.addEventListener("abort", cancel, { once: true });
      recorder.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data);
      };
      recorder.onerror = (e) =>
        fail(e.error || new Error("The video encoder failed."));
      recorder.onstart = () => {
        started = performance.now();
      };
      recorder.onstop = () => {
        if (!done) {
          done = true;
          cleanup();
          resolve();
        }
      };
      const frame = (now) => {
        if (done) return;
        try {
          const elapsed = started === null ? 0 : now - started;
          const index = Math.min(
            Math.round(style.duration * style.fps) - 1,
            Math.floor((elapsed * style.fps) / 1000),
          );
          if (index !== previous || started === null) {
            draw(index);
            stream.getVideoTracks()[0]?.requestFrame?.();
            previous = index;
          }
          onProgress(Math.min(0.99, elapsed / (style.duration * 1000)));
          if (started !== null && elapsed >= style.duration * 1000) {
            drain = setTimeout(() => {
              if (recorder.state !== "inactive") recorder.stop();
            }, 150);
            return;
          }
          raf = requestAnimationFrame(frame);
        } catch (error) {
          fail(error);
        }
      };
      recorder.start(250);
      raf = requestAnimationFrame(frame);
    });
    const blob = new Blob(chunks, { type: recorder.mimeType });
    if (blob.size < 256)
      throw new Error("The encoder produced no video frames.");
    return { blob, codec: recorder.mimeType };
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}

export async function recordWebM(
  source,
  render,
  types,
  style,
  signal,
  onProgress,
  onCodec,
) {
  const canvas = document.createElement("canvas");
  canvas.width = source.width;
  canvas.height = source.height;
  canvas.className = "capture-surface";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  const ctx = canvas.getContext("2d", { alpha: true });
  const draw = (index) => {
    render(index);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, 0, 0);
  };
  try {
    let lastError;
    for (const mime of types) {
      if (signal?.aborted)
        throw new DOMException("Export canceled.", "AbortError");
      try {
        draw(0);
        const result = await recordAttempt(
          canvas,
          draw,
          mime,
          style,
          signal,
          onProgress,
        );
        onCodec(result.codec);
        onProgress(1);
        return result.blob;
      } catch (error) {
        if (error.name === "AbortError") throw error;
        lastError = error;
      }
    }
    throw new Error(
      `${lastError?.message || "WebM recording failed"} Try GIF or PNG sequence.`,
    );
  } finally {
    canvas.remove();
    canvas.width = canvas.height = 1;
  }
}
