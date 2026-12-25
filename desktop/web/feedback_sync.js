/**
 * Lauju Musik – Feedback-Sync (MQTT 3.1.1 über WSS, QoS 1 Retained)
 * Überträgt Rückmeldungen ("Angehört", "War super", "Verbesserungsvorschlag")
 * komplett ohne Anmeldung zwischen Android und Windows.
 */
const FEEDBACK_BROKERS = [
  "wss://broker.hivemq.com:8884/mqtt"
];
const FEEDBACK_BASE_TOPIC = "laujumusik/v1/ch_7f9a3c2e8b41/feedback";

class SimpleMqttWss {
  constructor(url) {
    this.url = url;
    this.ws = null;
    this.connected = false;
    this.msgId = 1;
    this.subs = new Map();
    this.pendingPubacks = new Map();
    this.pendingSubacks = new Map();
    this._rx = new Uint8Array(0);
    this._enc = new TextEncoder();
    this._dec = new TextDecoder();
    this._pingTimer = null;
    this._awaitingPong = false;
  }

  _nextId() {
    this.msgId = (this.msgId % 65535) + 1;
    return this.msgId;
  }

  _encodeRemLen(len) {
    const out = [];
    let x = len;
    do {
      let b = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) b |= 0x80;
      out.push(b);
    } while (x > 0);
    return out;
  }

  _buildPacket(firstByte, ...chunks) {
    let rem = 0;
    for (const c of chunks) rem += c.length;
    const lenBytes = this._encodeRemLen(rem);
    const out = new Uint8Array(1 + lenBytes.length + rem);
    out[0] = firstByte;
    for (let i = 0; i < lenBytes.length; i++) out[1 + i] = lenBytes[i];
    let off = 1 + lenBytes.length;
    for (const c of chunks) {
      out.set(c, off);
      off += c.length;
    }
    return out;
  }

  _appendRx(chunk) {
    if (!chunk || chunk.length === 0) return;
    const merged = new Uint8Array(this._rx.length + chunk.length);
    merged.set(this._rx, 0);
    merged.set(chunk, this._rx.length);
    this._rx = merged;
  }

  _matches(pattern, topic) {
    if (pattern === topic) return true;
    if (pattern.endsWith("/#")) {
      const pref = pattern.slice(0, -2);
      return topic === pref || topic.startsWith(pref + "/");
    }
    return false;
  }

  _drain(onConnack) {
    while (this._rx.length >= 2) {
      const buf = this._rx;
      const first = buf[0];
      const type = first >> 4;
      let off = 1;
      let mult = 1;
      let remLen = 0;
      let okHdr = false;
      while (off < buf.length && off <= 4) {
        const b = buf[off++];
        remLen += (b & 0x7f) * mult;
        if ((b & 0x80) === 0) {
          okHdr = true;
          break;
        }
        mult *= 128;
      }
      if (!okHdr || buf.length < off + remLen) return;
      const body = buf.subarray(off, off + remLen);
      this._rx = off + remLen < buf.length ? buf.slice(off + remLen) : new Uint8Array(0);

      if (type === 2) {
        if (onConnack) onConnack(body.length >= 2 ? body[1] : 255);
      } else if (type === 3) {
        const qos = (first >> 1) & 0x03;
        if (body.length < 2) continue;
        let p = 0;
        const tLen = (body[p] << 8) | body[p + 1];
        p += 2;
        if (p + tLen > body.length) continue;
        const topic = this._dec.decode(body.subarray(p, p + tLen));
        p += tLen;
        if (qos > 0) {
          if (p + 2 > body.length) continue;
          const pid = (body[p] << 8) | body[p + 1];
          p += 2;
          if (qos === 1 && this.ws && this.ws.readyState === WebSocket.OPEN) {
            try { this.ws.send(new Uint8Array([0x40, 0x02, (pid >> 8) & 0xff, pid & 0xff])); } catch (e) {}
          }
        }
        const payload = this._dec.decode(body.subarray(p));
        for (const [pat, cb] of this.subs.entries()) {
          if (this._matches(pat, topic)) {
            try { cb(topic, payload); } catch (e) {}
          }
        }
      } else if (type === 4 && body.length >= 2) {
        const pid = (body[0] << 8) | body[1];
        const pend = this.pendingPubacks.get(pid);
        if (pend) {
          clearTimeout(pend.timer);
          this.pendingPubacks.delete(pid);
          pend.resolve(true);
        }
      } else if (type === 9 && body.length >= 2) {
        const pid = (body[0] << 8) | body[1];
        const pend = this.pendingSubacks.get(pid);
        if (pend) {
          clearTimeout(pend.timer);
          this.pendingSubacks.delete(pid);
          pend.resolve(true);
        }
      } else if (type === 13) {
        this._awaitingPong = false;
      }
    }
  }

  connect(clientId, timeoutMs = 5500) {
    return new Promise((resolve, reject) => {
      let settled = false;
      const done = (fn, val) => { if (!settled) { settled = true; fn(val); } };
      try {
        const ws = new WebSocket(this.url, ["mqtt"]);
        ws.binaryType = "arraybuffer";
        this.ws = ws;
        const timer = setTimeout(() => {
          try { ws.close(); } catch (e) {}
          done(reject, new Error("Timeout"));
        }, timeoutMs);

        ws.onopen = () => {
          const cid = this._enc.encode(clientId);
          const vh = new Uint8Array([0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, 0x04, 0x02, 0x00, 0x3c]);
          const clen = new Uint8Array([(cid.length >> 8) & 0xff, cid.length & 0xff]);
          ws.send(this._buildPacket(0x10, vh, clen, cid));
        };
        ws.onmessage = (ev) => {
          const arr = ev.data instanceof ArrayBuffer ? new Uint8Array(ev.data) : new Uint8Array(0);
          this._appendRx(arr);
          this._drain((rc) => {
            clearTimeout(timer);
            if (rc === 0) {
              this.connected = true;
              this._startPing();
              done(resolve, true);
            } else {
              done(reject, new Error("MQTT code " + rc));
            }
          });
        };
        ws.onerror = () => {
          clearTimeout(timer);
          done(reject, new Error("WebSocket error"));
        };
        ws.onclose = () => {
          clearTimeout(timer);
          this.connected = false;
          clearInterval(this._pingTimer);
          done(reject, new Error("Closed"));
        };
      } catch (e) {
        done(reject, e);
      }
    });
  }

  _startPing() {
    clearInterval(this._pingTimer);
    this._awaitingPong = false;
    this._pingTimer = setInterval(() => {
      if (this.connected && this.ws && this.ws.readyState === WebSocket.OPEN) {
        if (this._awaitingPong) {
          try { this.ws.close(); } catch (e) {}
          return;
        }
        this._awaitingPong = true;
        try { this.ws.send(new Uint8Array([0xc0, 0x00])); } catch (e) {}
      }
    }, 22000);
  }

  subscribe(topic, cb, timeoutMs = 4000) {
    this.subs.set(topic, cb);
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("Not connected"));
    }
    const pid = this._nextId();
    const tBytes = this._enc.encode(topic);
    const pkt = this._buildPacket(
      0x82,
      new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]),
      new Uint8Array([(tBytes.length >> 8) & 0xff, tBytes.length & 0xff]),
      tBytes,
      new Uint8Array([0x01])
    );
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pendingSubacks.delete(pid);
        resolve(false);
      }, timeoutMs);
      this.pendingSubacks.set(pid, { resolve, timer });
      this.ws.send(pkt);
    });
  }

  publishRetained(topic, message, timeoutMs = 6000) {
    if (!this.connected || !this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return Promise.reject(new Error("Not connected"));
    }
    const pid = this._nextId();
    const tBytes = this._enc.encode(topic);
    const mBytes = this._enc.encode(message);
    const pkt = this._buildPacket(
      0x33, // QoS 1 + RETAIN
      new Uint8Array([(tBytes.length >> 8) & 0xff, tBytes.length & 0xff]),
      tBytes,
      new Uint8Array([(pid >> 8) & 0xff, pid & 0xff]),
      mBytes
    );
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pendingPubacks.delete(pid);
        reject(new Error("PUBACK timeout"));
      }, timeoutMs);
      this.pendingPubacks.set(pid, { resolve, reject, timer });
      this.ws.send(pkt);
    });
  }

  close() {
    clearInterval(this._pingTimer);
    if (this.ws) {
      try { this.ws.close(); } catch (e) {}
    }
    this.connected = false;
  }
}

function sanitizeFeedbackEntry(raw, fallbackSongId = "") {
  if (!raw || typeof raw !== "object") return null;
  const songId = String(raw.songId || fallbackSongId).replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 64);
  if (!songId) return null;
  const rating = (raw.rating === "super" || raw.rating === "improve") ? raw.rating : "none";
  const preferredVersion = (raw.preferredVersion === "v1" || raw.preferredVersion === "v2" || raw.preferredVersion === "both")
    ? raw.preferredVersion
    : "";
  const listened = Boolean(raw.listened || rating !== "none" || preferredVersion);
  const comment = String(raw.comment || "").trim().slice(0, 600);
  const updatedAt = Number(raw.updatedAt) || Date.now();
  return { songId, listened, rating, preferredVersion, comment, updatedAt };
}

async function publishSongFeedback(entry, brokerUrl = FEEDBACK_BROKERS[0]) {
  const clean = sanitizeFeedbackEntry(entry);
  if (!clean) throw new Error("Ungültiges Feedback");
  const client = new SimpleMqttWss(brokerUrl);
  try {
    await client.connect("lm_pub_" + Math.random().toString(36).slice(2, 8), 5500);
    await client.publishRetained(`${FEEDBACK_BASE_TOPIC}/${clean.songId}`, JSON.stringify(clean), 6000);
    return clean;
  } finally {
    setTimeout(() => client.close(), 200);
  }
}

async function pullAllFeedback(brokerUrl = FEEDBACK_BROKERS[0]) {
  const client = new SimpleMqttWss(brokerUrl);
  const map = {};
  let lastMsg = Date.now();
  try {
    await client.connect("lm_sub_" + Math.random().toString(36).slice(2, 8), 5500);
    await client.subscribe(`${FEEDBACK_BASE_TOPIC}/#`, (topic, payload) => {
      try {
        const songId = topic.slice(FEEDBACK_BASE_TOPIC.length + 1);
        if (!payload) return;
        const clean = sanitizeFeedbackEntry(JSON.parse(payload), songId);
        if (clean) {
          const prev = map[clean.songId];
          if (!prev || clean.updatedAt >= prev.updatedAt) {
            map[clean.songId] = clean;
          }
          lastMsg = Date.now();
        }
      } catch (e) {}
    }, 4000);

    const start = Date.now();
    await new Promise((resolve) => {
      const check = () => {
        const elapsed = Date.now() - start;
        const idle = Date.now() - lastMsg;
        if ((elapsed >= 600 && idle >= 350) || elapsed >= 2200) resolve();
        else setTimeout(check, 120);
      };
      setTimeout(check, 220);
    });
    return map;
  } finally {
    client.close();
  }
}

function startLiveFeedbackListener(onUpdate, brokerUrl = FEEDBACK_BROKERS[0]) {
  let stopped = false;
  let client = null;
  let retryTimer = null;

  const connectLoop = async () => {
    if (stopped) return;
    client = new SimpleMqttWss(brokerUrl);
    try {
      await client.connect("lm_live_" + Math.random().toString(36).slice(2, 8), 5500);
      await client.subscribe(`${FEEDBACK_BASE_TOPIC}/#`, (topic, payload) => {
        try {
          const songId = topic.slice(FEEDBACK_BASE_TOPIC.length + 1);
          if (!payload) return;
          const clean = sanitizeFeedbackEntry(JSON.parse(payload), songId);
          if (clean && typeof onUpdate === "function") onUpdate(clean);
        } catch (e) {}
      }, 4000);
      if (client.ws) {
        const origClose = client.ws.onclose;
        client.ws.onclose = () => {
          if (origClose) origClose();
          if (!stopped) {
            clearTimeout(retryTimer);
            retryTimer = setTimeout(connectLoop, 4000);
          }
        };
      }
    } catch (e) {
      if (!stopped) {
        clearTimeout(retryTimer);
        retryTimer = setTimeout(connectLoop, 5000);
      }
    }
  };

  connectLoop();
  return () => {
    stopped = true;
    clearTimeout(retryTimer);
    if (client) client.close();
  };
}

if (typeof window !== "undefined") {
  window.LaujuFeedbackSync = {
    FEEDBACK_BROKERS,
    FEEDBACK_BASE_TOPIC,
    sanitizeFeedbackEntry,
    publishSongFeedback,
    pullAllFeedback,
    startLiveFeedbackListener
  };
}
if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    FEEDBACK_BROKERS,
    FEEDBACK_BASE_TOPIC,
    SimpleMqttWss,
    sanitizeFeedbackEntry,
    publishSongFeedback,
    pullAllFeedback,
    startLiveFeedbackListener
  };
}
