import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";
import { createApp, listen } from "../src/app.ts";

const MAIN = fileURLToPath(new URL("../src/main.ts", import.meta.url));

function start(port: string) {
  return spawnSync(process.execPath, [MAIN], {
    env: { PORT: port },
    encoding: "utf8",
    timeout: 10_000, // only so that a server that does start can't hang the suite
  });
}

describe("startup", () => {
  it("exits 1 with one line that names PORT and omits its value when PORT is bad", () => {
    const { status, stderr } = start("not-a-port");
    assert.equal(status, 1);
    assert.match(stderr, /^[^\n]*PORT[^\n]*\n$/);
    assert.ok(!stderr.includes("not-a-port"));
  });

  it("exits 1 with one line and no stack trace when the port is in use", async (t) => {
    const server = createApp();
    t.after(() => server.close());
    const { port } = await listen(server, 0);

    const { status, stderr } = start(String(port));
    assert.equal(status, 1);
    assert.match(stderr, /^[^\n]*in use[^\n]*\n$/);
  });
});
