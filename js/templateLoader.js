/* =========================================================================
   HTML TEMPLATE LOADER (FETCHES PURE HTML FRAGMENTS FROM /templates)
   ========================================================================= */
const TEMPLATE_LOADER = (() => {
  let loaded = false;

  async function init() {
    if (loaded) return;
    const [monthTplHtml, guideHtml] = await Promise.all([
      fetch("templates/monthCard.html").then(res => res.text()),
      fetch("templates/guideModal.html").then(res => res.text())
    ]);

    // Register <template> nodes from templates/monthCard.html into document
    const holder = document.createElement("div");
    holder.style.display = "none";
    holder.innerHTML = monthTplHtml;
    document.body.appendChild(holder);

    // Populate Guide Modal directly from templates/guideModal.html
    const guideModal = document.getElementById("guideModal");
    if (guideModal) {
      guideModal.innerHTML = guideHtml;
    }

    loaded = true;
  }

  function clone(templateId) {
    const tpl = document.getElementById(templateId);
    if (!tpl) {
      throw new Error(`Template not found: ${templateId}`);
    }
    return tpl.content.firstElementChild.cloneNode(true);
  }

  return { init, clone };
})();
