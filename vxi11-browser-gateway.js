// VXI-11 Browser Gateway, https://github.com/ELOWRO/vxi11-browser-gateway
// Copyright (c) 2026 ELOWRO. MIT License.
//
// VXI-11 Browser Gateway for a web page: the instruments the user lets this site reach, through the VXI-11 Browser Gateway app
// on their Mac. Chrome, Edge and Firefox call the app directly (Chrome asks the user once about the local network);
// Safari goes through the app's Safari extension.
//
//   import { VXI11BrowserGateway } from "./vxi11-browser-gateway.js";
//   const gateway = await VXI11BrowserGateway.connect();          // the user allows this site once, in the app
//   const dmm = await gateway.open("TCPIP0::192.168.1.20::inst0::INSTR");
//   console.log(await dmm.query("*IDN?"));
//   await dmm.close();
//   const found = await gateway.scan();                           // VXI-11 instruments and gateways on the Mac's networks
//
// Every failure is a VXI11BrowserGatewayError with a `code`: "unreachable" (the app is not running, or in Safari the extension
// is off or lost touch with the app), "starting" (the app has just opened and is still asking the App Store about its
// subscription: try again in a moment), "no-subscription" (the subscription, its free trial included, is not active:
// the user subscribes in the app), "not-allowed", "busy" (too many sites wait for the user's answer), "bad-address",
// "this-mac" (a raw socket to the Mac itself is not opened), "not-scpi-port" (a raw socket goes only to ports 4000,
// 5024, 5025 and 5555), "no-session", "unsupported", "too-many-sessions", "no-answer" (nothing answers at the
// address), "instrument" (with the instrument's message), "no-scan" (the scan was stopped from elsewhere), "stopped"
// (by this page's own signal).

let lastID = 0;
// How often a running scan is asked how far it is.
const scanPollMilliseconds = 250;

export class VXI11BrowserGatewayError extends Error {
  constructor(code, message, status) {
    super(message ?? code);
    this.code = code;
    this.status = status;
  }
}

function throughExtension(method, path, body) {
  return new Promise((resolve) => {
    const id = ++lastID;
    function listen(event) {
      if (event.source !== window || event.data?.vxi11BrowserGateway !== "reply" || event.data.id !== id) return;
      window.removeEventListener("message", listen);
      resolve(event.data);
    }
    window.addEventListener("message", listen);
    window.postMessage({ vxi11BrowserGateway: "request", id, method, path, body }, window.location.origin);
  });
}

async function direct(method, path, body) {
  try {
    const response = await fetch(`http://127.0.0.1:${VXI11BrowserGateway.port}${path}`, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: response.status, body: await response.json().catch(() => ({})) };
  } catch {
    return { status: 0, body: { error: "unreachable" } };
  }
}

async function call(method, path, body) {
  const viaExtension = document.documentElement.dataset.vxi11BrowserGateway === "extension";
  const reply = await (viaExtension ? throughExtension : direct)(method, path, body);
  if (reply.status >= 200 && reply.status < 300) return reply.body;
  // Three ways the extension says it could not reach the app: nothing answers, the extension itself failed, or the
  // app did not take it for its extension.
  const lost = ["app-not-running", "extension", "no-site"].includes(reply.body?.error);
  const code = lost ? "unreachable" : reply.body?.error ?? "failed";
  throw new VXI11BrowserGatewayError(code, reply.body?.message, reply.status);
}

class Instrument {
  constructor(session) {
    this.session = session;
  }

  path(action) {
    return `/v1/sessions/${encodeURIComponent(this.session)}${action ? "/" + action : ""}`;
  }

  async write(data) { await call("POST", this.path("write"), { data }); }
  async read() { return (await call("POST", this.path("read"))).data; }
  async query(data) { return (await call("POST", this.path("query"), { data })).data; }
  async clear() { await call("POST", this.path("clear")); }
  async statusByte() { return (await call("GET", this.path("status-byte"))).statusByte; }
  async close() { await call("DELETE", this.path("")); }
}

export const VXI11BrowserGateway = {
  /// The app's port on this Mac. Set it when the user changed the port in the app's settings; Safari's extension
  /// learns it from the app by itself.
  port: 48888,

  /// Whether the app answers, its version, whether this site is allowed and whether the app's subscription is active
  /// (`subscribed`); never asks the user.
  status() {
    return call("GET", "/v1/status");
  },

  /// Asks the user once, in the app, and resolves when they answer.
  async connect() {
    const { allowed } = await call("POST", "/v1/access");
    if (!allowed) throw new VXI11BrowserGatewayError("not-allowed", "The user did not allow this site.", 403);
    return {
      async open(address) {
        const { session } = await call("POST", "/v1/sessions", { address });
        return new Instrument(session);
      },

      /// Looks through this Mac's networks for VXI-11 and resolves with what answers, by address:
      ///   { address, hostname, kind: "instrument" | "gateway", resource, identity, instruments, thisMac }
      /// `resource` is the VISA name to `open`; `identity` is the answer to *IDN? as { manufacturer, model, serial,
      /// firmware }, missing when there was none; a gateway's `instruments` are those on its GPIB bus, each
      /// { gpibAddress, resource, identity }.
      /// `progress` hears every state on the way: { networks, scanned, total, devices, done }. An AbortSignal as
      /// `signal` stops the scan. A second scan started by the same site while one runs joins it.
      async scan({ progress, signal } = {}) {
        let state = await call("POST", "/v1/scan");
        for (;;) {
          progress?.(state);
          if (state.done) return state.devices;
          await new Promise((resolve) => setTimeout(resolve, scanPollMilliseconds));
          if (signal?.aborted) {
            // Stopped for the page whether or not the app could still be told.
            await call("DELETE", "/v1/scan").catch(() => {});
            throw new VXI11BrowserGatewayError("stopped", "The scan was stopped.");
          }
          state = await call("GET", "/v1/scan");
        }
      },
    };
  },
};
