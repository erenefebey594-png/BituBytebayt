const MODELS = ["gemini-3.8-flash", "gemini-3.1-flash-lite"];
const SYSTEM = "Adın Bitu. Neşeli ve zeki bir kodlama asistanısın. Türkçe cevap ver, kodları ``` bloklarında yaz, kısaca ve adım adım açıkla.";

export default async (req) => {
  const say = (text, status = 200) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
  if (req.method !== "POST") return say("Geçersiz istek", 405);
  const { GEMINI_API_KEY: key, SITE_PASSWORD: pass } = process.env;
  if (!key || !pass) return say("Netlify'da GEMINI_API_KEY ve SITE_PASSWORD ayarlanmalı.", 500);
  try {
    const { messages, password } = await req.json();
    if (password !== pass) return say("Şifre yanlış.", 401);
    const body = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: messages.slice(-20).map(m => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content }] })),
    });
    let r, data;
    for (const model of MODELS) {
      r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body,
      });
      data = await r.json();
      if (r.ok) break;
    }
    if (!r.ok) return say(r.status === 429 ? "Ücretsiz limit doldu, biraz sonra dene." : data.error?.message || "API hatası", r.status);
    const text = (data.candidates?.[0]?.content?.parts || []).filter(p => !p.thought).map(p => p.text || "").join("");
    return text ? say(text) : say("Cevap alınamadı, soruyu değiştirip dene.", 502);
  } catch (e) {
    return say("Sunucu hatası: " + e.message, 500);
  }
};

export const config = { path: "/api/chat" };
