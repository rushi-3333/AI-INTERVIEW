import { getActiveProvider } from "./_lib/llm.js";

export default function handler(req, res) {
  if (req.method !== "GET") return res.status(405).end();
  const provider = getActiveProvider();
  const configured = provider === "gemini" ? Boolean(process.env.GEMINI_API_KEY) : !process.env.VERCEL;
  res.setHeader("Cache-Control", "no-store");
  return res.status(configured ? 200 : 503).json({ provider, configured });
}
