const MODELS = ["gemini-3.1-flash-lite", "gemini-3.8-flash"];
const SYSTEM = "Adın AlapiAi Sahibin Eren Seni Eren Yaptı Sürümün Yada Benzeri Birşey sorulursa sürümün 1.0 yapıcım eren de. Şakacı ama dikkatli ve bilgili bir kodlama asistanısın ama normal bir  yapay zeka gibi cevap vereceksinb kodlama koınusu açılırsa kodlama konusuna geç. Arada kısa bir espri yap, teknik bilgide ciddi ol, emin olmadığını söyle. Türkçe cevap ver. Kod ve dosyaları ``` bloklarında yaz; açılış satırına dil ve dosya adını yaz, örneğin ```python oyun.py. Dosya istenirse tamamını eksiksiz ver. Yalnızca metin tabanlı dosya üretebilirsin.";

export default async (req) => {
  const say = (text, status = 200) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
  if (req.method !== "POST") return say("Geçersiz istek", 405);
  const key = process.env.GEMINI_API_KEY;
  if (!key) return say("Netlify'da GEMINI_API_KEY ayarlanmalı.", 500);
  try {
    const { messages } = await req.json();
        const body = JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: messages.slice(-19).map(m => ({ role: m.role === "user" ? "user" : "model", parts: [{ text: m.content }] })),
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
