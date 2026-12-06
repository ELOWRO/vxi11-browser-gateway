<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/banner-dark.png">
  <img src="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/banner-light.png" width="100%" alt="VXI-11 Browser Gateway: your network instruments, in the browser. npm install vxi11-browser-gateway">
</picture>

<p align="center">
  <a href="https://www.npmjs.com/package/vxi11-browser-gateway"><img src="https://img.shields.io/npm/v/vxi11-browser-gateway?color=005dd3&label=npm" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-005dd3" alt="MIT license"></a>
  <a href="https://vxi11.elowro.com/web/"><img src="https://img.shields.io/badge/app-Mac%20%C2%B7%20Windows%20%C2%B7%20Linux-005dd3" alt="The app: Mac, Windows, Linux"></a>
</p>

Let a web page talk to the measuring instruments on the local network: VXI-11 instruments and GPIB gateways, and raw
SCPI sockets.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/how-it-works-dark.png">
  <img src="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/how-it-works-light.png" width="100%" alt="Two browser windows on the user's computer reach the VXI-11 Browser Gateway app on 127.0.0.1, and the app reaches a multimeter, an oscilloscope and a power supply on the local network over VXI-11 and SCPI.">
</picture>

## Why

A browser cannot speak VXI-11 or open a socket. So the page calls the
[VXI-11 Browser Gateway](https://vxi11.elowro.com/web/) app on the user's computer, on `127.0.0.1`, and the app carries
each call to the instrument. The app runs on Mac, Windows and Linux.

This library is the page's side: one file of JavaScript, with no dependencies and no build step.

## The user allows each website

A website reaches nothing until the user allows it, once, in the app. The app lists the websites it allows; removing
one closes whatever it had open.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/allow-dark.png">
  <img src="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/allow-light.png" width="300" alt="The app's panel: a website asks to use the instruments, with Don't Allow and Allow, above the websites already allowed.">
</picture>

## Use

From a CDN, pinned to a version:

```js
import { VXI11BrowserGateway } from "https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/vxi11-browser-gateway.js";
```

or from npm (`npm install vxi11-browser-gateway`):

```js
import { VXI11BrowserGateway } from "vxi11-browser-gateway";
```

Then:

```js
const gateway = await VXI11BrowserGateway.connect();   // the user allows this site once, in the app
const found = await gateway.scan();                    // VXI-11 instruments and gateways on the computer's networks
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
- `gateway.scan({ progress, signal })`: looks through the networks of the user's computer for VXI-11 and resolves with
  what answers: `{ address, hostname, kind, resource, identity, instruments, thisMac }`, where `thisMac` marks the
  user's own computer. `progress` hears each state on the way; an `AbortSignal` as `signal` stops the scan.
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
| `this-mac` | a raw socket to the user's own computer is not opened |
| `not-scpi-port` | a raw socket goes only to ports 4000, 5024, 5025 and 5555 |
| `no-session` | the session is closed |
| `unsupported` | the instrument cannot do that |
| `too-many-sessions` | the site has too many sessions open |
| `no-answer` | nothing answers at the address |
| `instrument` | the instrument failed, with its message |
| `no-scan` | the scan was stopped from elsewhere |
| `stopped` | the page's own signal stopped the scan |

## Browsers

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/two-ways-dark.png">
  <img src="https://cdn.jsdelivr.net/gh/ELOWRO/vxi11-browser-gateway@1.0.2/images/two-ways-light.png" width="100%" alt="Chrome, Edge and Firefox call the app over HTTP on 127.0.0.1:48888; Safari's calls go through the Safari extension inside the app.">
</picture>

Chrome, Edge and Firefox call the app on `127.0.0.1` directly; Chrome asks the user once about the local network.
Safari blocks a secure page from calling `127.0.0.1`, so in Safari the calls go through the extension that ships
inside the Mac app, which the user turns on in Safari's settings. The library picks the way by itself.

## The app

[VXI-11 Browser Gateway](https://vxi11.elowro.com/web/) comes from the Mac App Store, the Microsoft Store and the Snap
Store. It is free on Linux, and a subscription with a free trial on Mac and Windows.

## Versions

The library's major version follows the app's API (`/v1/`). Pin a version in the URL you import from.

## License

MIT. The app itself is not open source.
