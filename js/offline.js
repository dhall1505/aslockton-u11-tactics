const TEXT = {
  loading: "Downloading…",
  ready: "Available offline ✓",
  error: "Couldn't save for offline. Refresh on Wi-Fi.",
  need: "Connect once on Wi-Fi to download.",
};

function setStatus(node, state) {
  if (!node) return;
  node.dataset.state = state;
  node.textContent = TEXT[state];
}

function showUpdate() {
  if (document.querySelector(".update-bar")) return;
  const bar = document.createElement("button");
  bar.type = "button";
  bar.className = "update-bar";
  bar.textContent = "Update ready. Tap to refresh.";
  bar.addEventListener("click", () => location.reload());
  document.body.append(bar);
}

export function startOffline(node) {
  if (!node) return;
  if (!("serviceWorker" in navigator)) {
    setStatus(node, "need");
    return;
  }
  let hadController = !!navigator.serviceWorker.controller;
  setStatus(node, hadController ? "ready" : "loading");

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (!hadController) {
      hadController = true;
      setStatus(node, "ready");
      return;
    }
    showUpdate();
  });

  navigator.serviceWorker.addEventListener("message", (event) => {
    if (event.data && event.data.type === "OFFLINE_READY") setStatus(node, "ready");
  });

  const track = (worker) => {
    if (!worker) return;
    worker.addEventListener("statechange", () => {
      if (worker.state === "activated") setStatus(node, "ready");
      if (worker.state === "redundant" && !navigator.serviceWorker.controller) setStatus(node, "error");
    });
  };

  navigator.serviceWorker
    .register("./sw.js", { scope: "./", updateViaCache: "none" })
    .then((reg) => {
      track(reg.installing);
      reg.addEventListener("updatefound", () => {
        setStatus(node, "loading");
        track(reg.installing);
      });
      if (reg.active && navigator.serviceWorker.controller) setStatus(node, "ready");
      return reg.update();
    })
    .catch(() => setStatus(node, "error"));

  if (!navigator.onLine && !navigator.serviceWorker.controller) setStatus(node, "need");
}
