/* Phone speech recognition for dictation (Work fields). */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
export const canListen = !!SR;
const SPEECH = { en: "en-US", sl: "sl-SI" };

/** Starts listening. onText(text, final) is called as words come in; onEnd() when it stops. Returns a stop() function. */
export function listen(lang, onText, onEnd, onError) {
  const r = new SR();
  r.lang = SPEECH[lang] || "en-US"; r.interimResults = true; r.continuous = false; r.maxAlternatives = 1;
  let text = "";
  r.onresult = (e) => { text = [...e.results].map((x) => x[0].transcript).join(" "); onText(text, e.results[e.results.length - 1].isFinal); };
  r.onerror = (e) => onError?.(e.error);
  r.onend = () => onEnd(text);
  r.start();
  return () => { try { r.stop(); } catch (e) {} };
}
