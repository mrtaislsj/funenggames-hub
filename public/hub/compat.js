/**
 * Older iPadOS Safari (14 / 15 / 16) Compatibility Polyfills & Login Fetch Helpers
 * --------------------------------------------------------------------------------
 * - Strictly ES5 syntax so it never fails to parse on older Safari / WebKit.
 * - Strictly ZERO SVG tags and ZERO Unicode emojis.
 * - Safe polyfills for Object.hasOwn, Array/String/TypedArray.prototype.at,
 *   crypto.randomUUID, structuredClone, and CanvasRenderingContext2D.roundRect.
 * - Classic AbortController + setTimeout fetch helpers (never AbortSignal.timeout)
 *   with automatic backoff retry, elapsed_ms logging, and diagnostic failure tags.
 */
(function (root) {
  "use strict";

  function installFunEngCompat(targetRoot) {
    var g = targetRoot || (typeof window !== "undefined" ? window : globalThis);
    if (!g) return null;

    var ObjCtor = g.Object || Object;
    var ArrCtor = g.Array || Array;
    var StrCtor = g.String || String;
    var pageBootStartMs = Date.now();

    /* =========================================================================
       1. SAFE POLYFILLS (iPadOS 14 / 15 / 16 Safari)
       ========================================================================= */

    // Object.hasOwn (Safari 15.4+)
    if (typeof ObjCtor.hasOwn !== "function") {
      ObjCtor.hasOwn = function hasOwnPolyfill(obj, prop) {
        if (obj === null || obj === undefined) {
          throw new TypeError("Cannot convert undefined or null to object");
        }
        return Object.prototype.hasOwnProperty.call(Object(obj), prop);
      };
    }

    // .at() for Array, String, TypedArrays (Safari 15.4+)
    function atPolyfill(n) {
      var k = Math.trunc(Number(n)) || 0;
      if (k < 0) k += this.length;
      if (k < 0 || k >= this.length) return undefined;
      return this[k];
    }

    if (typeof ArrCtor.prototype.at !== "function") {
      try {
        Object.defineProperty(ArrCtor.prototype, "at", {
          value: atPolyfill,
          writable: true,
          enumerable: false,
          configurable: true
        });
      } catch (_) {
        ArrCtor.prototype.at = atPolyfill;
      }
    }

    if (typeof StrCtor.prototype.at !== "function") {
      try {
        Object.defineProperty(StrCtor.prototype, "at", {
          value: function stringAtPolyfill(n) {
            var s = String(this);
            var k = Math.trunc(Number(n)) || 0;
            if (k < 0) k += s.length;
            if (k < 0 || k >= s.length) return undefined;
            return s.charAt(k);
          },
          writable: true,
          enumerable: false,
          configurable: true
        });
      } catch (_) {
        // ignore
      }
    }

    var typedArrayNames = [
      "Int8Array",
      "Uint8Array",
      "Uint8ClampedArray",
      "Int16Array",
      "Uint16Array",
      "Int32Array",
      "Uint32Array",
      "Float32Array",
      "Float64Array"
    ];
    for (var ti = 0; ti < typedArrayNames.length; ti += 1) {
      var TypedCtor = g[typedArrayNames[ti]];
      if (TypedCtor && TypedCtor.prototype && typeof TypedCtor.prototype.at !== "function") {
        try {
          Object.defineProperty(TypedCtor.prototype, "at", {
            value: atPolyfill,
            writable: true,
            enumerable: false,
            configurable: true
          });
        } catch (_) {
          // ignore
        }
      }
    }

    // crypto.randomUUID (Safari 15.4+, and unavailable in non-HTTPS contexts)
    function fallbackRandomUUID() {
      var bytes = new Uint8Array(16);
      if (g.crypto && typeof g.crypto.getRandomValues === "function") {
        g.crypto.getRandomValues(bytes);
      } else {
        for (var i = 0; i < 16; i += 1) {
          bytes[i] = Math.floor(Math.random() * 256);
        }
      }
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      var hex = [];
      for (var j = 0; j < 16; j += 1) {
        var h = bytes[j].toString(16);
        hex.push(h.length === 1 ? "0" + h : h);
      }
      return (
        hex.slice(0, 4).join("") +
        "-" +
        hex.slice(4, 6).join("") +
        "-" +
        hex.slice(6, 8).join("") +
        "-" +
        hex.slice(8, 10).join("") +
        "-" +
        hex.slice(10, 16).join("")
      );
    }

    if (g.crypto && typeof g.crypto.randomUUID !== "function") {
      try {
        Object.defineProperty(g.crypto, "randomUUID", {
          value: fallbackRandomUUID,
          writable: true,
          enumerable: false,
          configurable: true
        });
      } catch (_) {
        try {
          g.crypto.randomUUID = fallbackRandomUUID;
        } catch (_err2) {
          // Read-only crypto object; callers can use FunEngCompat.randomUUID()
        }
      }
    }

    // structuredClone (Safari 15.4+)
    function fallbackStructuredClone(value, seen) {
      if (value === null || typeof value !== "object") {
        return value;
      }
      var tracker = seen || (typeof WeakMap === "function" ? new WeakMap() : null);
      if (tracker && tracker.has(value)) {
        return tracker.get(value);
      }
      if (value instanceof Date) {
        return new Date(value.getTime());
      }
      if (value instanceof RegExp) {
        return new RegExp(value.source, value.flags);
      }
      if (typeof ArrayBuffer === "function" && value instanceof ArrayBuffer) {
        return value.slice(0);
      }
      if (typeof ArrayBuffer === "function" && ArrayBuffer.isView(value)) {
        if (typeof value.slice === "function") {
          return value.slice();
        }
        return new value.constructor(value.buffer.slice(value.byteOffset, value.byteOffset + value.byteLength));
      }
      if (Array.isArray(value)) {
        var arrCopy = [];
        if (tracker) tracker.set(value, arrCopy);
        for (var i = 0; i < value.length; i += 1) {
          arrCopy[i] = fallbackStructuredClone(value[i], tracker);
        }
        return arrCopy;
      }
      if (typeof Map === "function" && value instanceof Map) {
        var mapCopy = new Map();
        if (tracker) tracker.set(value, mapCopy);
        value.forEach(function (v, k) {
          mapCopy.set(fallbackStructuredClone(k, tracker), fallbackStructuredClone(v, tracker));
        });
        return mapCopy;
      }
      if (typeof Set === "function" && value instanceof Set) {
        var setCopy = new Set();
        if (tracker) tracker.set(value, setCopy);
        value.forEach(function (v) {
          setCopy.add(fallbackStructuredClone(v, tracker));
        });
        return setCopy;
      }
      var objCopy = {};
      if (tracker) tracker.set(value, objCopy);
      var keys = Object.keys(value);
      for (var k = 0; k < keys.length; k += 1) {
        var key = keys[k];
        objCopy[key] = fallbackStructuredClone(value[key], tracker);
      }
      return objCopy;
    }

    if (typeof g.structuredClone !== "function") {
      g.structuredClone = function structuredClonePolyfill(val) {
        return fallbackStructuredClone(val, null);
      };
    }

    // CanvasRenderingContext2D.prototype.roundRect (Safari 15.4 / 16.0+)
    if (
      typeof g.CanvasRenderingContext2D === "function" &&
      g.CanvasRenderingContext2D.prototype &&
      typeof g.CanvasRenderingContext2D.prototype.roundRect !== "function"
    ) {
      g.CanvasRenderingContext2D.prototype.roundRect = function roundRectPolyfill(x, y, w, h, radii) {
        var tl = 0;
        var tr = 0;
        var br = 0;
        var bl = 0;
        if (typeof radii === "number") {
          tl = tr = br = bl = Math.max(0, radii);
        } else if (Array.isArray(radii)) {
          if (radii.length === 1) {
            tl = tr = br = bl = Math.max(0, Number(radii[0]) || 0);
          } else if (radii.length === 2) {
            tl = br = Math.max(0, Number(radii[0]) || 0);
            tr = bl = Math.max(0, Number(radii[1]) || 0);
          } else if (radii.length === 3) {
            tl = Math.max(0, Number(radii[0]) || 0);
            tr = bl = Math.max(0, Number(radii[1]) || 0);
            br = Math.max(0, Number(radii[2]) || 0);
          } else if (radii.length >= 4) {
            tl = Math.max(0, Number(radii[0]) || 0);
            tr = Math.max(0, Number(radii[1]) || 0);
            br = Math.max(0, Number(radii[2]) || 0);
            bl = Math.max(0, Number(radii[3]) || 0);
          }
        }
        var maxR = Math.min(Math.abs(w) / 2, Math.abs(h) / 2);
        tl = Math.min(tl, maxR);
        tr = Math.min(tr, maxR);
        br = Math.min(br, maxR);
        bl = Math.min(bl, maxR);

        this.moveTo(x + tl, y);
        this.lineTo(x + w - tr, y);
        if (tr > 0) this.quadraticCurveTo(x + w, y, x + w, y + tr);
        this.lineTo(x + w, y + h - br);
        if (br > 0) this.quadraticCurveTo(x + w, y + h, x + w - br, y + h);
        this.lineTo(x + bl, y + h);
        if (bl > 0) this.quadraticCurveTo(x, y + h, x, y + h - bl);
        this.lineTo(x, y + tl);
        if (tl > 0) this.quadraticCurveTo(x, y, x + tl, y);
        this.closePath();
      };
    }

    /* =========================================================================
       2. OPTIONAL API GUARDS
       ========================================================================= */

    function getAudioContextCtor() {
      try {
        return g.AudioContext || g.webkitAudioContext || null;
      } catch (_) {
        return null;
      }
    }

    function getCaches() {
      try {
        return typeof g.caches !== "undefined" && g.caches ? g.caches : null;
      } catch (_) {
        return null;
      }
    }

    function getVisualViewport() {
      try {
        return g.visualViewport || null;
      } catch (_) {
        return null;
      }
    }

    function getNavigatorLocks() {
      try {
        return g.navigator && g.navigator.locks ? g.navigator.locks : null;
      } catch (_) {
        return null;
      }
    }

    /* =========================================================================
       3. DIAGNOSTIC CLASSIFICATION & CLASSIC ABORTCONTROLLER FETCH HELPERS
       ========================================================================= */

    function sanitizeErrName(err) {
      var name = err && typeof err.name === "string" && err.name.trim() ? err.name.trim() : "Error";
      return name.replace(/[^a-zA-Z0-9_.-]/g, "").slice(0, 32) || "Error";
    }

    function classifyError(err, status) {
      if (typeof status === "number" && status >= 400) {
        return "http_" + String(status);
      }
      if (err && typeof err.__diagTag === "string" && err.__diagTag) {
        return err.__diagTag;
      }
      if (err && (err.__isTimeout || err.name === "TimeoutError" || err.name === "AbortError")) {
        return "timeout";
      }
      if (typeof g.navigator !== "undefined" && g.navigator && g.navigator.onLine === false) {
        return "offline";
      }
      var msg = err && typeof err.message === "string" ? err.message.toLowerCase() : "";
      if (
        (err && err.name === "TypeError" && (
          msg.indexOf("fetch") !== -1 ||
          msg.indexOf("load failed") !== -1 ||
          msg.indexOf("network") !== -1 ||
          msg.indexOf("cancelled") !== -1 ||
          msg.indexOf("canceled") !== -1 ||
          msg === ""
        )) ||
        msg.indexOf("networkerror") !== -1 ||
        msg.indexOf("failed to fetch") !== -1 ||
        msg.indexOf("load failed") !== -1
      ) {
        return "network";
      }
      if (err) {
        return "js_error: " + sanitizeErrName(err);
      }
      return "network";
    }

    function formatErrorWithDiag(message, diagTag) {
      var base = String(message || "Request failed.");
      if (!diagTag) return base;
      if (base.indexOf("[" + diagTag + "]") !== -1) return base;
      return base + " [" + diagTag + "]";
    }

    function logLoginDiag(payload) {
      try {
        if (typeof console !== "undefined" && typeof console.warn === "function") {
          console.warn("[FunEngLoginDiag]", JSON.stringify(payload));
        }
      } catch (_) {
        // ignore logging failures
      }
    }

    function copyOptions(options) {
      var out = {};
      if (!options || typeof options !== "object") return out;
      var keys = Object.keys(options);
      for (var i = 0; i < keys.length; i += 1) {
        out[keys[i]] = options[keys[i]];
      }
      return out;
    }

    function extractEndpointLabel(url) {
      var raw = String(url || "").trim();
      if (!raw) return "/api";
      var qIdx = raw.indexOf("?");
      var clean = qIdx !== -1 ? raw.slice(0, qIdx) : raw;
      var schemeIdx = clean.indexOf("://");
      if (schemeIdx !== -1) {
        var slashIdx = clean.indexOf("/", schemeIdx + 3);
        clean = slashIdx !== -1 ? clean.slice(slashIdx) : "/";
      }
      return clean || "/";
    }

    function appendRetryCacheBuster(url, stamp) {
      var raw = String(url || "");
      if (!raw) return raw;
      var sep = raw.indexOf("?") === -1 ? "?" : "&";
      return raw + sep + "_rt=" + String(stamp || Date.now());
    }

    function formatTimeoutDiagTag(url, elapsedMs, retryCount) {
      var endpoint = extractEndpointLabel(url);
      var ms = Math.max(0, Math.round(Number(elapsedMs) || 0));
      var r = Math.max(0, Math.floor(Number(retryCount) || 0));
      return "timeout: " + endpoint + " " + String(ms) + "ms r" + String(r);
    }

    function isTimeoutDiagTag(diagTag) {
      var s = String(diagTag || "");
      return s === "timeout" || s.indexOf("timeout:") === 0;
    }

    function fetchWithTimeout(url, options, timeoutMs, fetchOverride, externalSignal) {
      var limitMs = typeof timeoutMs === "number" && timeoutMs > 0 ? timeoutMs : 22000;
      var startedAt = Date.now();
      var fetchFn = typeof fetchOverride === "function" ? fetchOverride : g.fetch;
      if (typeof fetchFn !== "function") {
        var missingErr = new Error("fetch is unavailable");
        missingErr.name = "ReferenceError";
        missingErr.__diagTag = "js_error: ReferenceError";
        missingErr.elapsedMs = 0;
        return Promise.reject(missingErr);
      }

      if (externalSignal && externalSignal.aborted) {
        var preAbortErr = new Error("Request aborted");
        preAbortErr.name = "AbortError";
        preAbortErr.__isExternalAbort = true;
        preAbortErr.__diagTag = "aborted";
        preAbortErr.elapsedMs = 0;
        return Promise.reject(preAbortErr);
      }

      var opts = copyOptions(options);
      var AbortCtrl = g.AbortController || (typeof AbortController === "function" ? AbortController : null);
      var controller = typeof AbortCtrl === "function" ? new AbortCtrl() : null;
      var timedOut = false;
      var externallyAborted = false;
      var timerId = null;
      var onExternalAbort = null;

      if (controller) {
        opts.signal = controller.signal;
      }

      var cleanup = function () {
        if (timerId !== null) {
          clearTimeout(timerId);
          timerId = null;
        }
        if (externalSignal && onExternalAbort && typeof externalSignal.removeEventListener === "function") {
          try {
            externalSignal.removeEventListener("abort", onExternalAbort);
          } catch (_) {
            // ignore
          }
          onExternalAbort = null;
        }
      };

      return new Promise(function (resolve, reject) {
        var settled = false;

        if (externalSignal && typeof externalSignal.addEventListener === "function") {
          onExternalAbort = function () {
            externallyAborted = true;
            if (controller) {
              try {
                controller.abort();
              } catch (_) {
                // ignore
              }
            }
            if (!settled) {
              settled = true;
              cleanup();
              var extErr = new Error("Request aborted");
              extErr.name = "AbortError";
              extErr.__isExternalAbort = true;
              extErr.__diagTag = "aborted";
              extErr.elapsedMs = Math.max(0, Date.now() - startedAt);
              reject(extErr);
            }
          };
          externalSignal.addEventListener("abort", onExternalAbort);
        }

        timerId = setTimeout(function () {
          timedOut = true;
          if (controller) {
            try {
              controller.abort();
            } catch (_) {
              // ignore abort error
            }
          }
          if (!settled) {
            settled = true;
            var tErr = new Error("Request timed out after " + limitMs + "ms");
            tErr.name = "TimeoutError";
            tErr.__isTimeout = true;
            tErr.__diagTag = "timeout";
            tErr.elapsedMs = Math.max(0, Date.now() - startedAt);
            cleanup();
            reject(tErr);
          }
        }, limitMs);

        Promise.resolve()
          .then(function () {
            return fetchFn(url, opts);
          })
          .then(function (res) {
            cleanup();
            if (settled) return;
            settled = true;
            resolve({
              res: res,
              elapsedMs: Math.max(0, Date.now() - startedAt)
            });
          })
          .catch(function (err) {
            cleanup();
            if (settled) return;
            settled = true;
            var elapsed = Math.max(0, Date.now() - startedAt);
            if (externallyAborted || (externalSignal && externalSignal.aborted)) {
              var extErr = new Error("Request aborted");
              extErr.name = "AbortError";
              extErr.__isExternalAbort = true;
              extErr.__diagTag = "aborted";
              extErr.elapsedMs = elapsed;
              reject(extErr);
              return;
            }
            if (timedOut || (err && err.name === "AbortError")) {
              var abortErr = new Error("Request timed out after " + limitMs + "ms");
              abortErr.name = "TimeoutError";
              abortErr.__isTimeout = true;
              abortErr.__diagTag = "timeout";
              abortErr.elapsedMs = elapsed;
              reject(abortErr);
              return;
            }
            if (err && typeof err === "object") {
              err.elapsedMs = elapsed;
              if (!err.__diagTag) {
                err.__diagTag = classifyError(err);
              }
            }
            reject(err);
          });
      });
    }

    function delayMs(ms, externalSignal) {
      return new Promise(function (resolve, reject) {
        if (externalSignal && externalSignal.aborted) {
          var abortedErr = new Error("Request aborted");
          abortedErr.name = "AbortError";
          abortedErr.__isExternalAbort = true;
          abortedErr.__diagTag = "aborted";
          reject(abortedErr);
          return;
        }
        var onAbort = null;
        var tid = setTimeout(function () {
          if (externalSignal && onAbort && typeof externalSignal.removeEventListener === "function") {
            try {
              externalSignal.removeEventListener("abort", onAbort);
            } catch (_) {}
          }
          resolve();
        }, ms);
        if (externalSignal && typeof externalSignal.addEventListener === "function") {
          onAbort = function () {
            clearTimeout(tid);
            var abortedErr = new Error("Request aborted");
            abortedErr.name = "AbortError";
            abortedErr.__isExternalAbort = true;
            abortedErr.__diagTag = "aborted";
            reject(abortedErr);
          };
          externalSignal.addEventListener("abort", onAbort);
        }
      });
    }

    function fetchJsonWithRetry(url, options, config) {
      var cfg = config || {};
      var timeoutMs = typeof cfg.timeoutMs === "number" && cfg.timeoutMs > 0 ? cfg.timeoutMs : 22000;
      var retries = typeof cfg.retries === "number" && cfg.retries >= 0 ? cfg.retries : 1;
      var backoffMs = typeof cfg.backoffMs === "number" && cfg.backoffMs >= 0 ? cfg.backoffMs : 1200;
      var phase = cfg.phase || "login";
      var fetchOverride = typeof cfg.fetchImpl === "function" ? cfg.fetchImpl : null;
      var externalSignal = cfg.signal || null;
      var cacheBustRetry = cfg.cacheBustRetry !== false;
      var overallStart = Date.now();

      var reqOpts = copyOptions(options);
      if (!reqOpts.credentials) reqOpts.credentials = "same-origin";
      if (!reqOpts.cache) reqOpts.cache = "no-store";

      function attemptFetch(attemptNum) {
        var attemptUrl =
          attemptNum > 1 && cacheBustRetry ? appendRetryCacheBuster(url, Date.now()) : url;
        return fetchWithTimeout(attemptUrl, reqOpts, timeoutMs, fetchOverride, externalSignal)
          .then(function (result) {
            var res = result.res;
            var elapsedMs = Math.max(0, Date.now() - overallStart);
            return res
              .json()
              .catch(function () {
                return null;
              })
              .then(function (data) {
                var status = res ? res.status : 0;
                var ok = Boolean(res && res.ok);
                var diagTag = ok ? "" : classifyError(null, status);
                if (!ok) {
                  logLoginDiag({
                    event: "login_diag",
                    phase: phase,
                    endpoint: extractEndpointLabel(url),
                    tag: diagTag,
                    status: status,
                    elapsed_ms: elapsedMs,
                    attempt: attemptNum
                  });
                }
                return {
                  ok: ok,
                  res: res,
                  status: status,
                  data: data,
                  diagTag: diagTag,
                  elapsedMs: elapsedMs,
                  attempts: attemptNum,
                  retries: Math.max(0, attemptNum - 1),
                  aborted: false,
                  error: null
                };
              });
          })
          .catch(function (err) {
            var elapsedMs = Math.max(0, Date.now() - overallStart);
            if (err && err.__isExternalAbort) {
              return {
                ok: false,
                res: null,
                status: 0,
                data: null,
                diagTag: "aborted",
                elapsedMs: elapsedMs,
                attempts: attemptNum,
                retries: Math.max(0, attemptNum - 1),
                aborted: true,
                error: err
              };
            }
            var rawTag = classifyError(err);
            var isRetryable = rawTag === "timeout" || rawTag === "network";
            var retryCount = Math.max(0, attemptNum - 1);
            var finalTag = rawTag === "timeout" ? formatTimeoutDiagTag(url, elapsedMs, retryCount) : rawTag;

            logLoginDiag({
              event: "login_diag",
              phase: phase,
              endpoint: extractEndpointLabel(url),
              tag: finalTag,
              elapsed_ms: elapsedMs,
              attempt: attemptNum,
              retrying: Boolean(isRetryable && attemptNum <= retries)
            });

            if (isRetryable && attemptNum <= retries) {
              return delayMs(backoffMs * attemptNum, externalSignal)
                .then(function () {
                  return attemptFetch(attemptNum + 1);
                })
                .catch(function (delayErr) {
                  return {
                    ok: false,
                    res: null,
                    status: 0,
                    data: null,
                    diagTag: "aborted",
                    elapsedMs: Math.max(0, Date.now() - overallStart),
                    attempts: attemptNum,
                    retries: retryCount,
                    aborted: true,
                    error: delayErr
                  };
                });
            }

            return {
              ok: false,
              res: null,
              status: 0,
              data: null,
              diagTag: finalTag,
              elapsedMs: elapsedMs,
              attempts: attemptNum,
              retries: retryCount,
              aborted: false,
              error: err
            };
          });
      }

      return attemptFetch(1);
    }

    /* =========================================================================
       4. EARLY BOOT ERROR CAPTURE (Before window.__arcadeBooted)
       ========================================================================= */

    function recordBootError(errObj, fallbackMessage) {
      if (g.__arcadeBooted || g.__arcadeBootError) return;
      var tag = "js_error: Error";
      if (errObj && typeof errObj === "object") {
        tag = "js_error: " + sanitizeErrName(errObj);
      } else if (typeof fallbackMessage === "string" && fallbackMessage) {
        if (fallbackMessage.indexOf("SyntaxError") !== -1) tag = "js_error: SyntaxError";
        else if (fallbackMessage.indexOf("TypeError") !== -1) tag = "js_error: TypeError";
        else if (fallbackMessage.indexOf("ReferenceError") !== -1) tag = "js_error: ReferenceError";
      }
      var elapsedMs = Math.max(0, Date.now() - pageBootStartMs);
      g.__arcadeBootError = tag;
      g.__arcadeBootErrorElapsedMs = elapsedMs;
      logLoginDiag({
        event: "boot_error",
        tag: tag,
        elapsed_ms: elapsedMs,
        detail: String((errObj && errObj.message) || fallbackMessage || "").slice(0, 180)
      });
      try {
        if (typeof g.dispatchEvent === "function" && typeof g.CustomEvent === "function") {
          g.dispatchEvent(new g.CustomEvent("arcade:boot-error", { detail: { tag: tag, elapsedMs: elapsedMs } }));
        }
      } catch (_) {
        // ignore
      }
    }

    if (typeof g.addEventListener === "function" && !g.__funengBootErrorListenerInstalled) {
      g.__funengBootErrorListenerInstalled = true;
      g.addEventListener("error", function (event) {
        if (g.__arcadeBooted) return;
        var err = event && event.error ? event.error : null;
        var msg = event && event.message ? String(event.message) : "";
        if (!err && !msg) return;
        recordBootError(err, msg);
      });
      g.addEventListener("unhandledrejection", function (event) {
        if (g.__arcadeBooted) return;
        var reason = event ? event.reason : null;
        if (!reason) return;
        recordBootError(reason instanceof Error ? reason : null, String(reason));
      });
    }

    var api = {
      bootStartMs: pageBootStartMs,
      installOn: installFunEngCompat,
      randomUUID: function () {
        if (g.crypto && typeof g.crypto.randomUUID === "function") {
          try {
            return g.crypto.randomUUID();
          } catch (_) {
            // fallback below
          }
        }
        return fallbackRandomUUID();
      },
      hasOwn: function (obj, prop) {
        return Object.prototype.hasOwnProperty.call(Object(obj), prop);
      },
      clone: function (value) {
        if (typeof g.structuredClone === "function") {
          try {
            return g.structuredClone(value);
          } catch (_) {
            // fallback below
          }
        }
        return fallbackStructuredClone(value, null);
      },
      at: function (list, idx) {
        if (list === null || list === undefined) return undefined;
        var len = list.length;
        var k = Math.trunc(Number(idx)) || 0;
        if (k < 0) k += len;
        if (k < 0 || k >= len) return undefined;
        return list[k];
      },
      getAudioContextCtor: getAudioContextCtor,
      getCaches: getCaches,
      getVisualViewport: getVisualViewport,
      getNavigatorLocks: getNavigatorLocks,
      classifyError: classifyError,
      formatErrorWithDiag: formatErrorWithDiag,
      formatTimeoutDiagTag: formatTimeoutDiagTag,
      isTimeoutDiagTag: isTimeoutDiagTag,
      logLoginDiag: logLoginDiag,
      fetchWithTimeout: fetchWithTimeout,
      fetchJsonWithRetry: fetchJsonWithRetry
    };

    // Defensively unregister any stale Service Worker so /api/* is never intercepted on older iPadOS Safari
    try {
      if (
        g.navigator &&
        g.navigator.serviceWorker &&
        typeof g.navigator.serviceWorker.getRegistrations === "function" &&
        !g.__funengSwCleanupDone
      ) {
        g.__funengSwCleanupDone = true;
        g.navigator.serviceWorker
          .getRegistrations()
          .then(function (regs) {
            if (!regs || !regs.length) return;
            for (var ri = 0; ri < regs.length; ri += 1) {
              try {
                regs[ri].unregister();
              } catch (_) {}
            }
          })
          .catch(function () {});
      }
    } catch (_) {
      // ignore restricted serviceWorker access
    }

    g.FunEngCompat = api;
    return api;
  }

  installFunEngCompat(root || (typeof window !== "undefined" ? window : globalThis));
})(typeof window !== "undefined" ? window : globalThis);
