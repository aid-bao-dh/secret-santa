import Link from "next/link";
import { connection } from "next/server";
import { getSettings } from "@/lib/db";
import { surveyClosedMessage } from "@/lib/survey";
import SurveyForm from "./SurveyForm";

export default async function SurveyPage() {
  await connection();
  const closedMessage = surveyClosedMessage(await getSettings());

  return (
    <main className="mx-auto max-w-xl px-4 py-10 text-stone-900">
      <Link href="/" className="text-red-800 underline">Về trang chủ</Link>
      <h1 className="my-4 text-3xl font-bold text-red-800">Câu hỏi Secret Santa</h1>
      {closedMessage ? (
        <p className="rounded-2xl border border-red-200 bg-white p-5">{closedMessage}</p>
      ) : (
        <>
          <p className="mb-4 text-sm">Bạn có thể sửa câu trả lời đến hạn chốt. Câu trả lời có thể xuất hiện trong nhiệm vụ hoặc manh mối, nên đừng nhập thông tin nhạy cảm.</p>
          <SurveyForm />
        </>
      )}
    </main>
  );
}
