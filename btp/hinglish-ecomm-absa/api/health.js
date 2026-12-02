function handler(_req, res) {
  const configured = Boolean(process.env.HF_TOKEN && process.env.HF_SPACE_ID);
  res.status(configured ? 200 : 503).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify({
    ready: configured,
    backend: "Hugging Face ZeroGPU via Gradio API",
    detail: configured ? null : "Set HF_TOKEN and HF_SPACE_ID in Vercel.",
  }));
}

module.exports = handler;
