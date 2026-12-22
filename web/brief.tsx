import { useEffect, useRef, useState } from "react";
import type { State } from "../shared/engine";

type Brief = {
  score: string;
  team: string;
  seq: number;
  cycle: number;
  innings: number;
  complete: boolean;
  report: string;
  angle: string;
  highlights: string[];
  turning: { seq: number; text: string; overs: string };
  situation: string;
  cached: boolean;
};
export function Briefing({ load, state }: { load: (n: number) => Promise<Brief>; state: State }) {
  const [brief, set] = useState<Brief>(),
    [busy, wait] = useState(false),
    [error, warn] = useState("");
  async function show(n: number) {
    wait(true);
    warn("");
    try {
      set(await load(n));
    } catch (e) {
      warn(e instanceof Error ? e.message : "Brief unavailable");
    } finally {
      wait(false);
    }
  }
  return (
    <section className="brief">
      <small>QWEN · LOCAL INFERENCE</small>
      <h3>{state.result ? "Match report" : "Match brief"}</h3>
      <p>AI chooses the lead story. Scores and highlights come from recorded play.</p>
      <button
        type="button"
        className="action"
        disabled={busy || !state.current.legal}
        onClick={() => show(state.current.innings)}
      >
        {busy ? "Preparing…" : state.result ? "Get match report" : "Get match brief"}
      </button>
      {state.first && (
        <button type="button" disabled={busy} onClick={() => show(1)}>
          First innings summary
        </button>
      )}
      {error && <p role="alert">{error}</p>}
      {brief && brief.cycle === state.cycle && (
        <div aria-live="polite">
          <h3>
            {brief.team} · {brief.score}
          </h3>
          <small>
            {brief.complete ? "INNINGS SUMMARY" : "SNAPSHOT"} · #{brief.seq}
            {brief.cached ? " · CACHED" : ""}
          </small>
          <p>{brief.report || brief.situation}</p>
          <b>AI focus · {brief.angle}</b>
          <ol>
            {brief.highlights.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ol>
          <h3>Possible turning point</h3>
          <p>
            Delivery #{brief.turning.seq} · {brief.turning.overs} overs
          </p>
          <b>{brief.turning.text}</b>
        </div>
      )}
    </section>
  );
}
type Speech = {
  lang: string;
  start: () => void;
  abort: () => void;
  onresult: (e: { results: { transcript: string }[][] }) => void;
  onend: () => void;
  onerror: () => void;
};
type Browser = Window & {
  SpeechRecognition?: new () => Speech;
  webkitSpeechRecognition?: new () => Speech;
};
export function Voice() {
  const w = window as Browser,
    Engine = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  const [message, set] = useState("");
  const active = useRef<Speech | null>(null);
  useEffect(() => () => active.current?.abort(), []);
  if (!Engine) return <p>Voice input unavailable in this browser. Type a question above.</p>;
  return (
    <details>
      <summary>Voice input</summary>
      <p>Your browser may process speech online. Review the transcript before sending.</p>
      <button
        type="button"
        onClick={(e) => {
          if (active.current) {
            active.current.abort();
            return;
          }
          const field = e.currentTarget.form?.querySelector("input");
          const mic = new Engine();
          active.current = mic;
          mic.lang = "en-IN";
          mic.onresult = (e) => {
            if (field) field.value = e.results[0][0].transcript.slice(0, 300);
            set("Review the question, then send.");
          };
          mic.onend = () => {
            active.current = null;
            set((m) => (m === "Listening…" ? "" : m));
          };
          mic.onerror = () => set("Microphone unavailable. Type instead.");
          try {
            mic.start();
            set("Listening…");
          } catch {
            active.current = null;
            set("Voice unavailable. Type instead.");
          }
        }}
      >
        {message === "Listening…" ? "Stop" : "Dictate question"}
      </button>
      <span role="status">{message}</span>
    </details>
  );
}
