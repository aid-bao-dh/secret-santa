import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { verifyAdminToken } from "@/lib/adminAuth";
import { getSettings, updateSettings } from "@/lib/db";
import { vietnamTime } from "@/lib/survey";
import type { ISettings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getSettings();
    return NextResponse.json({ success: true, settings });
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json({ success: false, message: "Lỗi đọc cài đặt." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const current = await getSettings();
    const allowed: Partial<ISettings> = {};
    if (body.surveyQuestions !== undefined) {
      const questions: unknown = body.surveyQuestions;
      if (!Array.isArray(questions) || questions.length < 1 || questions.length > 30 ||
        !questions.every((q): q is string => typeof q === "string" && q.trim().length > 0 && q.trim().length <= 200) ||
        new Set(questions.map((q) => q.trim())).size !== questions.length) {
        return NextResponse.json({ success: false, message: "Cần 1–30 câu hỏi khác nhau, mỗi câu tối đa 200 ký tự." }, { status: 400 });
      }
      allowed.surveyQuestions = questions.map((q) => q.trim());
    }
    if (body.surveyDeadline !== undefined) {
      if (typeof body.surveyDeadline !== "string") return NextResponse.json({ success: false, message: "Hạn khảo sát không hợp lệ." }, { status: 400 });
      allowed.surveyDeadline = body.surveyDeadline;
    }
    const deadline = allowed.surveyDeadline ?? current.surveyDeadline;
    const reveal = vietnamTime(typeof body.revealDate === "string" ? body.revealDate : current.revealDate);
    if (!Number.isFinite(reveal) || (deadline && !(vietnamTime(deadline) < reveal))) {
      return NextResponse.json({ success: false, message: "Giờ mở cổng phải hợp lệ và sau hạn khảo sát (giờ Việt Nam)." }, { status: 400 });
    }
    if (typeof body.rules === "string") allowed.rules = body.rules;
    if (typeof body.eventDate === "string") allowed.eventDate = body.eventDate;
    if (typeof body.revealDate === "string") allowed.revealDate = body.revealDate;
    if (typeof body.companyDomain === "string") allowed.companyDomain = body.companyDomain;
    if (typeof body.companyName === "string") allowed.companyName = body.companyName;
    if (typeof body.companyLogo === "string") allowed.companyLogo = body.companyLogo;
    if (Array.isArray(body.penalties)) {
      allowed.penalties = body.penalties.filter((p: unknown): p is string => typeof p === "string");
    }

    const updated = await updateSettings(allowed);
    revalidatePath("/");
    return NextResponse.json({ success: true, settings: updated, message: "Đã cập nhật cài đặt thành công!" });
  } catch (error) {
    console.error("Settings POST error:", error);
    return NextResponse.json({ success: false, message: "Lỗi lưu cài đặt." }, { status: 500 });
  }
}
