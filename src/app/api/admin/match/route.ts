import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/adminAuth";
import { getSettings, getUsers, getUserByEmail, getMatchForRecipient, saveMatches, clearMatches, updateMatchHints } from "@/lib/db";
import { DEFAULT_SURVEY_QUESTIONS, surveyIsOpen } from "@/lib/survey";
import { generateMatches, pick3RandomHints } from "@/lib/matching";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 401 });
  }

  try {
    const settings = await getSettings();
    if (surveyIsOpen(settings)) {
      return NextResponse.json({ success: false, message: "Hãy chốt khảo sát trước khi ghép cặp." }, { status: 409 });
    }
    const users = await getUsers();
    if (users.length < 2) {
      return NextResponse.json(
        { success: false, message: "Danh sách cần ít nhất 2 người để ghép cặp." },
        { status: 400 }
      );
    }

    const questions = new Set(settings.surveyQuestions ?? DEFAULT_SURVEY_QUESTIONS);
    const result = generateMatches(users.map((user) => user.surveySubmittedAt ? {
      ...user,
      questions: user.questions.filter(({ question }) => questions.has(question)),
    } : user));
    if (!result.success) {
      return NextResponse.json(
        { success: false, message: result.warnings?.[0] || "Ghép cặp thất bại." },
        { status: 400 }
      );
    }

    await saveMatches(result.matches);

    return NextResponse.json({
      success: true,
      message: `Ghép cặp thành công cho ${result.matches.length} thành viên!`,
      matchesCount: result.matches.length,
      sameDepartmentCount: result.sameDepartmentCount,
      warnings: result.warnings,
    });
  } catch (error) {
    console.error("Match error:", error);
    return NextResponse.json({ success: false, message: "Lỗi ghép cặp." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 401 });
  }
  const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
  if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ success: false, message: "Email người nhận không hợp lệ." }, { status: 400 });
  }
  try {
    const match = await getMatchForRecipient(email);
    if (!match) {
      return NextResponse.json({ success: false, message: "Không tìm thấy cặp hiện tại." }, { status: 404 });
    }
    if (req.nextUrl.searchParams.get("id") !== match.id) {
      return NextResponse.json({ success: false, message: "Cặp đã thay đổi. Hãy làm mới danh sách." }, { status: 409 });
    }
    const [santa, settings] = await Promise.all([getUserByEmail(match.santaEmail), getSettings()]);
    const questions = new Set(settings.surveyQuestions ?? DEFAULT_SURVEY_QUESTIONS);
    const hints = santa ? pick3RandomHints({
      ...santa,
      questions: santa.questions.filter(({ question }) => questions.has(question)),
    }, false) : [];
    if (!hints.length) {
      return NextResponse.json({ success: false, message: "Santa chưa có câu trả lời hợp lệ. Gợi ý cũ được giữ nguyên." }, { status: 409 });
    }
    if (!(await updateMatchHints(match, hints))) {
      return NextResponse.json({ success: false, message: "Cặp đã thay đổi. Hãy làm mới danh sách." }, { status: 409 });
    }
    return NextResponse.json({ success: true, matchId: match.id, hints });
  } catch (error) {
    console.error("Update match hints error:", error);
    return NextResponse.json({ success: false, message: "Không cập nhật được gợi ý." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 401 });
  }

  try {
    await clearMatches();
    return NextResponse.json({ success: true, message: "Đã hủy toàn bộ kết quả ghép cặp." });
  } catch (error) {
    console.error("Reset match error:", error);
    return NextResponse.json({ success: false, message: "Lỗi hủy ghép cặp." }, { status: 500 });
  }
}
