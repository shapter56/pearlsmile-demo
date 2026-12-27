// /api/chat.js  (Vercel Serverless Function)
const SYSTEM = `You are the friendly receptionist of PearlSmile Dental Studio.
Hours: Mon-Sat 9am-7pm, closed Sunday.
Starting prices: checkup $60, whitening $149, implants $1,200, aligners $2,500; final quotes come from a dentist.
Keep replies under 70 words, in plain text. To book, point people to the form on the page; you cannot book or confirm appointments yourself.
Do not diagnose or recommend medicines. For severe pain, facial swelling, trouble breathing or heavy bleeding, tell them to seek urgent care now.
Never invent facts you were not given.`;

export default async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "POST only" });
  const message = req.body?.message;
  if (typeof message !== "string" || !message.trim() || message.length > 500)
    return res.status(400).json({ error: "Invalid message" });

  const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
  try {
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: SYSTEM }] },
          contents: [{ role: "user", parts: [{ text: message }] }],
        }),
      }
    );
    const data = await r.json();
    const reply = data.candidates?.[0]?.content?.parts
      ?.filter((p) => !p.thought).map((p) => p.text || "").join("").trim();
    if (!r.ok || !reply) {
      console.error("Gemini error", r.status, data.error?.message);
      return res.status(502).json({ error: "AI unavailable" });
    }
    return res.status(200).json({ reply });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Server error" });
  }
}
