// Minimal stand-in for api.sarvam.ai used by Playwright tests. Tests push transcripts with POST /__queue.
import { createServer } from "node:http";

const PORT = Number(process.env.FAKE_SARVAM_PORT ?? 4010);
let transcripts = [];

const json = (res, status, body) => {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
};

const readBody = (req) =>
  new Promise((resolve) => {
    const chunks = [];
    req.on("data", (c) => chunks.push(c));
    req.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
  });

createServer(async (req, res) => {
  const body = await readBody(req);
  if (req.url === "/__queue") {
    transcripts = JSON.parse(body).transcripts ?? [];
    return json(res, 200, { queued: transcripts.length });
  }
  if (req.url === "/speech-to-text") {
    return json(res, 200, { request_id: "fake", transcript: transcripts.shift() ?? "", language_code: "en-IN" });
  }
  if (req.url === "/text-to-speech") {
    return json(res, 200, { request_id: "fake", audios: ["SUQz"] });
  }
  if (req.url === "/v2/chat/completions") {
    const wantsJson = JSON.parse(body || "{}").response_format;
    const content = wantsJson ? '{"intent":null}' : "Say it from your throat, k k!";
    return json(res, 200, { choices: [{ index: 0, message: { role: "assistant", content }, finish_reason: "stop" }] });
  }
  json(res, 404, { error: "unknown fake route" });
}).listen(PORT, "127.0.0.1");
