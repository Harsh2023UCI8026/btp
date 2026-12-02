const MAX_BODY_BYTES = 200_000;
const MAX_REVIEWS = 20;
const MAX_REVIEW_LENGTH = 5_000;

function sendJson(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function parseEventFrame(frame) {
  let event = "message";
  const data = [];
  for (const line of frame.split("\n")) {
    if (line.startsWith("event:")) event = line.slice(6).trim();
    if (line.startsWith("data:")) data.push(line.slice(5).trim());
  }
  return {event, data: data.join("\n")};
}

async function readGradioResult(response) {
  if (!response.ok || !response.body) {
    throw new Error(`Hugging Face result request returned HTTP ${response.status}.`);
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const {value, done} = await reader.read();
    buffer += decoder.decode(value || new Uint8Array(), {stream: !done});
    const frames = buffer.split(/\r?\n\r?\n/);
    buffer = frames.pop() || "";
    for (const frame of frames) {
      const parsed = parseEventFrame(frame);
      if (parsed.event === "error") throw new Error("The ZeroGPU Space reported an inference error.");
      if (parsed.event === "complete") {
        const data = JSON.parse(parsed.data);
        const result = Array.isArray(data) && data.length === 1 ? data[0] : data;
        if (!result || typeof result !== "object" || Array.isArray(result)) {
          throw new Error("Unexpected response from the ZeroGPU Space.");
        }
        return result;
      }
    }
    if (done) break;
  }
  if (buffer.trim()) {
    const parsed = parseEventFrame(buffer);
    if (parsed.event === "complete") {
      const data = JSON.parse(parsed.data);
      return Array.isArray(data) && data.length === 1 ? data[0] : data;
    }
  }
  throw new Error("The ZeroGPU Space ended without a completed result.");
}

async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, {detail: "Method not allowed."});
  }
  const body = req.body;
  if (Buffer.byteLength(JSON.stringify(body ?? null), "utf8") > MAX_BODY_BYTES) {
    return sendJson(res, 413, {detail: "Request body is too large."});
  }
  const reviews = body?.reviews;
  if (!Array.isArray(reviews) || reviews.length === 0) {
    return sendJson(res, 422, {detail: "reviews must be a non-empty list."});
  }
  if (reviews.length > MAX_REVIEWS) {
    return sendJson(res, 413, {detail: `Send at most ${MAX_REVIEWS} reviews per request.`});
  }
  if (reviews.some(review => typeof review !== "string" || !review.trim() || review.length > MAX_REVIEW_LENGTH)) {
    return sendJson(res, 422, {detail: "Each review must be non-empty and at most 5,000 characters."});
  }

  const token = process.env.HF_TOKEN;
  const spaceId = process.env.HF_SPACE_ID;
  if (!token || !spaceId || !spaceId.includes("/")) {
    return sendJson(res, 503, {detail: "Set HF_TOKEN and HF_SPACE_ID in Vercel project settings."});
  }

  const spaceHost = `${spaceId.replace("/", "-")}.hf.space`.toLowerCase().replaceAll("_", "-");
  const headers = {Authorization: `Bearer ${token}`, "Content-Type": "application/json"};
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 270_000);
  try {
    const submitted = await fetch(`https://${spaceHost}/gradio_api/call/analyze`, {
      method: "POST",
      headers,
      body: JSON.stringify({data: [{reviews: reviews.map(review => review.trim())}]}),
      signal: controller.signal,
    });
    if (!submitted.ok) {
      return sendJson(res, 502, {detail: `Hugging Face returned HTTP ${submitted.status}; check the Space status and quota.`});
    }
    const {event_id: eventId} = await submitted.json();
    if (!eventId) throw new Error("Hugging Face did not return a queued event ID.");

    const completed = await fetch(`https://${spaceHost}/gradio_api/call/analyze/${encodeURIComponent(eventId)}`, {
      headers: {...headers, Accept: "text/event-stream"},
      signal: controller.signal,
    });
    const result = await readGradioResult(completed);
    if (!Array.isArray(result.results) || result.results.length !== reviews.length) {
      throw new Error("The Space returned an invalid result count.");
    }
    return sendJson(res, 200, result);
  } catch (error) {
    const detail = error?.name === "AbortError"
      ? "ZeroGPU queue/inference timed out. Retry shortly or check your daily quota."
      : `ZeroGPU inference failed: ${error?.message || "unknown error"}`;
    return sendJson(res, 502, {detail});
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = handler;
