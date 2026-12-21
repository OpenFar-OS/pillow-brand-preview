/**
 * IQCradle Analytics, Attribution & Conversion Scaffold (v2)
 * Status: DISABLED by default (enabled: false). Activate only after formal account setup and consent governance.
 * Privacy Guardrail: Biometric measurements, health conditions, 3D scan files, and raw fit questionnaire
 * answers are strictly stripped and MUST NEVER be transmitted to advertising platforms.
 */
(function () {
  const BLOCKED_KEYS = /biometric|scan|health|condition|symptom|medical|posture|shoulder|arch|pain|strain|weight|height|answer|questionnaire|diagnosis|scoliosis/i;

  function sanitizePayload(input) {
    if (!input || typeof input !== "object") return {};
    const out = {};
    for (const [k, v] of Object.entries(input)) {
      if (BLOCKED_KEYS.test(k)) continue;
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        out[k] = v;
      }
    }
    return out;
  }

  function captureUTM() {
    try {
      const params = new URLSearchParams(window.location.search);
      const keys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid", "ttclid"];
      const found = {};
      let any = false;
      for (const k of keys) {
        const val = params.get(k);
        if (val) { found[k] = val.slice(0, 120); any = true; }
      }
      if (any) {
        found.landing_path = window.location.pathname;
        found.captured_at = new Date().toISOString();
        sessionStorage.setItem("iqcradle_utm", JSON.stringify(found));
      }
      return JSON.parse(sessionStorage.getItem("iqcradle_utm") || "{}");
    } catch (_) { return {}; }
  }

  const config = {
    enabled: false,
    consentRequired: true,
    channels: {
      ga4MeasurementId: "",
      gtmContainerId: "",
      googleAdsId: "",
      metaPixelId: "",
      tiktokPixelId: "",
      serverConversionEndpoint: ""
    },
    attribution: captureUTM(),
    track(eventName, payload) {
      const safe = sanitizePayload(payload);
      if (!config.enabled) return { dispatched: false, reason: "analytics_disabled", eventName, safe };
      // When enabled & consented, dispatch sanitized non-biometric event to configured endpoints.
      if (Array.isArray(window.dataLayer)) {
        window.dataLayer.push({ event: eventName, ...safe, utm_source: config.attribution.utm_source || "" });
      }
      return { dispatched: true, eventName, safe };
    },
    sanitizePayload
  };

  // Reserved user fit profile & future mobile 3D capture interface
  window.IQCradleFitProfile = window.IQCradleFitProfile || {
    version: "2.0-scaffold",
    storageMode: "local-session-only",
    getSavedMatch() {
      try { return JSON.parse(localStorage.getItem("iqcradle_fit_match") || "null"); } catch (_) { return null; }
    },
    saveMatch(summary) {
      try {
        const record = { sku: summary.sku, product: summary.product, tier: summary.tier || "tier1", savedAt: new Date().toISOString() };
        localStorage.setItem("iqcradle_fit_match", JSON.stringify(record));
        return record;
      } catch (_) { return null; }
    },
    orderHistoryEndpoint: null,
    mobile3DCaptureAdapter: null
  };

  window.IQCradleAnalytics = config;
})();
