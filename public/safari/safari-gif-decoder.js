// Pure-JS GIF89a frame decoder (zero Three.js / DOM dependencies so Node/Vitest can verify it).
// Produces composited RGBA frames with exact 1-bit transparency, avoiding Chromium/macOS
// WebCodecs ImageDecoder/VideoFrame GPU alpha-loss bugs (opaque black sprite bounding box)
// and enabling native 3D animated GIF playback on Safari / iPadOS.
// Strictly ZERO emojis and ZERO SVG.

/**
 * @param {Uint8Array} bytes
 * @returns {{ width: number, height: number, frames: Array<{ rgba: Uint8ClampedArray, width: number, height: number, durationMs: number }> } | null}
 */
export function decodeGifBytes(bytes) {
  if (!bytes || bytes.length < 14) return null;
  // Header: "GIF87a" or "GIF89a"
  if (bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x38) {
    return null;
  }

  const lsWidth = bytes[6] | (bytes[7] << 8);
  const lsHeight = bytes[8] | (bytes[9] << 8);
  if (lsWidth <= 0 || lsHeight <= 0 || lsWidth > 1024 || lsHeight > 1024) return null;

  const lsPacked = bytes[10];
  let pos = 13;
  let gct = null;
  if (lsPacked & 0x80) {
    const gctSize = 1 << ((lsPacked & 0x07) + 1);
    const gctBytes = gctSize * 3;
    if (pos + gctBytes > bytes.length) return null;
    gct = bytes.subarray(pos, pos + gctBytes);
    pos += gctBytes;
  }

  const composite = new Uint8ClampedArray(lsWidth * lsHeight * 4);
  const frames = [];
  const MAX_FRAMES = 120;

  let disposal = 0;
  let hasTrans = false;
  let transIndex = 0;
  let delayMs = 80;

  const prefix = new Int16Array(4096);
  const suffix = new Uint8Array(4096);
  const stack = new Uint8Array(4096);

  function decodeLzw(minCodeSize, compressed, pixelCount) {
    const out = new Uint8Array(pixelCount);
    if (minCodeSize < 2 || minCodeSize > 11) return out;
    const clearCode = 1 << minCodeSize;
    const eoiCode = clearCode + 1;
    let codeSize = minCodeSize + 1;
    let codeMask = (1 << codeSize) - 1;
    let nextCode = eoiCode + 1;
    let prevCode = -1;
    let firstChar = 0;

    for (let i = 0; i < clearCode; i += 1) {
      prefix[i] = -1;
      suffix[i] = i;
    }

    let bitBuf = 0;
    let bitCount = 0;
    let bytePos = 0;
    let outPos = 0;

    while (outPos < pixelCount) {
      while (bitCount < codeSize) {
        if (bytePos >= compressed.length) return out;
        bitBuf = (bitBuf | (compressed[bytePos++] << bitCount)) >>> 0;
        bitCount += 8;
      }
      const code = bitBuf & codeMask;
      bitBuf >>>= codeSize;
      bitCount -= codeSize;

      if (code === clearCode) {
        codeSize = minCodeSize + 1;
        codeMask = (1 << codeSize) - 1;
        nextCode = eoiCode + 1;
        prevCode = -1;
        continue;
      }
      if (code === eoiCode) break;

      if (prevCode === -1) {
        if (code < clearCode) {
          out[outPos++] = suffix[code];
          prevCode = code;
          firstChar = code;
        }
        continue;
      }

      let cur = code;
      let stackTop = 0;
      if (cur >= nextCode) {
        if (cur > nextCode) break;
        stack[stackTop++] = firstChar;
        cur = prevCode;
      }
      while (cur >= clearCode && stackTop < 4096) {
        stack[stackTop++] = suffix[cur];
        cur = prefix[cur];
        if (cur < 0) break;
      }
      if (cur < 0 || cur >= clearCode) break;
      firstChar = suffix[cur];
      stack[stackTop++] = firstChar;

      while (stackTop > 0 && outPos < pixelCount) {
        out[outPos++] = stack[--stackTop];
      }

      if (nextCode < 4096) {
        prefix[nextCode] = prevCode;
        suffix[nextCode] = firstChar;
        nextCode += 1;
        if (nextCode === (1 << codeSize) && codeSize < 12) {
          codeSize += 1;
          codeMask = (1 << codeSize) - 1;
        }
      }
      prevCode = code;
    }
    return out;
  }

  while (pos < bytes.length && frames.length < MAX_FRAMES) {
    const blockId = bytes[pos++];
    if (blockId === 0x3b) break;

    if (blockId === 0x21) {
      if (pos >= bytes.length) break;
      const label = bytes[pos++];
      if (label === 0xf9) {
        const blockSize = bytes[pos++];
        if (blockSize >= 4 && pos + blockSize <= bytes.length) {
          const packed = bytes[pos];
          disposal = (packed >> 2) & 0x07;
          hasTrans = (packed & 0x01) !== 0;
          const delayCs = bytes[pos + 1] | (bytes[pos + 2] << 8);
          delayMs = delayCs > 0 ? Math.max(30, delayCs * 10) : 80;
          transIndex = bytes[pos + 3];
        }
        pos += blockSize;
      }
      while (pos < bytes.length) {
        const sub = bytes[pos++];
        if (sub === 0) break;
        pos += sub;
      }
      continue;
    }

    if (blockId === 0x2c) {
      if (pos + 9 > bytes.length) break;
      const left = bytes[pos] | (bytes[pos + 1] << 8);
      const top = bytes[pos + 2] | (bytes[pos + 3] << 8);
      const w = bytes[pos + 4] | (bytes[pos + 5] << 8);
      const h = bytes[pos + 6] | (bytes[pos + 7] << 8);
      const imgPacked = bytes[pos + 8];
      pos += 9;

      let ct = gct;
      if (imgPacked & 0x80) {
        const lctSize = 1 << ((imgPacked & 0x07) + 1);
        const lctBytes = lctSize * 3;
        if (pos + lctBytes > bytes.length) break;
        ct = bytes.subarray(pos, pos + lctBytes);
        pos += lctBytes;
      }

      if (pos >= bytes.length) break;
      const minCodeSize = bytes[pos++];
      const subChunks = [];
      let totalLen = 0;
      while (pos < bytes.length) {
        const subLen = bytes[pos++];
        if (subLen === 0) break;
        const end = Math.min(bytes.length, pos + subLen);
        subChunks.push(bytes.subarray(pos, end));
        totalLen += end - pos;
        pos = end;
      }

      if (ct && w > 0 && h > 0 && totalLen > 0) {
        const compressed = new Uint8Array(totalLen);
        let cOff = 0;
        for (const chunk of subChunks) {
          compressed.set(chunk, cOff);
          cOff += chunk.length;
        }

        const prevSnapshot = disposal === 3 ? new Uint8ClampedArray(composite) : null;
        const pixels = decodeLzw(minCodeSize, compressed, w * h);
        const interlaced = (imgPacked & 0x40) !== 0;
        const ctMax = Math.floor(ct.length / 3);

        const paintRow = (srcRow, dstRow) => {
          const gy = top + dstRow;
          if (gy < 0 || gy >= lsHeight) return;
          const srcBase = srcRow * w;
          const dstBase = gy * lsWidth;
          for (let x = 0; x < w; x += 1) {
            const gx = left + x;
            if (gx < 0 || gx >= lsWidth) continue;
            const idx = pixels[srcBase + x];
            if (hasTrans && idx === transIndex) continue;
            if (idx >= ctMax) continue;
            const p = (dstBase + gx) * 4;
            const c = idx * 3;
            composite[p] = ct[c];
            composite[p + 1] = ct[c + 1];
            composite[p + 2] = ct[c + 2];
            composite[p + 3] = 255;
          }
        };

        if (interlaced) {
          const starts = [0, 4, 2, 1];
          const steps = [8, 8, 4, 2];
          let srcRow = 0;
          for (let pass = 0; pass < 4; pass += 1) {
            for (let y = starts[pass]; y < h && srcRow < h; y += steps[pass]) {
              paintRow(srcRow++, y);
            }
          }
        } else {
          for (let y = 0; y < h; y += 1) {
            paintRow(y, y);
          }
        }

        frames.push({
          rgba: new Uint8ClampedArray(composite),
          width: lsWidth,
          height: lsHeight,
          durationMs: delayMs
        });

        if (disposal === 2) {
          for (let y = 0; y < h; y += 1) {
            const gy = top + y;
            if (gy < 0 || gy >= lsHeight) continue;
            const rowStart = gy * lsWidth;
            for (let x = 0; x < w; x += 1) {
              const gx = left + x;
              if (gx < 0 || gx >= lsWidth) continue;
              const p = (rowStart + gx) * 4;
              composite[p] = 0;
              composite[p + 1] = 0;
              composite[p + 2] = 0;
              composite[p + 3] = 0;
            }
          }
        } else if (disposal === 3 && prevSnapshot) {
          composite.set(prevSnapshot);
        }
      }

      disposal = 0;
      hasTrans = false;
      transIndex = 0;
      delayMs = 80;
      continue;
    }

    break;
  }

  return frames.length > 0 ? { width: lsWidth, height: lsHeight, frames } : null;
}
