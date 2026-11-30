"use client";

import { Gift, ShieldCheck, HeartHandshake, AlertTriangle } from "lucide-react";

interface RulesSectionProps {
  customRules?: string;
  className?: string;
}

function parseInlineMarkdown(text: string) {
  const tokens = text.split(/(\*\*.*?\*\*|\*[^*]+?\*)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith("**") && token.endsWith("**")) {
      return (
        <strong key={idx} className="font-extrabold text-stone-900">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith("*") && token.endsWith("*")) {
      return (
        <em key={idx} className="italic text-stone-800 font-medium">
          {token.slice(1, -1)}
        </em>
      );
    }
    return token;
  });
}

function renderFormattedRules(raw: string) {
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  let headerText: string | null = null;
  const items: { num?: string; content: string }[] = [];

  for (const line of lines) {
    if (line.startsWith("#")) {
      headerText = line.replace(/^#+\s*/, "");
      continue;
    }

    const listMatch = line.match(/^(\d+)[\.\)]\s+(.*)/);
    if (listMatch) {
      items.push({ num: listMatch[1], content: listMatch[2] });
    } else if (line.startsWith("- ") || line.startsWith("* ") || line.startsWith("• ")) {
      items.push({ content: line.replace(/^[-*•]\s*/, "") });
    } else {
      items.push({ content: line });
    }
  }

  return (
    <div className="space-y-3">
      {headerText && (
        <div className="text-center sm:text-left font-black text-red-700 text-sm sm:text-base pb-2 border-b border-red-100 flex items-center gap-2">
          <span>📜</span>
          <span>{headerText}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5">
        {items.map((item, idx) => (
          <div
            key={idx}
            className="flex items-start gap-3 p-3 sm:p-3.5 bg-stone-50/80 hover:bg-stone-100/80 border border-stone-200/90 rounded-2xl transition shadow-xs"
          >
            {item.num ? (
              <span className="w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-gradient-to-br from-red-600 to-rose-700 text-white flex items-center justify-center font-black text-xs shrink-0 shadow-xs mt-0.5">
                {item.num}
              </span>
            ) : (
              <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-2 ml-1" />
            )}
            <div className="text-xs sm:text-sm text-stone-700 leading-relaxed flex-1">
              {parseInlineMarkdown(item.content)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function RulesSection({ customRules, className = "" }: RulesSectionProps) {
  return (
    <section className={`w-full ${className}`}>
      <div className="bg-white border-2 border-emerald-600/30 rounded-3xl p-6 sm:p-8 shadow-[0_15px_35px_rgba(0,0,0,0.06)] relative overflow-hidden h-full flex flex-col justify-between">
        {/* Decorative corner greenery */}
        <div className="absolute top-0 right-0 text-4xl opacity-40 pointer-events-none p-3">🎄</div>
        <div className="absolute bottom-0 left-0 text-4xl opacity-40 pointer-events-none p-3">🎁</div>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-red-100 border border-red-300 rounded-2xl text-red-600 shadow-sm">
            <Gift className="w-7 h-7 animate-bounce" />
          </div>
          <div>
            <h2 className="text-2xl sm:text-3xl font-holiday font-bold text-red-800 drop-shadow-sm">Thể Lệ Cuộc Chơi Secret Santa 🎅</h2>
            <p className="text-stone-600 text-xs sm:text-sm mt-0.5 font-sans">Những điều cần ghi nhớ để mùa trao quà ngập tràn tiếng cười và bất ngờ!</p>
          </div>
        </div>

        {customRules ? (
          renderFormattedRules(customRules)
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Rule 1 - Red */}
            <div className="group bg-red-50/60 border border-red-200 p-5 rounded-2xl hover:border-red-400 hover:-translate-y-1 hover:shadow-md transition-all duration-300 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">1</span>
                <div>
                  <h3 className="font-bold text-red-800 mb-1 flex items-center gap-1.5 text-sm sm:text-base">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" /> Bí Mật Tuyệt Đối
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">Giữ kín danh tính người bạn tặng quà và không hé lộ thân phận Santa của bạn cho đến ngày tiệc Noel công ty!</p>
                </div>
              </div>
            </div>

            {/* Rule 2 - Green */}
            <div className="group bg-emerald-50/60 border border-emerald-200 p-5 rounded-2xl hover:border-emerald-400 hover:-translate-y-1 hover:shadow-md transition-all duration-300 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">2</span>
                <div>
                  <h3 className="font-bold text-emerald-800 mb-1 flex items-center gap-1.5 text-sm sm:text-base">
                    <Gift className="w-4 h-4 text-red-600" /> Ngân Sách Quà Tặng
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    Giá trị món quà trong khoảng <strong>dưới 200.000đ</strong>. Mọi người tự do sáng tạo, chọn món quà bất ngờ và ý nghĩa dành tặng người nhận nhé!
                  </p>
                </div>
              </div>
            </div>

            {/* Rule 3 - Green */}
            <div className="group bg-emerald-50/60 border border-emerald-200 p-5 rounded-2xl hover:border-emerald-400 hover:-translate-y-1 hover:shadow-md transition-all duration-300 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6">3</span>
                <div>
                  <h3 className="font-bold text-emerald-800 mb-1 flex items-center gap-1.5 text-sm sm:text-base">
                    <HeartHandshake className="w-4 h-4 text-emerald-600" /> Khác Phòng Ban
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    Thuật toán đã tự động sắp xếp để bạn tặng quà cho đồng nghiệp <strong>khác bộ phận</strong> nhằm thắt chặt tình đoàn kết công ty!
                  </p>
                </div>
              </div>
            </div>

            {/* Rule 4 - Red */}
            <div className="group bg-red-50/60 border border-red-200 p-5 rounded-2xl hover:border-red-400 hover:-translate-y-1 hover:shadow-md transition-all duration-300 shadow-sm">
              <div className="flex items-start gap-3">
                <span className="w-8 h-8 rounded-full bg-red-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6">4</span>
                <div>
                  <h3 className="font-bold text-red-800 mb-1 flex items-center gap-1.5 text-sm sm:text-base">
                    <AlertTriangle className="w-4 h-4 text-amber-500" /> Thăm Hình Phạt
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-700 leading-relaxed">
                    Ai quên chuẩn bị quà hoặc đoán sai danh tính Santa của mình tại buổi tiệc sẽ phải quay <strong>Vòng Quay Hình Phạt</strong>! 🎉
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
