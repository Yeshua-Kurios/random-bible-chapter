// Independent of reader initialization: even a reader/script error must not
// prevent a user from learning that a deployed build is ready.
(() => {
  const build = document.querySelector('meta[name="build"]')?.content || "";
  const banner = document.getElementById("update-banner");
  const reloadButton = document.getElementById("update-reload");
  const label = document.getElementById("build-label");
  const serviceWorker = navigator.serviceWorker;
  let registration = null;
  let requested = false;
  let checking = false;
  let latestBuild = null;
  label.textContent = `Version ${build && !build.startsWith("__") ? build.slice(0, 7) : "local"} ·`;

  function showUpdate(nextBuild) {
    if (nextBuild) banner.dataset.build = nextBuild;
    banner.hidden = false;
    document.body.classList.add("has-update-banner");
  }

  function inspectWorker() {
    if (registration?.waiting && serviceWorker?.controller && latestBuild !== build) showUpdate();
  }

  async function checkForUpdate() {
    if (location.protocol === "file:" || checking) return;
    checking = true;
    try {
      // The worker explicitly bypasses version.json; the query also bypasses
      // stale HTTP cache entries on mobile and GitHub Pages.
      const res = await fetch(`version.json?t=${Date.now()}`, {cache:"no-store"});
      if (res.ok) {
        const {build: next} = await res.json();
        if (typeof next === "string" && next) {
          latestBuild = next;
          if (next !== build) showUpdate(next);
          else {
            banner.hidden = true;
            document.body.classList.remove("has-update-banner");
          }
        }
      }
    } catch { /* offline: keep the current page and retry */ }
    try {
      inspectWorker();
      if (registration && !registration.waiting && !registration.installing) {
        await registration.update();
      }
      inspectWorker();
    } catch { /* build polling still works */ }
    finally { checking = false; }
  }

  async function reloadApp() {
    if (requested) return;
    requested = true;
    const waiting = registration?.waiting || (await serviceWorker?.getRegistration?.())?.waiting;
    if (waiting && serviceWorker?.controller) {
      reloadButton.disabled = true;
      reloadButton.textContent = "Updating…";
      try {
        waiting.postMessage({type:"SKIP_WAITING"});
        // Handle iOS workers that do not send controllerchange. This reload
        // is only scheduled after an explicit user tap, never by polling.
        setTimeout(() => { if (requested) location.reload(); }, 8000);
        return;
      } catch { /* use regular reload */ }
    }
    try { await fetch(location.href, {cache:"reload"}); } catch {}
    location.reload();
  }

  for (const id of ["update-reload","reload-app","reload-top"]) {
    document.getElementById(id)?.addEventListener("click", reloadApp);
  }

  if (serviceWorker) {
    serviceWorker.addEventListener("controllerchange", () => {
      if (requested) {
        requested = false;
        location.reload();
      } else {
        // Claiming a newly loaded page is not evidence of a newer build.
        checkForUpdate();
      }
    });
    serviceWorker.register("sw.js", {updateViaCache:"none"}).then(reg => {
      registration = reg;
      const watch = worker => {
        if (worker) worker.addEventListener("statechange", inspectWorker);
        inspectWorker();
      };
      watch(reg.installing);
      reg.addEventListener("updatefound", () => watch(reg.installing));
      checkForUpdate();
    }).catch(() => {});
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") checkForUpdate();
  });
  window.addEventListener("pageshow", checkForUpdate);
  window.addEventListener("online", checkForUpdate);
  setInterval(() => {
    if (document.visibilityState === "visible") checkForUpdate();
  }, 15000);
  checkForUpdate();
})();
