import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/adminAuth";
import { getSettings, getUsers, saveMatches, clearMatches } from "@/lib/db";
import { DEFAULT_SURVEY_QUESTIONS, surveyIsOpen } from "@/lib/survey";
import { generateMatches } from "@/lib/matching";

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
