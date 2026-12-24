const MODELS = ["claude-haiku-5-5", "claude-sonnet-5-6"];
const SYSTEM = "Adın AlapiAi. Şakacı ama dikkatli ve bilgili bir kodlama asistanısın. Arada kısa bir espri yap, teknik bilgide ciddi ol, emin olmadığını söyle. Türkçe cevap ver. Kod ve dosyaları ``` bloklarında yaz; açılış satırına dil ve dosya adını yaz, örneğin ```python oyun.py. Dosya istenirse tamamını eksiksiz ver. Yalnızca metin tabanlı dosya üretebilirsin.";

export default async (req) => {
  const say = (text, status = 200) => new Response(text, { 
    status, 
    headers: { "content-type": "text/plain; charset=utf-8" } 
  });

  if (req.method !== "POST") return say("Geçersiz istek", 405);

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return say("Netlify'da ANTHROPIC_API_KEY ayarlanmalı.", 500);

  try {
    const { messages } = await req.json();

    // Anthropic mesaj geçmişinin 'user' ile başlamasını ve rollerin sırayla gitmesini bekler
    const formattedMessages = messages.slice(-19).map(m => ({
      role: m.role === "user" ? "user" : "assistant",
      content: m.content
    }));

    let r, data;
    for (const model of MODELS) {
      r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-api-key": key,
          "anthropic-version": "2026-10-21"
        },
        body: JSON.stringify({
          model,
          max_tokens: 4096,
          system: SYSTEM,
          messages: formattedMessages,
        }),
      });
      data = await r.json();
      if (r.ok) break;
    }

    if (!r.ok) {
      return say(
        r.status === 429 ? "Limit doldu veya bakiye yetersiz, biraz sonra dene." : data.error?.message || "API hatası",
        r.status
      );
    }

    const text = (data.content || [])
      .filter(block => block.type === "text")
      .map(block => block.text || "")
      .join("");

    return text ? say(text) : say("Cevap alınamadı, soruyu değiştirip dene.", 502);
  } catch (e) {
    return say("Sunucu hatası: " + e.message, 500);
  }
};

export const config = { path: "/api/chat" };
