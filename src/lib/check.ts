/**
 * Open the site with ?check on the end to see, on the page itself, how far the
 * 3D drive got. Phones have no console to look at. Does nothing otherwise.
 */
let panel: HTMLElement | undefined;

export function note(message: string) {
  if (!new URLSearchParams(window.location.search).has("check")) return;
  if (!panel) {
    panel = document.createElement("pre");
    panel.id = "check";
    panel.style.cssText =
      "position:fixed;inset:auto 0 0;z-index:99;max-height:55vh;overflow:auto;margin:0;padding:12px;background:#000;color:#fff;font:13px/1.4 monospace;white-space:pre-wrap;overflow-wrap:anywhere";
    document.body.append(panel);
    window.addEventListener("error", (event) => note(`Error: ${event.message}`));
    note(navigator.userAgent);
    note(
      `Screen ${window.innerWidth}x${window.innerHeight} at ${window.devicePixelRatio}, less motion: ${
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "yes" : "no"
      }`,
    );
  }
  panel.append(`${(performance.now() / 1000).toFixed(1)}s ${message}\n`);
}
