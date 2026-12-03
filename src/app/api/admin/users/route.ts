import { NextRequest, NextResponse } from "next/server";
import { verifyAdminToken } from "@/lib/adminAuth";
import { bulkSaveUsers, clearUsers, deleteUnmatchedUser, getUsers } from "@/lib/db";
import { IUser } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const incoming: IUser[] = Array.isArray(body) ? body : [body];

    // Sanitize
    const cleaned: IUser[] = incoming
      .filter((u) => u.name && u.email)
      .map((u, i) => ({
        id: u.id || `u_${Date.now()}_${i}`,
        name: u.name.trim(),
        email: u.email.toLowerCase().trim(),
        phoneLast4: (u.phoneLast4 || "0000").toString().trim(),
        department: (u.department || "Khác").trim(),
        avatar: u.avatar || "",
        bio: u.bio || "",
        wishlist: u.wishlist || "",
        questions: Array.isArray(u.questions) ? u.questions : [],
        hasViewed: false,
      }));

    if (cleaned.length === 0) {
      return NextResponse.json({ success: false, message: "Không tìm thấy dữ liệu hợp lệ để lưu." }, { status: 400 });
    }

    await bulkSaveUsers(cleaned);
    const updatedUsers = await getUsers();

    return NextResponse.json({
      success: true,
      message: `Đã lưu thành công ${cleaned.length} thành viên!`,
      totalUsers: updatedUsers.length,
    });
  } catch (error) {
    console.error("Users save error:", error);
    return NextResponse.json({ success: false, message: "Lỗi lưu dữ liệu nhân sự." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  if (!verifyAdminToken(req)) {
    return NextResponse.json({ success: false, message: "Không có quyền truy cập." }, { status: 401 });
  }

  try {
    const params = req.nextUrl.searchParams;
    if (params.get("scope") !== "all" || params.has("email")) {
      const email = req.nextUrl.searchParams.get("email")?.trim().toLowerCase();
      if (!email || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ success: false, message: "Email thành viên không hợp lệ." }, { status: 400 });
      }
      const result = await deleteUnmatchedUser(email);
      if (result === "matched") {
        return NextResponse.json({ success: false, message: "Thành viên đã được ghép cặp. Hãy hủy kết quả ghép cặp trước khi xóa." }, { status: 409 });
      }
      if (result === "missing") {
        return NextResponse.json({ success: false, message: "Không tìm thấy thành viên." }, { status: 404 });
      }
      return NextResponse.json({ success: true, message: "Đã xóa thành viên." });
    }
    await clearUsers();
    return NextResponse.json({ success: true, message: "Đã xóa toàn bộ danh sách thành viên và ghép cặp." });
  } catch (error) {
    console.error("Clear users error:", error);
    return NextResponse.json({ success: false, message: "Lỗi xóa danh sách." }, { status: 500 });
  }
}
