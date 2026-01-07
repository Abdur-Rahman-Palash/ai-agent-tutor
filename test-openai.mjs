import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
import OpenAI from 'openai';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

async function main(){
  try {
    const res = await client.models.list();
    console.log('OK: models count =', Array.isArray(res.data) ? res.data.length : res.data?.length);
  } catch (err) {
    console.error('ERROR:');
    // Prefer showing structured details without printing the API key
    console.error('status:', err.response?.status);
    console.error('body:', JSON.stringify(err.response?.data || err.message, null, 2));
    process.exit(1);
  }
}

main();
