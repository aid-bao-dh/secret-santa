"use client";

import { useState, type FormEvent } from "react";

export default function SurveyForm() {
  const [email, setEmail] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [closed, setClosed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const filling = questions.length > 0;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    setSaved(false);
    try {
      const response = await fetch("/api/survey", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, phoneLast4, ...(filling && { questions, answers }) }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMessage(data.message);
        if (response.status === 403) setClosed(true);
        if (response.status === 409) setQuestions([]);
        return;
      }
      if (!filling) {
        setQuestions(data.questions);
        setAnswers(data.answers);
        return;
      }
      setSaved(true);
    } catch {
      setMessage("Không kết nối được. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-2xl border border-red-200 bg-white p-5">
      <fieldset disabled={busy || closed} className="grid gap-4">
        {filling ? questions.map((question, i) => (
          <label key={question} className="grid gap-1">
            <span className="font-semibold">{i + 1}. {question}</span>
            <textarea required maxLength={500} rows={2} className="rounded-lg border border-stone-400 p-2" value={answers[i] ?? ""} onChange={(event) => {
              const value = event.target.value;
              setAnswers((current) => current.map((answer, j) => i === j ? value : answer));
              setSaved(false);
            }} />
          </label>
        )) : (
          <>
            <label className="grid gap-1 font-semibold">Email công ty
              <input type="email" required maxLength={254} autoComplete="email" className="rounded-lg border border-stone-400 p-2" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="grid gap-1 font-semibold">4 số cuối điện thoại
              <input type="password" inputMode="numeric" required pattern="[0-9]{4}" maxLength={4} className="rounded-lg border border-stone-400 p-2" value={phoneLast4} onChange={(event) => setPhoneLast4(event.target.value)} />
            </label>
          </>
        )}
        {!closed && <button type="submit" className="rounded-xl bg-red-700 px-4 py-3 font-bold text-white disabled:opacity-70">
          {busy ? "Đang xử lý…" : filling ? "Lưu câu trả lời" : "Mở khảo sát"}
        </button>}
      </fieldset>
      {message && <p role="alert" className="text-red-800">{message}</p>}
      {saved && <p role="status" className="text-emerald-800">Đã lưu câu trả lời.</p>}
    </form>
  );
}
