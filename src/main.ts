import { createApp, listen, parsePort } from "./app.ts";

try {
  const port = parsePort(process.env.PORT);
  const address = await listen(createApp(), port);
  console.log(`Listening on http://${address.address}:${address.port}/`);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  console.error(`Could not start: ${reason}`);
  process.exitCode = 1;
}
