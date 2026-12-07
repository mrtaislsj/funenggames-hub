/* ==========================================================================
   DETECTIVE NOIR '49 — OPTIONAL MIDI BRIDGE (25% MASTER VOLUME PATTERN)
   Gracefully checks for optional .mid tracks; falls back to live Web Audio
   NoirJazzEngine when no external MIDI assets are bundled.
   ========================================================================== */

(function (global) {
  'use strict';

  const Noir49 = (global.Noir49 = global.Noir49 || {});

  Noir49.MidiBridge = {
    volume: 0.25,
    available: false,
    loadedTrack: null,

    /**
     * Optional hook: if a user drops a custom .mid track in assets/audio/,
     * attempts to fetch it without throwing errors on file:// or 404.
     */
    probeOptionalTrack: function (url) {
      if (typeof fetch !== 'function' || global.location.protocol === 'file:') {
        this.available = false;
        return Promise.resolve(false);
      }
      const self = this;
      return fetch(url, { method: 'HEAD' })
        .then(function (res) {
          self.available = res.ok;
          if (res.ok) self.loadedTrack = url;
          return res.ok;
        })
        .catch(function () {
          self.available = false;
          return false;
        });
    },

    setVolume: function (val) {
      this.volume = Math.max(0, Math.min(1, val));
    }
  };
})(window);
