(() => {
  const calmSessions = new WeakMap();

  function onLoad(callback) {
    if (document.readyState === "complete") {
      // Let the original components mount and register their entrance animations.
      setTimeout(callback, 0);
    } else {
      window.addEventListener("load", callback, { once: true });
    }
  }

  function bindNewsletter(open) {
    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest?.("a[href]");
      if (!link || link.target === "_blank") return;
      const destination = new URL(link.href);
      const current = window.location;
      if (destination.hash === "#newsletter" && destination.origin === current.origin &&
          destination.pathname === current.pathname && destination.search === current.search) {
        event.preventDefault();
        open(link);
      }
    });
  }

  async function submitNewsletter(value) {
    const email = document.createElement("input");
    email.type = "email";
    email.required = true;
    email.value = typeof value === "string" ? value.trim() : "";
    if (!email.validity.valid) {
      const message = email.validity.valueMissing ? "Enter your email address." : "Enter a valid email address.";
      throw Object.assign(new Error(message), { response: { data: { errors: { email: [message] } } } });
    }
    return { status: 200 };
  }

  async function playOptional(video) {
    if (!video || !(video.getAttribute("src") || video.querySelector("source[src]"))) return false;
    try {
      await video.play();
      return true;
    } catch {
      return false;
    }
  }

  function stopCalm(video) {
    calmSessions.get(video)?.();
  }

  function playCalm(video, onStep, onEnd) {
    stopCalm(video);
    let backdrop;
    let progressTimer;
    let endTimer;

    function fallback() {
      if (backdrop || calmSessions.get(video) !== cleanup) return;
      backdrop = document.createElement("div");
      backdrop.setAttribute("aria-hidden", "true");
      Object.assign(backdrop.style, {
        position: "absolute", inset: "0", pointerEvents: "none",
        background: "radial-gradient(ellipse at center, var(--color-primary) 0, var(--color-text) 37%, transparent 68%)"
      });
      video.after(backdrop);
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        backdrop.animate?.([{ opacity: 0.35, transform: "scale(.88)" }, { opacity: 1, transform: "scale(1.08)" }], {
          duration: 5000, direction: "alternate", easing: "ease-in-out", iterations: Infinity
        });
      }
      const started = performance.now();
      function update() {
        const step = Math.min(3, Math.floor((performance.now() - started) / 20000) + 1);
        onStep("0" + step);
      }
      update();
      progressTimer = setInterval(update, 20000);
      endTimer = setTimeout(onEnd, 60000);
    }

    function cleanup() {
      video.removeEventListener("error", fallback);
      clearInterval(progressTimer);
      clearTimeout(endTimer);
      backdrop?.remove();
      if (!video.paused) video.pause();
      calmSessions.delete(video);
    }

    calmSessions.set(video, cleanup);
    video.addEventListener("error", fallback, { once: true });
    playOptional(video).then((playing) => { if (!playing) fallback(); });
  }

  window.sitePreview = { onLoad, bindNewsletter, submitNewsletter, playOptional, playCalm, stopCalm };
})();
