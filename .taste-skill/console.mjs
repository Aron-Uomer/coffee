/* Open a page in headless Chrome and print every console message in full. */
import { spawn } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2];
const CHROME =
  process.env.CHROME ||
  "C:/Program Files/Google/Chrome/Application/chrome.exe";

const profile = mkdtempSync(join(tmpdir(), "cdp-"));
const chrome = spawn(
  CHROME,
  [
    "--headless=new",
    "--remote-debugging-port=9333",
    `--user-data-dir=${profile}`,
    "--no-first-run",
    "--disable-gpu",
    "about:blank",
  ],
  { stdio: "ignore" },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(2500);

const list = await (await fetch("http://127.0.0.1:9333/json/list")).json();
const target = list.find((t) => t.type === "page");
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 0;
const send = (method, params = {}) => ws.send(JSON.stringify({ id: ++id, method, params }));

ws.onopen = () => {
  send("Runtime.enable");
  send("Log.enable");
  send("Page.enable");
  send("Network.enable");
  send("Page.navigate", { url });
};

ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.method === "Runtime.consoleAPICalled" && /error|warn/.test(msg.params.type)) {
    const text = msg.params.args
      .map((a) => a.value ?? a.description ?? JSON.stringify(a.preview ?? ""))
      .join("\n");
    console.log(`\n--- console.${msg.params.type} ---\n${text}`);
  }
  if (msg.method === "Network.responseReceived" && msg.params.response.status >= 400) {
    console.log(`
--- ${msg.params.response.status} ${msg.params.response.url}`);
  }
  if (msg.method === "Runtime.exceptionThrown") {
    const d = msg.params.exceptionDetails;
    console.log(`
--- exception ---
${d.exception?.description || d.text}`);
  }
  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    console.log(`\n--- log.error ---\n${msg.params.entry.text}`);
  }
};

await sleep(7000);
chrome.kill();
process.exit(0);
