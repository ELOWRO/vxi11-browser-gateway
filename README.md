# vxi11-browser-gateway

Let a web page talk to measuring instruments on the local network: VXI-11 instruments and GPIB gateways, and raw
SCPI sockets. A browser cannot speak VXI-11 or open a socket, so the page calls the
[VXI-11 Browser Gateway](https://vxi11.elowro.com) app on the user's Mac, which carries each call to the instrument.
The user allows each website once, in the app.

This library is the page's side. It needs the app, from the Mac App Store, running on the same Mac.

## Use

From a CDN, pinned to a version:

```js
import { VXI11BrowserGateway } from "https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.0/vxi11-browser-gateway.js";
```

or from npm (`npm install vxi11-browser-gateway`):

```js
import { VXI11BrowserGateway } from "vxi11-browser-gateway";
```

Then:

```js
const gateway = await VXI11BrowserGateway.connect();   // the user allows this site once, in the app
const found = await gateway.scan();                    // VXI-11 instruments and gateways on the Mac's networks
const dmm = await gateway.open(found[0].resource);     // or any VISA name: TCPIP0::192.168.1.20::inst0::INSTR
console.log(await dmm.query("*IDN?"));
await dmm.close();
```

`examples/demo.html` asks for an instrument and sends it a command.

## API

- `VXI11BrowserGateway.status()`: whether the app answers, its version, whether this site is allowed and whether the
  app's subscription is active. Never asks the user.
- `VXI11BrowserGateway.connect()`: asks the user once, in the app; resolves with a gateway when they allow the site.
- `gateway.open(address)`: a session to a VISA address, `TCPIP[n]::host[::device]::INSTR` for VXI-11 or
  `TCPIP[n]::host::port::SOCKET` for a raw SCPI socket. Returns an instrument with `write(data)`, `read()`,
  `query(data)`, `clear()`, `statusByte()` and `close()`.
- `gateway.scan({ progress, signal })`: looks through the Mac's networks for VXI-11 and resolves with what answers:
  `{ address, hostname, kind, resource, identity, instruments, thisMac }`. `progress` hears each state on the way;
  an `AbortSignal` as `signal` stops the scan.
- `VXI11BrowserGateway.port`: the app's port, 48888. Set it when the user changed it in the app.

## Errors

Every failure is a `VXI11BrowserGatewayError` with a `code`:

| Code | Meaning |
|---|---|
| `unreachable` | the app is not running, or in Safari its extension is off |
| `starting` | the app has just opened; try again in a moment |
| `no-subscription` | the app's subscription, its free trial included, is not active |
| `not-allowed` | the user did not allow this site |
| `busy` | too many sites are waiting for the user's answer |
| `bad-address` | the address is not one the app understands |
| `this-mac` | a raw socket to the Mac itself is not opened |
| `not-scpi-port` | a raw socket goes only to ports 4000, 5024, 5025 and 5555 |
| `no-session` | the session is closed |
| `unsupported` | the instrument cannot do that |
| `too-many-sessions` | the site has too many sessions open |
| `no-answer` | nothing answers at the address |
| `instrument` | the instrument failed, with its message |
| `no-scan` | the scan was stopped from elsewhere |
| `stopped` | the page's own signal stopped the scan |

## Browsers

Chrome, Edge and Firefox call the app on `127.0.0.1` directly; Chrome asks the user once about the local network.
Safari blocks a secure page from calling `127.0.0.1`, so in Safari the calls go through the extension that ships
inside the app, which the user turns on in Safari's settings. The library picks the way by itself.

## Versions

The library's major version follows the app's API (`/v1/`). Pin a version in the URL you import from.

## License

MIT. The app itself is not open source.
