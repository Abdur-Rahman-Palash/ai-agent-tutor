import { NextResponse } from "next/server";
import OpenAI from "openai";
import dotenv from "dotenv";

export const runtime = 'nodejs';

dotenv.config({ path: ".env.local" }); // ensure .env.local is loaded

// OpenAI client is kept here as a comment for reference (previous implementation used OpenAI).
// Initialize lazily only if OPENAI_API_KEY is present to avoid failing at module load time.
let openaiClient: any = null;
if (process.env.OPENAI_API_KEY) {
  openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
} else {
  // OPENAI_API_KEY not set — OpenAI client will not be initialized (Hugging Face is primary)
  console.warn('OPENAI_API_KEY not set; OpenAI client not initialized');
} // Note: primary inference below uses Hugging Face inference API, not OpenAI

// In-memory conversation memory
let conversationMemory: string[] = [];

// Hugging Face model config (can be overridden with HF_MODEL in .env.local)
// Default to an OpenAI-compatible chat model via Hugging Face router to support chat completions.
const HF_MODEL = process.env.HF_MODEL || "openai/gpt-oss-120b:fastest"; // change HF_MODEL in .env.local if you prefer a different chat model

// Helper: call Hugging Face Router Chat Completions endpoint with retry & logging
async function callHF(prompt: string) {
  const maxRetries = 3;
  const retryDelay = 3000; // 3 seconds
  const routerUrl = 'https://router.huggingface.co/v1/chat/completions';

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Attempt ${attempt}: Sending request to Hugging Face Router API (model=${HF_MODEL})...`);

      const resp = await fetch(routerUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.HUGGINGFACE_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: HF_MODEL,
          messages: [
            { role: 'system', content: 'You are a helpful AI tutor. Explain concepts clearly for beginners.' },
            { role: 'user', content: prompt },
          ],
          temperature: 0.4,
          max_tokens: 800,
          stream: false,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        console.error('Hugging Face router error status:', resp.status, data);
        // Helpful error when a non-chat model is configured
        const errMsg = data?.error?.message || '';
        if (resp.status === 400 && (errMsg.includes('not a chat model') || data?.error?.code === 'model_not_supported')) {
          return `Server error: configured HF_MODEL '${HF_MODEL}' is not a chat-capable model. Please set HF_MODEL in .env.local to a chat model (e.g. 'openai/gpt-oss-120b:fastest' or 'deepseek-ai/DeepSeek-R1').`;
        }
        throw new Error(JSON.stringify(data));
      }

      // Expect OpenAI-compatible response format: choices[0].message.content
      const text = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? data?.generated_text ?? '';

      if (text && text.trim()) {
        console.log(`Attempt ${attempt}: Received reply from Hugging Face Router`);
        return text.trim();
      } else {
        console.log(`Attempt ${attempt}: No reply received from Hugging Face Router`);
      }
    } catch (err) {
      console.error(`Attempt ${attempt} failed:`, (err as any).message || err);
      console.error('Hugging Face error detail:', (err as any).toString());
    }

    await new Promise(res => setTimeout(res, retryDelay));
  }

  return "Server error: Could not get a response from the model. Check HUGGINGFACE_API_KEY or network.";
}

// POST handler
export async function POST(req: Request) {
  try {
    const { message } = await req.json();

    if (!message || message.trim() === "") {
      return NextResponse.json({ reply: "Please send a valid message." });
    }

    // API Key check for Hugging Face (we keep OpenAI client for reference only)
    if (!process.env.HUGGINGFACE_API_KEY) {
      console.error("HUGGINGFACE_API_KEY is missing! (If you still want OpenAI, add OPENAI_API_KEY too)");
      return NextResponse.json({ reply: "Server error: HUGGINGFACE_API_KEY is missing. Please add it to .env.local" });
    }

    // Add user message to memory
    conversationMemory.push(`User: ${message}`);

    // Create prompt from memory
    const promptWithMemory = conversationMemory.join("\n");

    const aiReply = await callHF(promptWithMemory);

    const reply = aiReply.replace(/User:/g, "").replace(/AI:/g, "").trim();

    // Save AI reply to memory
    conversationMemory.push(`AI: ${reply}`);

    return NextResponse.json({ reply });
  } catch (err) {
    console.error("POST handler error:", err);
    return NextResponse.json({ reply: "Server error. Please try again." });
  }
}
