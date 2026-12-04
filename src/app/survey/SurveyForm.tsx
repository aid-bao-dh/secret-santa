"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function SurveyForm() {
  const router = useRouter();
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
      router.replace("/");
    } catch {
      setMessage("Không kết nối được. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 grid gap-4">
      <fieldset disabled={busy || closed} className="grid gap-4">
        {filling ? questions.map((question, i) => (
          <label key={question} className="grid gap-1">
            <span className="font-semibold">{i + 1}. {question}</span>
            <textarea required maxLength={500} rows={2} className="min-w-0 rounded-xl border border-[#142c25]/25 bg-white/70 px-3 py-2.5 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35644f]" value={answers[i] ?? ""} onChange={(event) => {
              const value = event.target.value;
              setAnswers((current) => current.map((answer, j) => i === j ? value : answer));
              setSaved(false);
            }} />
          </label>
        )) : (
          <>
            <label className="grid gap-1 font-semibold">Email công ty
              <input type="email" required maxLength={254} autoComplete="email" className="min-w-0 rounded-xl border border-[#142c25]/25 bg-white/70 px-3 py-2.5 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35644f]" value={email} onChange={(event) => setEmail(event.target.value)} />
            </label>
            <label className="grid gap-1 font-semibold">4 số cuối điện thoại
              <input type="password" inputMode="numeric" required pattern="[0-9]{4}" maxLength={4} className="min-w-0 rounded-xl border border-[#142c25]/25 bg-white/70 px-3 py-2.5 font-normal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35644f]" value={phoneLast4} onChange={(event) => setPhoneLast4(event.target.value)} />
            </label>
          </>
        )}
        {!closed && <button type="submit" className="mt-2 flex items-center justify-between gap-3 rounded-full bg-[#204c39] py-2 pr-2 pl-5 font-bold text-white transition-colors duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] hover:bg-[#142c25] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35644f] disabled:opacity-70">
          {busy ? "Đang xử lý…" : filling ? "Lưu câu trả lời" : "Mở khảo sát"}
          <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15">›</span>
        </button>}
      </fieldset>
      {message && <p role="alert" className="text-red-800">{message}</p>}
      {saved && <p role="status" className="text-emerald-800">Đã lưu câu trả lời.</p>}
    </form>
  );
}
