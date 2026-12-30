import assert from "node:assert/strict";
import { once } from "node:events";
import { type IncomingMessage, request } from "node:http";
import type { AddressInfo } from "node:net";
import { text } from "node:stream/consumers";
import { after, before, describe, it } from "node:test";
import { createApp, listen, parsePort } from "../src/app.ts";

describe("requests", () => {
  const server = createApp();
  let address: AddressInfo;

  before(async () => {
    address = await listen(server, 0);
  });

  after(() => {
    server.close();
  });

  // Not fetch: it would escape the path, and these tests need it sent as written.
  async function send(method: string, path: string) {
    const req = request({
      host: address.address,
      port: address.port,
      method,
      path,
    });
    req.end();
    const [res] = (await once(req, "response")) as [IncomingMessage];
    return {
      status: res.statusCode,
      headers: res.headers,
      body: await text(res),
    };
  }

  it("listens on 127.0.0.1 only", () => {
    assert.equal(address.address, "127.0.0.1");
  });

  it("answers GET / with the greeting as plain text that browsers must not sniff", async () => {
    const res = await send("GET", "/");
    assert.equal(res.status, 200);
    assert.equal(res.body, "Hello, world!\n");
    assert.equal(res.headers["content-type"], "text/plain; charset=utf-8");
    assert.equal(res.headers["x-content-type-options"], "nosniff");
  });

  it("ignores a query string and echoes none of it", async () => {
    const res = await send("GET", "/?name=<script>");
    assert.equal(res.status, 200);
    assert.equal(res.body, "Hello, world!\n");
  });

  it("answers an unknown path with 404 and does not echo the path", async () => {
    const res = await send("GET", "/nope");
    assert.equal(res.status, 404);
    assert.ok(!res.body.includes("nope"));
  });

  it("answers POST / with 405 and allows only GET", async () => {
    const res = await send("POST", "/");
    assert.equal(res.status, 405);
    assert.equal(res.headers.allow, "GET");
  });

  it("answers HEAD / with 405", async () => {
    const res = await send("HEAD", "/");
    assert.equal(res.status, 405);
  });

  it("checks the path before the method", async () => {
    const res = await send("POST", "/nope");
    assert.equal(res.status, 404);
  });
});

describe("parsePort", () => {
  it("defaults to 3000 when PORT is unset", () => {
    assert.equal(parsePort(undefined), 3000);
  });

  for (const raw of ["1", "8080", "65535"]) {
    it(`accepts ${JSON.stringify(raw)}`, () => {
      assert.equal(parsePort(raw), Number(raw));
    });
  }

  for (const raw of [
    "",
    "0",
    "65536",
    "-1",
    "3.5",
    "3e3",
    "80abc",
    "abc",
    " 80",
  ]) {
    it(`rejects ${JSON.stringify(raw)}`, () => {
      assert.throws(() => parsePort(raw), /PORT/);
    });
  }
});
