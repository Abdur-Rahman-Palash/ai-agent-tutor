import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

console.log('TEST-CHAT starting...');

const res = await fetch('http://127.0.0.1:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'Hello, please explain inertia simply' }),
});

console.log('HTTP', res.status);
try {
  const json = await res.json();
  console.log('BODY:', JSON.stringify(json, null, 2));
} catch (e) {
  const text = await res.text();
  console.log('TEXT BODY:', text);
}
