import type { LangCode } from "@/content/types";

export interface SpeakDeps {
  readonly fetch: typeof fetch;
  readonly playAudio: (src: string) => Promise<void>;
  readonly fallbackSpeak: (text: string, lang: LangCode) => Promise<void>;
}

export async function speakText(text: string, lang: LangCode, deps: SpeakDeps, pace?: number): Promise<void> {
  // Call fetch detached from `deps`: window.fetch throws "Illegal invocation" when called as a method of another object.
  const doFetch = deps.fetch;
  try {
    const res = await doFetch("/api/tts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text, lang, ...(pace ? { pace } : {}) }),
    });
    const json = (await res.json()) as { success: boolean; data: { audioBase64: string; mime: string } | null };
    if (!res.ok || !json.success || !json.data) throw new Error("tts failed");
    await deps.playAudio(`data:${json.data.mime};base64,${json.data.audioBase64}`);
  } catch {
    await deps.fallbackSpeak(text, lang);
  }
}

export function playAudioElement(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(src);
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error("audio error"));
    audio.play().catch(reject);
  });
}

export function browserSpeak(text: string, lang: LangCode): Promise<void> {
  return new Promise((resolve) => {
    if (typeof speechSynthesis === "undefined") return resolve();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    utter.rate = 0.9;
    utter.onend = () => resolve();
    utter.onerror = () => resolve();
    speechSynthesis.speak(utter);
  });
}
