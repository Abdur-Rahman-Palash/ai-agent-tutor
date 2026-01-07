import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" }); // <-- loads your .env.local

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

async function testKey() {
  try {
    const response = await openai.models.list();
    console.log("API Key works! Available models:");
    console.log(response.data.map(m => m.id));
  } catch (err) {
    console.error("API Key test failed:", err);
  }
}

testKey();
