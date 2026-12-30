import { once } from "node:events";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";

const HOST = "127.0.0.1";
const DEFAULT_PORT = 3000;
const MAX_PORT = 65535;

/** Answers `GET /` with a fixed greeting. No response contains any part of the request. */
export function createApp(): Server {
  return createServer((req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("X-Content-Type-Options", "nosniff");

    const path = req.url?.split("?", 1)[0];
    if (path !== "/") {
      res.statusCode = 404;
      res.end("Not found\n");
    } else if (req.method !== "GET") {
      res.statusCode = 405;
      res.setHeader("Allow", "GET");
      res.end("Method not allowed\n");
    } else {
      res.end("Hello, world!\n");
    }
  });
}

/** Reads the value of `PORT`. The error leaves the value out, because startup logs it. */
export function parsePort(raw: string | undefined): number {
  if (raw === undefined) return DEFAULT_PORT;
  const port = Number(raw);
  if (!/^[1-9][0-9]*$/.test(raw) || port > MAX_PORT) {
    throw new RangeError(
      `PORT must be a whole number from 1 to ${MAX_PORT}, digits only`,
    );
  }
  return port;
}

/** Starts the server on loopback. Rejects if the port can't be opened. */
export async function listen(
  server: Server,
  port: number,
): Promise<AddressInfo> {
  server.listen(port, HOST);
  await once(server, "listening");
  return server.address() as AddressInfo;
}
