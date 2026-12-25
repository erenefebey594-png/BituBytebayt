const MODELS = ["gemini-3.8-flash-lite-tts", "gemini-3.8-flash-tts"];
const VOICES = ["Puck", "Kore", "Aoede", "Charon"];

export default async (req) => {
  if (req.method !== "POST") return new Response("Geçersiz istek", { status: 405 });
  const key = process.env.GEMINI_API_KEY;
  if (!key) return new Response("Anahtar yok", { status: 500 });
  try {
    const { text, voice } = await req.json();
    const body = JSON.stringify({
      contents: [{ parts: [{ text: String(text).slice(0, 500), speech_metadata: { style: "Neşeli, sıcak ve doğal bir sohbet tonu" } }] }],
      generationConfig: {
        responseModalities: ["AUDIO"],
        speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICES.includes(voice) ? voice : "Puck" } } },
      },
    });
    for (const model of MODELS) {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": key }, body,
        signal: AbortSignal.timeout(25000),
      });
      const data = await r.json();
      const sound = data.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (sound) return new Response(Buffer.from(sound, "base64"), { headers: { "content-type": "audio/wav" } });
    }
    return new Response("Ses üretilemedi", { status: 502 });
  } catch (e) {
    return new Response("Ses hatası: " + e.message, { status: 500 });
  }
};

export const config = { path: "/api/tts" };
