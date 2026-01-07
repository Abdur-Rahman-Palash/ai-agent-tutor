import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

const res = await fetch('http://localhost:3000/api/chat', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ message: 'Hello, can you explain inertia simply?' }),
});

try {
  const text = await res.text();
  console.log('HTTP', res.status);
  console.log(text);
} catch (e) {
  console.error('Request failed', e);
}
