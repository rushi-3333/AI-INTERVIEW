import { generateText } from "./_lib/llm.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method Not Allowed" });
  }

  try {
    const { prompt } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    if (prompt.length > 60000) {
      return res.status(413).json({ error: "Shorten the input to 60,000 characters." });
    }
    const text = await generateText(prompt);

    return res.status(200).json({ text });
  } catch (error) {
    // Provider messages may contain request details. Only expose the status class.
    const limited = error?.status === 429;
    if (limited) res.setHeader("Retry-After", "60");
    return res.status(limited ? 429 : 503).json({
      error: limited
        ? "Gemini usage limit reached. Wait at least a minute before retrying."
        : "Gemini is unavailable. Please try again shortly.",
    });
  }
}
