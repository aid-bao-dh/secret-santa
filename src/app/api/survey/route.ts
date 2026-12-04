import { getSettings, getUserByEmail, saveSurvey } from "@/lib/db";
import { DEFAULT_SURVEY_QUESTIONS, surveyClosedMessage } from "@/lib/survey";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  if (typeof body?.email !== "string" || body.email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) ||
    typeof body.phoneLast4 !== "string" || !/^\d{4}$/.test(body.phoneLast4)) {
    return Response.json({ message: "Nhập email công ty và đúng 4 số cuối điện thoại." }, { status: 400 });
  }

  try {
    const settings = await getSettings();
    const closedMessage = surveyClosedMessage(settings);
    if (closedMessage) return Response.json({ message: closedMessage }, { status: 403 });
    const email = body.email.trim().toLowerCase();
    const user = await getUserByEmail(email);
    if (!user || user.phoneLast4.trim() !== body.phoneLast4) {
      return Response.json({ message: "Thông tin xác thực không đúng." }, { status: 401 });
    }

    const questions = settings.surveyQuestions ?? DEFAULT_SURVEY_QUESTIONS;
    if (body.answers === undefined) {
      const answers = questions.map((question) => user.questions.find((item) => item.question === question)?.answer ?? "");
      return Response.json({ success: true, questions, answers }, { headers: { "Cache-Control": "no-store" } });
    }
    if (!Array.isArray(body.questions) || body.questions.length !== questions.length ||
      !questions.every((q, i) => q === body.questions[i])) {
      return Response.json({ message: "Danh sách câu hỏi đã đổi. Hãy tải lại khảo sát." }, { status: 409 });
    }
    const answers: unknown = body.answers;
    if (!Array.isArray(answers) || answers.length !== questions.length ||
      !answers.every((answer): answer is string => typeof answer === "string" && answer.trim().length > 0 && answer.trim().length <= 500)) {
      return Response.json({ message: "Trả lời đủ câu hỏi, mỗi câu tối đa 500 ký tự." }, { status: 400 });
    }
    const submitClosedMessage = surveyClosedMessage(settings);
    if (submitClosedMessage) return Response.json({ message: submitClosedMessage }, { status: 403 });
    await saveSurvey(email, questions.map((question, i) => ({ question, answer: answers[i].trim() })));
    return Response.json({ success: true });
  } catch (error) {
    console.error("Survey save error:", error);
    return Response.json({ message: "Tạm thời không xử lý được khảo sát. Thông tin đã nhập vẫn ở trên form; bạn có thể thử lại." }, { status: 503 });
  }
}
