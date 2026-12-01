/*
 * Cookie consent and visitor analytics for kapptek.com.
 * Nothing is loaded until the visitor accepts. The choice is stored in the browser
 * and can be changed from any element marked with data-cookie-preferences.
 */
(function () {
  "use strict";

  var STORAGE_KEY = "kapptek-consent";
  var HUBSPOT_SCRIPT_URL = "https://js.hs-scripts.com/52380381.js";
  var CLARITY_PROJECT_ID = "zljagkct2r";
  // Analytics only run on the public site, so previews and local copies do not add visits.
  var PRODUCTION_HOST = "kapptek.com";
  var TRACKING_COOKIE_PREFIXES = ["__hs", "hubspotutk", "_clck", "_clsk", "CLID", "MUID"];

  var TEXTS = {
    es: {
      title: "Cookies de análisis",
      body: "Usamos cookies para entender cómo se usa este sitio y mejorar su contenido. Solo se activan si usted las acepta.",
      accept: "Aceptar",
      reject: "Rechazar",
      preferences: "Preferencias de cookies",
      policy: "Política de privacidad",
      label: "Aviso de cookies"
    },
    en: {
      title: "Analytics cookies",
      body: "We use cookies to understand how this site is used and to improve its content. They are only enabled if you accept them.",
      accept: "Accept",
      reject: "Reject",
      preferences: "Cookie preferences",
      policy: "Privacy policy",
      label: "Cookie notice"
    }
  };

  var STYLES =
    ".consent{position:fixed;left:16px;right:16px;bottom:16px;z-index:1000;display:flex;justify-content:center;pointer-events:none}" +
    ".consent-card{pointer-events:auto;max-width:720px;width:100%;background:#fff;color:#1f2a37;border:1px solid #dfe4ea;border-radius:20px;" +
    "box-shadow:0 24px 48px -24px rgba(31,42,55,.45);padding:20px 22px;display:flex;flex-wrap:wrap;align-items:center;gap:14px 20px;" +
    "font-family:Inter,'Segoe UI',system-ui,-apple-system,Arial,sans-serif}" +
    ".consent-text{flex:1 1 320px;min-width:0}" +
    ".consent-text b{display:block;font-size:15px;font-weight:800;letter-spacing:-.01em}" +
    ".consent-text span{display:block;font-size:14px;line-height:1.5;color:#5b6776;margin-top:4px}" +
    ".consent-text i{font-style:normal}.consent-text a{color:#2f5d7c;font-weight:600}" +
    ".consent-actions{display:flex;gap:10px;flex-wrap:wrap}" +
    ".consent-actions button{font:inherit;font-size:14px;font-weight:600;border-radius:999px;padding:10px 20px;cursor:pointer;border:1.5px solid transparent}" +
    ".consent-accept{background:#ff7a59;color:#ffffff}.consent-accept:hover{background:#f2643f}" +
    ".consent-reject{background:#fff;color:#1f2a37;border-color:#cbd5e1!important}.consent-reject:hover{border-color:#94a3b8!important}" +
    ".cookie-link{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-decoration:underline;text-underline-offset:3px}" +
    "@media (max-width:520px){.consent-actions{width:100%}.consent-actions button{flex:1}}";

  // The policy lives next to this file, whatever folder the current page is in.
  var POLICY_URL = new URL("privacidad.html", document.currentScript.src).href;

  var banner = null;
  var trackingLoaded = false;

  function currentTexts() {
    return document.documentElement.lang === "en" ? TEXTS.en : TEXTS.es;
  }

  function readChoice() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (err) { return null; }
  }

  function storeChoice(choice) {
    try { localStorage.setItem(STORAGE_KEY, choice); } catch (err) { /* storage unavailable: ask again next visit */ }
  }

  function loadScript(url, id) {
    var script = document.createElement("script");
    script.async = true;
    script.src = url;
    if (id) { script.id = id; }
    document.head.appendChild(script);
  }

  function isProductionHost() {
    var host = window.location.hostname;
    return host === PRODUCTION_HOST || host.slice(-(PRODUCTION_HOST.length + 1)) === "." + PRODUCTION_HOST;
  }

  function loadTracking() {
    if (trackingLoaded || !isProductionHost()) { return; }
    trackingLoaded = true;
    loadScript(HUBSPOT_SCRIPT_URL, "hs-script-loader");
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    loadScript("https://www.clarity.ms/tag/" + CLARITY_PROJECT_ID);
    window.clarity("consent");
  }

  // Best effort: the analytics cookies set on this domain are removed when consent is withdrawn.
  function clearTrackingCookies() {
    var host = window.location.hostname;
    var domains = ["", host, "." + host, "." + host.split(".").slice(-2).join(".")];
    document.cookie.split(";").forEach(function (entry) {
      var name = entry.split("=")[0].trim();
      var isTracking = TRACKING_COOKIE_PREFIXES.some(function (prefix) { return name.indexOf(prefix) === 0; });
      if (!isTracking) { return; }
      domains.forEach(function (domain) {
        document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (domain ? "; domain=" + domain : "");
      });
    });
  }

  function closeBanner() {
    if (banner) { banner.remove(); banner = null; }
  }

  function choose(choice) {
    var hadTracking = trackingLoaded;
    storeChoice(choice);
    closeBanner();
    if (choice === "accepted") { loadTracking(); return; }
    clearTrackingCookies();
    // Scripts that are already running cannot be unloaded: a reload leaves the page without them.
    if (hadTracking) { window.location.reload(); }
  }

  function renderBanner() {
    var text = currentTexts();
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "consent";
      banner.setAttribute("role", "region");
      document.body.appendChild(banner);
    }
    banner.setAttribute("aria-label", text.label);
    banner.innerHTML =
      '<div class="consent-card"><div class="consent-text"><b></b><span><i></i> <a></a></span></div>' +
      '<div class="consent-actions"><button type="button" class="consent-reject"></button>' +
      '<button type="button" class="consent-accept"></button></div></div>';
    banner.querySelector("b").textContent = text.title;
    banner.querySelector("i").textContent = text.body;
    banner.querySelector("a").textContent = text.policy;
    banner.querySelector("a").href = POLICY_URL;
    var reject = banner.querySelector(".consent-reject");
    var accept = banner.querySelector(".consent-accept");
    reject.textContent = text.reject;
    accept.textContent = text.accept;
    reject.addEventListener("click", function () { choose("rejected"); });
    accept.addEventListener("click", function () { choose("accepted"); });
  }

  function renderPreferenceLinks() {
    var label = currentTexts().preferences;
    document.querySelectorAll("[data-cookie-preferences]").forEach(function (link) { link.textContent = label; });
  }

  function start() {
    var style = document.createElement("style");
    style.textContent = STYLES;
    document.head.appendChild(style);

    renderPreferenceLinks();
    document.querySelectorAll("[data-cookie-preferences]").forEach(function (link) {
      link.addEventListener("click", renderBanner);
    });

    // The site switches language by changing the lang attribute of the page.
    new MutationObserver(function () {
      renderPreferenceLinks();
      if (banner) { renderBanner(); }
    }).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });

    var choice = readChoice();
    if (choice === "accepted") { loadTracking(); }
    else if (choice !== "rejected") { renderBanner(); }
  }

  if (document.readyState === "loading") { document.addEventListener("DOMContentLoaded", start); }
  else { start(); }
})();
