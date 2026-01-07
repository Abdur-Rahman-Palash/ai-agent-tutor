"use client";

import { useState } from "react";

export default function ChatBox() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input) return;

    setMessages([...messages, "You: " + input]);
    setLoading(true);

    const res = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: input }),
    });

    const data = await res.json();

    setMessages((prev) => [...prev, "AI: " + data.reply]);
    setInput("");
    setLoading(false);
  };

  return (
    <div className="max-w-2xl mx-auto mt-10 p-4 border rounded-xl">
      <h1 className="text-xl font-bold mb-4">Agentic AI Tutor</h1>

      <div className="h-80 overflow-y-auto border p-2 mb-4">
        {messages.map((msg, i) => (
          <p key={i} className="mb-2">
            {msg}
          </p>
        ))}
        {loading && <p>Thinking...</p>}
      </div>

      <input
        className="border w-full p-2 mb-2"
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="Ask Math, Physics, Chemistry..."
      />

      <button
        onClick={sendMessage}
        className="bg-black text-white px-4 py-2 rounded"
      >
        Send
      </button>
    </div>
  );
}
