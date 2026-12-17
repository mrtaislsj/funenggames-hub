import { env, exports } from "cloudflare:workers";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ensureHubTables } from "../lib/db.js";
import { decodeGifBytes } from "../public/safari/safari-gif-decoder.js";

const ORIGIN = "https://funenggames-hub.example.workers.dev";

async function loginAs(loginId, password) {
  const res = await exports.default.fetch(
    new Request(`${ORIGIN}/api/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: ORIGIN },
      body: JSON.stringify({ loginId, password })
    })
  );
  expect(res.status).toBe(200);
  return res.headers.get("Set-Cookie").split(";")[0];
}

async function post(path, cookie, body) {
  return exports.default.fetch(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Cookie: cookie, Origin: ORIGIN },
      body: JSON.stringify(body)
    })
  );
}

// Build a minimal valid 2x2 2-frame GIF89a with transparent index 0 and disposal=2 on frame 0
function makeTwoFrameTransparentGif() {
  // GCT (4 colors): 0=(0,0,0 transparent), 1=(255,0,128), 2=(0,255,64), 3=(255,255,255)
  // LZW minCodeSize=2 => clear=4, eoi=5.
  // Frame 0 pixels [0, 1, 1, 0]: codes 4, 0, 1, 1, 0, 5 (3-bit LSB packed):
  //   4(100), 0(000), 1(001) -> bits: 100 | 000<<3 | 001<<6 = 0b001000100 = 0x44 (byte0=0x44, rem 1 bit=0)
  //   Actually pack explicitly via bit helper below.
  function packLzw2(indices) {
    // Emit clear(4), each raw index (with clear every symbol to keep 3-bit width simple), eoi(5)
    const codes = [4];
    for (const idx of indices) {
      codes.push(idx, 4);
    }
    codes.push(5);
    const out = [];
    let buf = 0;
    let bits = 0;
    for (const c of codes) {
      buf |= c << bits;
      bits += 3;
      while (bits >= 8) {
        out.push(buf & 0xff);
        buf >>= 8;
        bits -= 8;
      }
    }
    if (bits > 0) out.push(buf & 0xff);
    return out;
  }

  const f0 = packLzw2([0, 1, 1, 0]);
  const f1 = packLzw2([2, 0, 0, 0]);
  return new Uint8Array([
    // Header "GIF89a"
    0x47, 0x49, 0x46, 0x38, 0x39, 0x61,
    // Logical screen 2x2, GCT flag=1, size=4 (packed=0x81), bg=0, aspect=0
    0x02, 0x00, 0x02, 0x00, 0x81, 0x00, 0x00,
    // GCT (4 * 3 bytes)
    0x00, 0x00, 0x00,
    0xff, 0x00, 0x80,
    0x00, 0xff, 0x40,
    0xff, 0xff, 0xff,
    // Frame 0 GCE: disposal=2 (0x08) | transparent=1 (0x01) => 0x09, delay=10 (100ms), transIdx=0
    0x21, 0xf9, 0x04, 0x09, 0x0a, 0x00, 0x00, 0x00,
    // Frame 0 Image Descriptor (0,0 2x2)
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x02, 0x00, 0x02, 0x00, 0x00,
    0x02, f0.length, ...f0, 0x00,
    // Frame 1 GCE: disposal=1 (0x04) | transparent=1 (0x01) => 0x05, delay=8 (80ms), transIdx=0
    0x21, 0xf9, 0x04, 0x05, 0x08, 0x00, 0x00, 0x00,
    // Frame 1 Image Descriptor (0,0 2x2)
    0x2c, 0x00, 0x00, 0x00, 0x00, 0x02, 0x00, 0x02, 0x00, 0x00,
    0x02, f1.length, ...f1, 0x00,
    // Trailer
    0x3b
  ]);
}

describe("Standalone /safari page routing, access controls, and GIF89a transparency decoder", () => {
  beforeAll(async () => {
    await env.DB.prepare(
      `CREATE TABLE IF NOT EXISTS users (
        login_id TEXT PRIMARY KEY,
        password TEXT NOT NULL,
        display_name TEXT NOT NULL,
        full_name TEXT NOT NULL,
        class TEXT NOT NULL,
        class_number INTEGER NOT NULL,
        role TEXT NOT NULL,
        points INTEGER NOT NULL DEFAULT 0
      )`
    ).run();
    await ensureHubTables(env.DB);
  });

  beforeEach(async () => {
    await ensureHubTables(env.DB);
    await env.DB.batch([
      env.DB.prepare("DELETE FROM game_settings"),
      env.DB.prepare("DELETE FROM login_attempts"),
      env.DB.prepare("DELETE FROM users")
    ]);
    await env.DB.prepare(
      `INSERT INTO users (login_id, password, display_name, full_name, class, class_number, role, points)
       VALUES
         ('slsj23002', '20160512', 'Alice', 'Alice Chan', '4A', 2, 'student', 160),
         ('teacher1', 'teacherpw', 'Mr Tai', 'Mr Tai', 'staff', 0, 'admin', 500)`
    ).run();
  });

  it("decodes GIF89a frames preserving exact 1-bit transparency (alpha=0) and disposal=2 clearing", () => {
    const parsed = decodeGifBytes(makeTwoFrameTransparentGif());
    expect(parsed).not.toBeNull();
    expect(parsed.width).toBe(2);
    expect(parsed.height).toBe(2);
    expect(parsed.frames).toHaveLength(2);

    // Frame 0: [trans, pink, pink, trans]
    const f0 = parsed.frames[0];
    expect(f0.durationMs).toBe(100);
    expect(Array.from(f0.rgba.slice(0, 4))).toEqual([0, 0, 0, 0]);
    expect(Array.from(f0.rgba.slice(4, 8))).toEqual([255, 0, 128, 255]);
    expect(Array.from(f0.rgba.slice(8, 12))).toEqual([255, 0, 128, 255]);
    expect(Array.from(f0.rgba.slice(12, 16))).toEqual([0, 0, 0, 0]);

    // Frame 1 (after Frame 0 disposal=2 cleared pink pixels to transparent): [green, trans, trans, trans]
    const f1 = parsed.frames[1];
    expect(f1.durationMs).toBe(80);
    expect(Array.from(f1.rgba.slice(0, 4))).toEqual([0, 255, 64, 255]);
    expect(Array.from(f1.rgba.slice(4, 8))).toEqual([0, 0, 0, 0]);
    expect(Array.from(f1.rgba.slice(8, 12))).toEqual([0, 0, 0, 0]);
    expect(Array.from(f1.rgba.slice(12, 16))).toEqual([0, 0, 0, 0]);
  });

  it("redirects unauthenticated page requests for /safari, /safari/, and /safari.html to /", async () => {
    for (const path of ["/safari", "/safari/", "/safari.html"]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, {
          headers: { Accept: "text/html" },
          redirect: "manual"
        })
      );
      expect(res.status).toBe(302);
      const loc = res.headers.get("Location") || "";
      expect(loc).toContain(`${ORIGIN}/`);
      expect(loc).toContain(`next=${encodeURIComponent(path)}`);
    }
  });

  it("enforces teacher feature:safari lock on /safari for students and serves standalone HTML cleanly when unlocked", async () => {
    const alice = await loginAs("slsj23002", "20160512");
    const admin = await loginAs("teacher1", "teacherpw");

    await post("/api/admin/class-lock", admin, { className: "4A", targetKey: "feature:safari", locked: true });
    const lockedRes = await exports.default.fetch(
      new Request(`${ORIGIN}/safari`, {
        headers: { Accept: "text/html", Cookie: alice },
        redirect: "manual"
      })
    );
    expect(lockedRes.status).toBe(302);
    expect(lockedRes.headers.get("Location")).toContain("locked=safari");

    // Admin still accesses /safari even when 4A is locked
    const adminRes = await exports.default.fetch(
      new Request(`${ORIGIN}/safari`, {
        headers: { Accept: "text/html", Cookie: admin },
        redirect: "manual"
      })
    );
    expect(adminRes.status).toBe(200);

    await post("/api/admin/class-lock", admin, { className: "4A", targetKey: "feature:safari", locked: false });

    const emojiRe = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u;
    for (const path of ["/safari", "/safari/", "/safari.html"]) {
      const res = await exports.default.fetch(
        new Request(`${ORIGIN}${path}`, {
          headers: { Accept: "text/html", Cookie: alice },
          redirect: "manual"
        })
      );
      expect(res.status).toBe(200);
      expect(res.headers.get("Cache-Control")).toContain("no-store");
      const html = await res.text();
      expect(html).toContain('id="safariRoot"');
      expect(html).toContain('id="safariBackHubBtn"');
      expect(html).toContain("/live/live-watchdog.js");
      expect(html).not.toContain("funeng-hub-bar");
      expect(html.toLowerCase()).not.toContain("<svg");
      expect(emojiRe.test(html)).toBe(false);
    }

    for (const asset of ["/safari/safari-page.js", "/safari/safari-gif-decoder.js", "/safari/safari-gif-billboard.js", "/safari/safari-3d-battle.js", "/safari/safari.css"]) {
      const res = await exports.default.fetch(new Request(`${ORIGIN}${asset}`, { headers: { Cookie: alice } }));
      expect(res.status).toBe(200);
      const txt = await res.text();
      expect(txt.toLowerCase()).not.toContain("<svg");
      expect(emojiRe.test(txt)).toBe(false);
    }
  });
});
