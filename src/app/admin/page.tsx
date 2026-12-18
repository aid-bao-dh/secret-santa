"use client";

import { useState, useEffect, useRef, useCallback, useMemo, type FormEvent } from "react";
import Link from "next/link";
import { Lock, Users, Shuffle, RefreshCw, Download, Upload, Trash2, CheckCircle2, AlertCircle, Database, ArrowLeft, Sparkles, FileSpreadsheet, Save } from "lucide-react";
import { IUser, IMatch, ISettings } from "@/lib/types";
import { DEFAULT_SURVEY_QUESTIONS, surveySubmitted, vietnamTime } from "@/lib/survey";
import { downloadSampleTemplate, exportMasterExcel, parseUsersFromExcelBuffer } from "@/lib/excelHelper";

interface AdminStats {
  totalUsers: number;
  totalMatched: number;
  viewedCount: number;
}

interface AdminDashboardPayload {
  success: boolean;
  users?: IUser[];
  matches?: IMatch[];
  settings?: ISettings;
  isMongo?: boolean;
  stats?: AdminStats;
  message?: string;
}

const toDateTimeLocal = (val?: string, fallback = "") => {
  const time = vietnamTime(val);
  if (!Number.isFinite(time)) return fallback;
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Ho_Chi_Minh", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  }).format(time).replace(" ", "T");
};

const toIsoSeconds = (val: string) => {
  if (!val) return "";
  return val.length === 16 ? `${val}:00` : val;
};

export default function AdminPage() {
  const [token, setToken] = useState<string>("");
  const tokenRef = useRef<string>("");
  const [passwordInput, setPasswordInput] = useState<string>("");
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [users, setUsers] = useState<IUser[]>([]);
  const [storedMatches, setMatches] = useState<IMatch[]>([]);
  const matches = useMemo(() => {
    const byEmail = new Map(users.map((user) => [user.email.trim().toLowerCase(), user]));
    return storedMatches.map((match) => {
      const santa = byEmail.get(match.santaEmail.trim().toLowerCase());
      const recipient = byEmail.get(match.recipientEmail.trim().toLowerCase());
      return {
        ...match,
        santaName: santa?.name ?? match.santaName,
        santaDepartment: santa?.department ?? match.santaDepartment,
        recipientName: recipient?.name ?? match.recipientName,
        recipientDepartment: recipient?.department ?? match.recipientDepartment,
      };
    });
  }, [users, storedMatches]);
  const [isMongo, setIsMongo] = useState<boolean>(false);
  const [stats, setStats] = useState<AdminStats>({ totalUsers: 0, totalMatched: 0, viewedCount: 0 });

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSavingSettings, setIsSavingSettings] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Settings editing
  const [rulesDraft, setRulesDraft] = useState<string>("");
  const [surveyDeadlineDraft, setSurveyDeadlineDraft] = useState("");
  const [surveyQuestionsDraft, setSurveyQuestionsDraft] = useState("");
  const [surveyQuestions, setSurveyQuestions] = useState(DEFAULT_SURVEY_QUESTIONS);
  const [revealDateDraft, setRevealDateDraft] = useState<string>("");
  const [eventDateDraft, setEventDateDraft] = useState<string>("");
  const [companyNameDraft, setCompanyNameDraft] = useState<string>("");
  const [companyLogoDraft, setCompanyLogoDraft] = useState<string>("");

  const fileInputRef = useRef<HTMLInputElement>(null);
  const surveyDialogRef = useRef<HTMLDialogElement>(null);
  const [surveyUser, setSurveyUser] = useState<IUser | null>(null);
  const editDialogRef = useRef<HTMLDialogElement>(null);
  const [editUser, setEditUser] = useState<IUser | null>(null);
  const [editError, setEditError] = useState("");
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [updatingHintsId, setUpdatingHintsId] = useState<string | null>(null);

  const getAuthHeaders = useCallback((authToken?: string, isJson = false): HeadersInit => {
    const headers: Record<string, string> = {};
    if (isJson) headers["Content-Type"] = "application/json";
    const resolved = authToken ?? tokenRef.current;
    if (resolved) headers["Authorization"] = `Bearer ${resolved}`;
    return headers;
  }, []);

  const applySettings = useCallback((settings: ISettings) => {
    setRulesDraft(settings.rules || "");
    const questions = settings.surveyQuestions ?? DEFAULT_SURVEY_QUESTIONS;
    setSurveyQuestions(questions);
    setSurveyQuestionsDraft(questions.join("\n"));
    setSurveyDeadlineDraft(toDateTimeLocal(settings.surveyDeadline));
    setRevealDateDraft(toDateTimeLocal(settings.revealDate));
    setEventDateDraft(toDateTimeLocal(settings.eventDate, "2026-12-24T18:00"));
    setCompanyNameDraft(settings.companyName || "GLOBAL SAFE");
    setCompanyLogoDraft(settings.companyLogo || "/assets/logo.png");
  }, []);

  const applyDashboardData = useCallback((data: AdminDashboardPayload) => {
    setIsAuthenticated(true);
    setUsers(data.users || []);
    setMatches(data.matches || []);
    setIsMongo(Boolean(data.isMongo));
    setStats(data.stats || { totalUsers: 0, totalMatched: 0, viewedCount: 0 });
    if (data.settings) applySettings(data.settings);
  }, [applySettings]);

  const fetchDashboard = useCallback(async (authToken?: string, silentOn401 = false) => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/data", {
        headers: getAuthHeaders(authToken),
        credentials: "include",
        cache: "no-store",
      });
      const data = (await res.json().catch(() => null)) as AdminDashboardPayload | null;
      if (res.ok && data?.success) {
        applyDashboardData(data);
      } else if (res.status === 401) {
        sessionStorage.removeItem("admin_token");
        tokenRef.current = "";
        setToken("");
        setIsAuthenticated(false);
        if (!silentOn401) {
          setAuthError(data?.message || "Phiên đăng nhập không hợp lệ hoặc đã hết hạn.");
        }
      } else {
        setMessage({
          type: "error",
          text: data?.message || `Không thể tải dữ liệu (HTTP ${res.status}). Hãy bấm nút làm mới ↻ ở góc bảng.`,
        });
      }
    } catch (err) {
      console.error(err);
      if (!silentOn401) {
        setMessage({ type: "error", text: "Lỗi kết nối máy chủ khi tải dữ liệu." });
      }
    } finally {
      setIsLoading(false);
    }
  }, [applyDashboardData, getAuthHeaders]);

  // Check stored token or HttpOnly session cookie on mount (all setState calls happen async inside promise callback)
  useEffect(() => {
    const saved = sessionStorage.getItem("admin_token") || "";
    tokenRef.current = saved;
    void fetch("/api/admin/data", {
      headers: saved ? { Authorization: `Bearer ${saved}` } : undefined,
      credentials: "include",
      cache: "no-store",
    })
      .then(async (res) => {
        const data = (await res.json().catch(() => null)) as AdminDashboardPayload | null;
        if (res.ok && data?.success) {
          setToken(saved);
          applyDashboardData(data);
        } else if (res.status === 401) {
          sessionStorage.removeItem("admin_token");
          tokenRef.current = "";
          setToken("");
          setIsAuthenticated(false);
        }
      })
      .catch(() => {});
  }, [applyDashboardData]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({ password: passwordInput }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        tokenRef.current = data.token;
        setToken(data.token);
        sessionStorage.setItem("admin_token", data.token);
        setIsAuthenticated(true);
        await fetchDashboard(data.token, false);
      } else {
        setAuthError(data.message || "Mật khẩu Admin không đúng.");
      }
    } catch {
      setAuthError("Lỗi kết nối máy chủ.");
    } finally {
      setIsLoading(false);
    }
  };

  // Seed Mock Data
  const handleSeedMock = async () => {
    if (!confirm("Thao tác này sẽ nạp 6 nhân sự demo (Linh, Bảo, Nhi, Khoa, Hà, Dũng) và hủy kết quả ghép cặp cũ. Tiếp tục?")) {
      return;
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/seed", {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: "success", text: data.message });
        fetchDashboard();
      } else {
        setMessage({ type: "error", text: data.message || "Lỗi nạp data mẫu." });
      }
    } catch {
      setMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    } finally {
      setIsLoading(false);
    }
  };

  // Run Matching Algorithm
  const handleRunMatch = async () => {
    if (users.length < 2) {
      alert("Cần tối thiểu 2 người trong danh sách để ghép cặp!");
      return;
    }
    if (matches.length > 0) {
      if (!confirm("Hiện đã có kết quả ghép cặp. Bạn có chắc muốn TẠO CẶP LẠI (Re-roll)? Mọi người sẽ được gán Santa mới!")) {
        return;
      }
    }
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/match", {
        method: "POST",
        headers: getAuthHeaders(),
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        let text = data.message;
        if (data.warnings && data.warnings.length > 0) {
          text += " (" + data.warnings.join("; ") + ")";
        }
        setMessage({ type: "success", text });
        fetchDashboard();
      } else {
        setMessage({ type: "error", text: data.message || "Lỗi ghép cặp." });
      }
    } catch {
      setMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    } finally {
      setIsLoading(false);
    }
  };

  // Reset Matching
  const handleResetMatch = async () => {
    if (!confirm("Bạn có chắc muốn HỦY kết quả ghép cặp hiện tại?")) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/match", {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: "success", text: data.message });
        fetchDashboard();
      }
    } catch {
      setMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateHints = async (match: IMatch) => {
    setUpdatingHintsId(match.id);
    setIsLoading(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/match?${new URLSearchParams({ email: match.recipientEmail, id: match.id })}`, {
        method: "PATCH",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setMessage({ type: "error", text: data.message || "Không cập nhật được gợi ý." });
        return;
      }
      setMatches((current) => current.map((item) => item.id === data.matchId ? { ...item, hints: data.hints } : item));
      setMessage({ type: "success", text: `Đã cập nhật gợi ý cho ${match.recipientName}. Cặp giữ nguyên.` });
    } catch {
      setMessage({ type: "error", text: "Không nhận được phản hồi. Hãy làm mới danh sách để kiểm tra kết quả." });
    } finally {
      setUpdatingHintsId(null);
      setIsLoading(false);
    }
  };

  const handleSaveUser = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editUser || isSavingUser) return;
    const form = new FormData(event.currentTarget);
    const profile = Object.fromEntries((["name", "department", "phoneLast4", "avatar"] as const)
      .map((key) => [key, String(form.get(key) ?? "").trim()] as const)
      .filter(([key, value]) => value !== (editUser[key] ?? "")));
    if (!Object.keys(profile).length) {
      editDialogRef.current?.close();
      return;
    }
    setEditError("");
    setIsSavingUser(true);
    try {
      const res = await fetch(`/api/admin/users?${new URLSearchParams({ email: editUser.email })}`, {
        method: "PATCH",
        headers: getAuthHeaders(undefined, true),
        credentials: "include",
        body: JSON.stringify(profile),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setEditError(data?.message || "Không lưu được hồ sơ thành viên.");
        return;
      }
      setUsers((current) => current.map((user) => user.id === editUser.id ? { ...user, ...data.profile } : user));
      editDialogRef.current?.close();
      setMessage({ type: "success", text: "Đã cập nhật hồ sơ thành viên." });
    } catch {
      setEditError("Lỗi kết nối máy chủ.");
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (user: IUser, matched: boolean) => {
    if (matched) {
      setMessage({ type: "error", text: `${user.name} đã được ghép cặp. Hãy hủy kết quả ghép cặp trước khi xóa.` });
      return;
    }
    if (!confirm(`Xóa ${user.name} (${user.email}) và câu trả lời khảo sát của thành viên này? Không thể hoàn tác.`)) return;
    setMessage(null);
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/users?${new URLSearchParams({ email: user.email })}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setMessage({ type: "error", text: data?.message || "Không xóa được thành viên." });
        return;
      }
      setUsers((current) => current.filter(({ id }) => id !== user.id));
      setStats((current) => ({ ...current, totalUsers: current.totalUsers - 1, viewedCount: current.viewedCount - Number(!!user.hasViewed) }));
      setMessage({ type: "success", text: `Đã xóa ${user.name}.` });
    } catch {
      setMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    } finally {
      setIsLoading(false);
    }
  };

  // Clear All Data
  const handleClearAll = async () => {
    if (!confirm("CẢNH BÁO: Thao tác này sẽ XÓA TOÀN BỘ danh sách thành viên và kết quả ghép cặp!")) return;
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/users?scope=all", {
        method: "DELETE",
        headers: getAuthHeaders(),
        credentials: "include",
        cache: "no-store",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setMessage({ type: "success", text: data.message });
        fetchDashboard();
      }
    } catch {
      setMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    } finally {
      setIsLoading(false);
    }
  };

  // Export Excel
  const handleExportExcel = () => {
    if (users.length === 0) {
      alert("Chưa có dữ liệu thành viên để xuất file.");
      return;
    }
    exportMasterExcel(users, matches, companyNameDraft || "GLOBAL SAFE", surveyQuestions);
  };

  // Download Sample Excel Template
  const handleDownloadTemplate = () => {
    downloadSampleTemplate();
  };

  // Import Excel File
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const buffer = evt.target?.result as ArrayBuffer;
        const parsedUsers = parseUsersFromExcelBuffer(buffer);

        if (parsedUsers.length === 0) {
          alert("File Excel trống hoặc không đúng định dạng cột!");
          return;
        }

        setIsLoading(true);
        const res = await fetch("/api/admin/users", {
          method: "POST",
          headers: getAuthHeaders(token, true),
          credentials: "include",
          cache: "no-store",
          body: JSON.stringify(parsedUsers),
        });

        const data = await res.json();
        if (res.ok && data.success) {
          setMessage({ type: "success", text: data.message });
          fetchDashboard();
        } else {
          setMessage({ type: "error", text: data.message || "Lỗi lưu file import." });
        }
      } catch (err) {
        console.error(err);
        alert("Lỗi khi đọc file Excel. Vui lòng kiểm tra lại cấu trúc file!");
      } finally {
        setIsLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // Save Settings
  const handleSaveSettings = async () => {
    setMessage(null);
    setIsSavingSettings(true);
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: getAuthHeaders(token, true),
        credentials: "include",
        cache: "no-store",
        body: JSON.stringify({
          rules: rulesDraft,
          revealDate: toIsoSeconds(revealDateDraft),
          surveyDeadline: toIsoSeconds(surveyDeadlineDraft),
          surveyQuestions: surveyQuestionsDraft.split("\n").map((question) => question.trim()).filter(Boolean),
          eventDate: toIsoSeconds(eventDateDraft),
          companyName: companyNameDraft,
          companyLogo: companyLogoDraft,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success || !data.settings) {
        setMessage({ type: "error", text: data?.message || "Không lưu được cài đặt. Vui lòng thử lại." });
        return;
      }
      applySettings(data.settings);
      setMessage({ type: "success", text: "Đã lưu cài đặt và lịch khảo sát." });
    } catch {
      setMessage({ type: "error", text: "Lỗi kết nối máy chủ." });
    } finally {
      setIsSavingSettings(false);
      setIsLoading(false);
    }
  };

  // If NOT Authenticated, show Login Screen
  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-stone-100 text-stone-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border-2 border-red-500/30 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-6">
            <img src="/assets/logo.png" alt="GLOBAL SAFE" className="h-12 mx-auto mb-3 object-contain" />
            <h1 className="text-2xl font-black text-red-800">Quản Trị Secret Santa</h1>
            <p className="text-xs text-stone-500 mt-1 font-medium">GLOBAL SAFE • Ban Tổ Chức (Linh, Bảo, Nhi)</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-stone-700 uppercase tracking-wider mb-2">Mật Khẩu Quản Trị (Master Password)</label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-stone-400">
                  <Lock className="w-5 h-5 text-red-600" />
                </div>
                <input
                  type="password"
                  required
                  placeholder="Nhập mật khẩu admin..."
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  className="w-full pl-11 pr-4 py-3 bg-stone-50 border border-stone-300 rounded-2xl text-stone-900 placeholder-stone-400 text-sm outline-none focus:border-red-500 font-medium"
                />
              </div>
              <span className="text-[11px] text-stone-500 mt-1 block">
                (Mặc định là <code>admin123</code>, có thể đổi trong file <code>.env.local</code>)
              </span>
            </div>

            {authError && (
              <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-xs text-red-700 flex items-center gap-2 font-medium">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                <span>{authError}</span>
              </div>
            )}

            <button type="submit" className="w-full py-3.5 bg-gradient-to-r from-red-600 to-emerald-600 hover:from-red-500 hover:to-emerald-500 text-white font-bold rounded-2xl shadow-lg transition active:scale-98">
              Đăng Nhập Quản Trị
            </button>
          </form>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs text-stone-500 hover:text-red-700 font-medium transition">
              ← Quay lại trang người dùng
            </Link>
          </div>
        </div>
      </main>
    );
  }

  // AUTHENTICATED ADMIN DASHBOARD
  return (
    <main className="min-h-screen bg-stone-100 text-stone-900 py-8 px-4 sm:px-8">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Top Navbar */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-6 border-b border-stone-300">
          <div>
            <div className="flex items-center gap-3">
              <Link href="/" className="text-stone-500 hover:text-red-700 transition">
                <ArrowLeft className="w-5 h-5" />
              </Link>
              <img src="/assets/logo.png" alt="GLOBAL SAFE" className="h-8 max-w-[140px] object-contain" />
              <h1 className="text-2xl sm:text-3xl font-black text-red-800 flex items-center gap-2">
                <span>Bảng Quản Trị Secret Santa 🎅</span>
              </h1>
            </div>
            <p className="text-xs text-stone-500 mt-1 font-medium">Quản lý danh sách thành viên, chạy thuật toán ghép cặp và theo dõi tiến độ</p>
          </div>

          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold ${isMongo ? "bg-emerald-100 border border-emerald-300 text-emerald-800" : "bg-blue-100 border border-blue-300 text-blue-800"}`}>
              <Database className="w-3.5 h-3.5" />
              {isMongo ? "MongoDB Connected" : "Local Storage Mode"}
            </span>

            <button
              onClick={async () => {
                sessionStorage.removeItem("admin_token");
                tokenRef.current = "";
                setToken("");
                setIsAuthenticated(false);
                await fetch("/api/admin/auth", { method: "DELETE", credentials: "include" }).catch(() => {});
              }}
              className="text-xs py-1.5 px-3 bg-stone-200 hover:bg-stone-300 text-stone-700 rounded-xl font-bold transition cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Toast / Notification Banner */}
        {message && (
          <div className={`fixed inset-x-4 bottom-4 z-50 flex items-center justify-between gap-4 rounded-2xl border p-4 shadow-lg sm:left-auto sm:right-6 sm:max-w-md ${message.type === "success" ? "bg-emerald-950 border-emerald-500 text-emerald-200" : "bg-red-950 border-red-500 text-red-200"}`}>
            <div role={message.type === "error" ? "alert" : "status"} className="flex items-center gap-2 text-sm font-semibold">
              {message.type === "success" ? <CheckCircle2 className="w-5 h-5 text-emerald-400" /> : <AlertCircle className="w-5 h-5 text-red-400" />}
              <span>{message.text}</span>
            </div>
            <button onClick={() => setMessage(null)} className="text-xs underline hover:opacity-80">
              Đóng
            </button>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm">
            <span className="text-xs text-stone-500 uppercase tracking-wider font-bold block mb-1">Tổng Thành Viên</span>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-black text-stone-900">{stats.totalUsers || 0}</span>
              <Users className="w-6 h-6 text-red-600" />
            </div>
          </div>

          <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm">
            <span className="text-xs text-stone-500 uppercase tracking-wider font-bold block mb-1">Trạng Thái Ghép Cặp</span>
            <div className="flex items-center justify-between">
              <span className={`text-xl font-bold ${stats.totalMatched > 0 ? "text-emerald-700" : "text-amber-600"}`}>{stats.totalMatched > 0 ? `Đã Ghép (${stats.totalMatched})` : "Chưa Ghép"}</span>
              <Shuffle className="w-6 h-6 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm">
            <span className="text-xs text-stone-500 uppercase tracking-wider font-bold block mb-1">Đã Mở Xem Thẻ Quà</span>
            <div className="flex items-center justify-between">
              <span className="text-3xl font-black text-emerald-700">
                {stats.viewedCount || 0} / {stats.totalUsers || 0}
              </span>
              <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            </div>
          </div>

          <div className="bg-white border border-stone-200 p-5 rounded-2xl shadow-sm">
            <span className="text-xs text-stone-500 uppercase tracking-wider font-bold block mb-1">Phòng Ban Tham Gia</span>
            <div className="flex items-center justify-between">
              <span className="text-2xl font-bold text-red-700">{Array.from(new Set(users.map((u) => u.department))).length} Phòng</span>
              <Sparkles className="w-6 h-6 text-amber-500" />
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="bg-white border border-stone-200 p-6 rounded-3xl shadow-sm space-y-4">
          <h2 className="text-base font-bold text-red-800 uppercase tracking-wider">Thao Tác Điều Hành</h2>

          <div className="flex flex-wrap gap-3">
            {/* Run Match */}
            <button
              onClick={handleRunMatch}
              disabled={isLoading || users.length < 2}
              className="py-3 px-5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold rounded-2xl transition flex items-center gap-2 shadow-md shadow-red-600/20 active:scale-95 disabled:opacity-50"
            >
              <Shuffle className="w-4 h-4" />
              <span>Chạy Thuật Toán Ghép Cặp (Auto Match)</span>
            </button>

            {/* Seed Demo Data */}
            <button onClick={handleSeedMock} disabled={isLoading} className="py-3 px-4 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-2xl transition flex items-center gap-2 active:scale-95 disabled:opacity-50 shadow-sm">
              <Sparkles className="w-4 h-4 text-yellow-200" />
              <span>Nạp Data Demo Mẫu (6 người)</span>
            </button>

            {/* Reset Match */}
            {matches.length > 0 && (
              <button onClick={handleResetMatch} disabled={isLoading} className="py-3 px-4 bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-800 font-semibold rounded-2xl transition flex items-center gap-2">
                <RefreshCw className="w-4 h-4" />
                <span>Hủy Kết Quả Ghép Cặp</span>
              </button>
            )}

            {/* Export Excel */}
            <button onClick={handleExportExcel} disabled={users.length === 0} className="py-3 px-4 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-800 font-semibold rounded-2xl transition flex items-center gap-2">
              <Download className="w-4 h-4 text-emerald-600" />
              <span>Xuất File Excel Kết Quả</span>
            </button>

            {/* Download Template */}
            <button onClick={handleDownloadTemplate} className="py-3 px-4 bg-stone-100 hover:bg-stone-200 border border-stone-300 text-stone-700 font-semibold rounded-2xl transition flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-blue-600" />
              <span>Tải File Mẫu Excel</span>
            </button>

            {/* Hidden file input for Import */}
            <input type="file" ref={fileInputRef} accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />

            {/* Import Button */}
            <button onClick={() => fileInputRef.current?.click()} disabled={isLoading} className="py-3 px-4 bg-blue-600 hover:bg-blue-500 text-white font-semibold rounded-2xl transition flex items-center gap-2 shadow-sm">
              <Upload className="w-4 h-4" />
              <span>Import File Excel / CSV</span>
            </button>

            {/* Clear All Data */}
            <button onClick={handleClearAll} disabled={isLoading || users.length === 0} className="py-3 px-4 bg-red-50 hover:bg-red-100 border border-red-300 text-red-700 font-semibold rounded-2xl transition flex items-center gap-2 ml-auto">
              <Trash2 className="w-4 h-4" />
              <span>Xóa Hết Dữ Liệu</span>
            </button>
          </div>
        </div>

        {/* Master Table of Members */}
        <div className="bg-white border border-stone-200 rounded-3xl overflow-hidden shadow-sm">
          <div className="p-6 border-b border-stone-200 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-stone-900 flex items-center gap-2">
                <Users className="w-5 h-5 text-red-600" />
                <span>Danh Sách Thành Viên & Cặp Secret Santa ({users.length})</span>
              </h2>
              <p className="text-xs text-stone-500 mt-0.5">Chỉ có Ban Tổ Chức mới xem được sơ đồ ghép cặp này</p>
            </div>
            <button onClick={() => fetchDashboard()} disabled={isLoading} className="p-2 bg-stone-100 hover:bg-stone-200 text-stone-700 rounded-xl transition" title="Làm mới">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {users.length === 0 ? (
            <div className="py-16 text-center text-stone-400">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-base font-semibold text-stone-600">Chưa có thành viên nào trong danh sách!</p>
              <p className="text-xs mt-1">
                Bấm <strong>&quot;Nạp Data Demo Mẫu&quot;</strong> hoặc <strong>&quot;Import File Excel&quot;</strong> để bắt đầu.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-stone-50 text-stone-600 uppercase tracking-wider text-[11px] border-b border-stone-200">
                  <tr>
                    <th className="py-3.5 px-4">STT</th>
                    <th className="py-3.5 px-4">Thành Viên</th>
                    <th className="py-3.5 px-4">4 Số Cuối ĐT</th>
                    <th className="py-3.5 px-4">Phòng Ban</th>
                    <th className="py-3.5 px-4">Trạng Thái Xem</th>
                    <th className="py-3.5 px-4">Sẽ Tặng Quà Cho</th>
                    <th className="py-3.5 px-4">Santa Của Người Này</th>
                    <th className="py-3.5 px-4">3 Gợi Ý Hint Đã Khóa</th>
                    <th className="py-3.5 px-4">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {users.map((u, idx) => {
                    const matchAsSanta = matches.find((m) => m.santaEmail.toLowerCase().trim() === u.email.toLowerCase().trim());
                    const matchAsRecipient = matches.find((m) => m.recipientEmail.toLowerCase().trim() === u.email.toLowerCase().trim());

                    return (
                      <tr key={u.id} className="hover:bg-stone-50 transition">
                        <td className="py-3 px-4 font-mono text-stone-500">{idx + 1}</td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full overflow-hidden bg-stone-200 shrink-0">
                              {u.avatar ? <img src={u.avatar} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center font-bold text-xs text-stone-600 bg-red-100">{u.name.charAt(0)}</div>}
                            </div>
                            <div>
                              <div className="font-bold text-stone-900">{u.name}</div>
                              <div className="text-stone-500 text-xs">{u.email}</div>
                              <div className="text-stone-600 text-xs">{surveySubmitted(u, surveyQuestions) ? "Đã gửi khảo sát" : "Chưa gửi đủ khảo sát"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 font-mono text-red-600 font-bold">{u.phoneLast4}</td>
                        <td className="py-3 px-4">
                          <span className="px-2.5 py-1 bg-emerald-50 border border-emerald-300 rounded-lg text-xs font-bold text-emerald-800">{u.department}</span>
                        </td>
                        <td className="py-3 px-4">
                          {u.hasViewed ? (
                            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-xs">
                              <CheckCircle2 className="w-3.5 h-3.5" /> Đã mở xem
                            </span>
                          ) : (
                            <span className="text-stone-400 text-xs font-medium">Chưa mở</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {matchAsSanta ? (
                            <div>
                              <div className="font-bold text-red-700">{matchAsSanta.recipientName}</div>
                              <div className="text-xs text-stone-500">Phòng {matchAsSanta.recipientDepartment}</div>
                            </div>
                          ) : (
                            <span className="text-stone-400 italic text-xs">Chưa ghép</span>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          {matchAsRecipient ? (
                            <div>
                              <div className="font-bold text-emerald-700">{matchAsRecipient.santaName}</div>
                              <div className="text-xs text-stone-500">Phòng {matchAsRecipient.santaDepartment}</div>
                            </div>
                          ) : (
                            <span className="text-stone-400 italic text-xs">Chưa ghép</span>
                          )}
                        </td>
                        <td className="py-3 px-4 max-w-xs">
                          {matchAsRecipient && matchAsRecipient.hints.length > 0 ? (
                            <ul className="text-[11px] text-stone-700 list-disc list-inside space-y-0.5">
                              {matchAsRecipient.hints.map((h, hIdx) => (
                                <li key={hIdx} className="truncate" title={h}>
                                  {h}
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <span className="text-stone-400 italic text-xs">—</span>
                          )}
                          {matchAsRecipient && (
                            <button type="button" disabled={isLoading} onClick={() => handleUpdateHints(matchAsRecipient)} aria-label={`Cập nhật gợi ý cho ${u.name}`} className="mt-1 min-h-10 rounded-lg px-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:opacity-50">
                              {updatingHintsId === matchAsRecipient.id ? "Đang cập nhật…" : "Cập nhật gợi ý"}
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex flex-wrap items-center gap-x-2">
                            <button type="button" disabled={!u.questions.length} onClick={() => {
                              setSurveyUser(u);
                              surveyDialogRef.current?.showModal();
                            }} aria-label={`Xem khảo sát của ${u.name}`} className="min-h-10 whitespace-nowrap rounded-lg px-2 text-xs font-bold text-emerald-800 hover:bg-emerald-50 disabled:text-stone-400 disabled:hover:bg-transparent">
                              Xem khảo sát
                            </button>
                            <button type="button" disabled={isLoading} onClick={() => {
                              setEditUser(u);
                              setEditError("");
                              editDialogRef.current?.showModal();
                            }} aria-label={`Sửa hồ sơ của ${u.name}`} className="min-h-10 rounded-lg px-2 text-xs font-bold text-stone-800 hover:bg-stone-100 disabled:opacity-50">
                              Sửa
                            </button>
                            <button type="button" disabled={isLoading} onClick={() => handleDeleteUser(u, Boolean(matchAsSanta || matchAsRecipient))} aria-label={`Xóa ${u.name}`} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50">
                              <Trash2 aria-hidden="true" className="size-4" /> Xóa
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Settings Box */}
        <div className="bg-white border border-stone-200 p-6 rounded-3xl shadow-sm space-y-6">
          <h2 className="text-base font-bold text-red-800 uppercase tracking-wider">Cài Đặt Thể Lệ & Mốc Thời Gian</h2>

          <fieldset disabled={isSavingSettings} className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-bold text-stone-700 mb-2">Nội Dung Thể Lệ / Luật Chơi (Hỗ trợ Markdown)</label>
              <textarea rows={8} value={rulesDraft} onChange={(e) => setRulesDraft(e.target.value)} className="w-full p-4 bg-stone-50 border border-stone-300 rounded-2xl text-xs text-stone-800 outline-none focus:border-red-500 font-mono shadow-inner" />
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">Tên Công Ty (Hiển thị góc trái thanh Menu)</label>
                <input type="text" placeholder="Tên công ty..." value={companyNameDraft} onChange={(e) => setCompanyNameDraft(e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 outline-none focus:border-red-500 font-medium" />
              </div>

              <div>
                <label className="block text-xs font-bold text-stone-700 mb-2">Link Ảnh Logo Công Ty (Để trống sẽ dùng Badge mặc định)</label>
                <input type="text" placeholder="https://... hoặc /logo.png" value={companyLogoDraft} onChange={(e) => setCompanyLogoDraft(e.target.value)} className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 outline-none focus:border-red-500 font-medium" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-2">
                    Ngày Mở Cổng Bóc Quà (Countdown 1)
                  </label>
                  <input
                    type="datetime-local"
                    value={revealDateDraft}
                    onChange={(e) => setRevealDateDraft(e.target.value)}
                    className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 outline-none focus:border-red-500 font-medium"
                  />
                  <span className="text-[11px] text-stone-500 mt-1 block">
                    Đồng hồ đếm ngược tới giờ bắt đầu bóc Santa
                  </span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-stone-700 mb-2">
                    Ngày Diễn Ra Đêm Tiệc (Countdown 2)
                  </label>
                  <input
                    type="datetime-local"
                    value={eventDateDraft}
                    onChange={(e) => setEventDateDraft(e.target.value)}
                    className="w-full p-3 bg-stone-50 border border-stone-300 rounded-xl text-xs text-stone-900 outline-none focus:border-emerald-600 font-medium"
                  />
                  <span className="text-[11px] text-stone-500 mt-1 block">
                    Qua ngày mở cổng, đồng hồ tự đếm tiếp đến Đêm Tiệc
                  </span>
                </div>
              </div>

              <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs text-stone-700 space-y-2">
                <div className="font-bold text-red-800 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-amber-500" /> Ghi nhớ lịch trình của team:
                </div>
                <div>
                  • <strong>24/11 - 25/11:</strong> Linh, Bảo, Nhi thu thập dữ liệu profile và 10 câu hỏi.
                </div>
                <div>
                  • <strong>26/11:</strong> Import file Excel vào Admin và bấm Chạy thuật toán ghép cặp.
                </div>
                <div>
                  • <strong>27/11:</strong> Mở link web cho toàn công ty vào bóc thẻ Santa!
                </div>
              </div>

              <div className="grid gap-3">
                <label className="grid gap-1 font-semibold text-stone-800">Hạn chốt khảo sát (giờ Việt Nam)
                  <input type="datetime-local" value={surveyDeadlineDraft} onChange={(e) => setSurveyDeadlineDraft(e.target.value)} className="rounded-xl border border-stone-300 p-2" />
                </label>
                <p className="text-sm text-stone-600">Để trống để tắt khảo sát. Hạn chốt phải trước giờ mở cổng.</p>
                <label className="grid gap-1 font-semibold text-stone-800">Câu hỏi khảo sát (mỗi dòng một câu)
                  <textarea rows={8} value={surveyQuestionsDraft} onChange={(e) => setSurveyQuestionsDraft(e.target.value)} className="rounded-xl border border-stone-300 p-2" />
                </label>
                <p className="text-sm text-stone-600">Sửa nội dung câu hỏi sẽ yêu cầu thành viên trả lời lại câu đó. Nên chốt bộ câu hỏi trước khi gửi link khảo sát.</p>
              </div>
              <button onClick={handleSaveSettings} disabled={isLoading || isSavingSettings} aria-busy={isSavingSettings} className="py-3 px-6 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl transition flex items-center gap-2 shadow-sm disabled:opacity-60">
                {isSavingSettings ? <RefreshCw aria-hidden="true" className="w-4 h-4 motion-safe:animate-spin" /> : <Save aria-hidden="true" className="w-4 h-4" />}
                <span>{isSavingSettings ? "Đang lưu…" : "Lưu Thay Đổi Cài Đặt"}</span>
              </button>
            </div>
          </fieldset>
        </div>
      </div>
      <dialog ref={editDialogRef} onClose={() => setEditUser(null)} onCancel={(event) => { if (isSavingUser) event.preventDefault(); }} aria-labelledby="edit-user-title" className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-5 text-stone-900 backdrop:bg-stone-950/60">
        <h2 id="edit-user-title" className="text-lg font-bold">Sửa hồ sơ thành viên</h2>
        <p className="mt-1 break-all text-sm text-stone-600">{editUser?.email}</p>
        {editUser && (
          <form onSubmit={handleSaveUser} className="mt-4 grid gap-4">
            <fieldset disabled={isSavingUser} className="grid gap-3">
              <label className="grid gap-1 text-sm font-semibold">Họ tên
                <input name="name" defaultValue={editUser.name} required maxLength={120} className="rounded-xl border border-stone-300 p-2 font-normal" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Phòng ban
                <input name="department" defaultValue={editUser.department} required maxLength={120} className="rounded-xl border border-stone-300 p-2 font-normal" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">4 số cuối điện thoại
                <input name="phoneLast4" defaultValue={editUser.phoneLast4} required inputMode="numeric" pattern="[0-9]{4}" maxLength={4} className="rounded-xl border border-stone-300 p-2 font-normal" />
              </label>
              <label className="grid gap-1 text-sm font-semibold">Đường dẫn ảnh
                <input name="avatar" defaultValue={editUser.avatar} placeholder="/avatars/ten.jpg" maxLength={2048} aria-describedby="edit-avatar-help" className="rounded-xl border border-stone-300 p-2 font-normal" />
                <span id="edit-avatar-help" className="font-normal text-stone-600">Dùng ảnh trong <code>/avatars/</code> hoặc URL HTTPS. Để trống để bỏ ảnh.</span>
              </label>
            </fieldset>
            {editError && <p role="alert" className="text-sm font-semibold text-red-700">{editError}</p>}
            <div className="flex justify-end gap-2">
              <button type="button" disabled={isSavingUser} onClick={() => editDialogRef.current?.close()} className="rounded-xl bg-stone-100 px-4 py-2 text-sm font-semibold disabled:opacity-50">Hủy</button>
              <button type="submit" disabled={isSavingUser} className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">{isSavingUser ? "Đang lưu…" : "Lưu thay đổi"}</button>
            </div>
          </form>
        )}
      </dialog>
      <dialog ref={surveyDialogRef} onClose={() => setSurveyUser(null)} aria-labelledby="survey-dialog-title" className="fixed inset-0 m-auto max-h-[85dvh] w-[calc(100%_-_2rem)] max-w-xl overflow-y-auto rounded-2xl bg-white p-0 text-stone-900 backdrop:bg-stone-950/60">
        <div className="sticky top-0 flex items-start justify-between gap-4 border-b border-stone-200 bg-white p-5">
          <div>
            <h2 id="survey-dialog-title" className="text-lg font-bold">Khảo sát · {surveyUser?.name}</h2>
            <p className="mt-1 text-sm text-stone-600">
              {surveyUser?.surveySubmittedAt ? `Gửi gần nhất: ${new Date(surveyUser.surveySubmittedAt).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} (giờ Việt Nam)` : "Chưa có thời điểm gửi qua biểu mẫu."}
            </p>
          </div>
          <form method="dialog">
            <button className="rounded-lg bg-stone-100 px-3 py-2 text-sm font-semibold hover:bg-stone-200">Đóng</button>
          </form>
        </div>
        <ol className="list-decimal space-y-4 py-5 pr-5 pl-10">
          {surveyUser?.questions.map(({ question, answer }, i) => (
            <li key={i} className="wrap-break-word">
              <p className="font-semibold">{question}</p>
              <p className="mt-1 whitespace-pre-wrap text-stone-700">{answer || "Chưa trả lời"}</p>
            </li>
          ))}
        </ol>
      </dialog>
    </main>
  );
}
