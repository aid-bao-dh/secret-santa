import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import * as XLSX from "xlsx";

const sourceExcel = "/Users/macbook/Downloads/DS nhân viên.xlsx";
const avatarsDir = "/Users/macbook/Documents/SecretSanta/public/avatars";
const backupDir = "/Users/macbook/Documents/SecretSanta/public/avatars_backup";
const outputExcelProj = "/Users/macbook/Documents/SecretSanta/data/DS_Nhan_Vien_Da_Map_Anh.xlsx";
const outputExcelDownloads = "/Users/macbook/Downloads/DS_Nhan_Vien_Da_Map_Anh.xlsx";

function normalizeName(str: string): string {
  if (!str) return "";
  return str
    .normalize("NFC")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function toSlug(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// 1. Ensure backup directory exists and backup original files
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

const originalFiles = fs.readdirSync(avatarsDir).filter(f => !f.startsWith(".") && /\.(jpe?g|png)$/i.test(f) && !f.includes("-"));

console.log(`Backing up ${originalFiles.length} original avatars to ${backupDir}...`);
for (const file of originalFiles) {
  const src = path.join(avatarsDir, file);
  const dest = path.join(backupDir, file);
  if (!fs.existsSync(dest)) {
    fs.copyFileSync(src, dest);
  }
}

// Create map of normalized name -> original file path in backup
const fileMap = new Map<string, string>();
for (const file of originalFiles) {
  const ext = path.extname(file);
  const base = path.basename(file, ext);
  fileMap.set(normalizeName(base), path.join(backupDir, file));
}

// 2. Read source Excel
const wb = XLSX.readFile(sourceExcel);
const sheet = wb.Sheets[wb.SheetNames[0]];
const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "" });

console.log(`Processing ${rows.length} employees from Excel...`);

const mappedRows: Record<string, string | number>[] = [];
const missingAvatars: string[] = [];
let optimizedCount = 0;

rows.forEach((row, idx) => {
  const stt = idx + 1;
  const name = String(row["Họ tên"] || row["Họ và Tên"] || row["Tên"] || "").trim();
  const email = String(row["Email"] || "").trim().toLowerCase();
  const rawPhone = String(row["Điện thoại"] || "").replace(/\D/g, "");
  const phoneLast4 = rawPhone.slice(-4).padStart(4, "0");
  const dept = String(row["Phòng ban"] || "Chung").trim();
  const slug = toSlug(name);

  const norm = normalizeName(name);
  let avatarPath = "";

  if (fileMap.has(norm)) {
    const origPath = fileMap.get(norm)!;
    const destName = `${slug}.jpg`;
    const destPath = path.join(avatarsDir, destName);

    // Optimize with sips: max dimension 400px, quality 80%
    try {
      execSync(`sips -Z 400 -s formatOptions 80 "${origPath}" --out "${destPath}"`, { stdio: "ignore" });
      avatarPath = `/avatars/${destName}`;
      optimizedCount++;
    } catch (err) {
      console.error(`Failed to optimize ${origPath}:`, err);
      // Fallback copy
      fs.copyFileSync(origPath, destPath);
      avatarPath = `/avatars/${destName}`;
    }
  } else {
    missingAvatars.push(`${stt}. ${name} (${dept})`);
  }

  mappedRows.push({
    "STT": stt,
    "Họ và Tên": name,
    "Email Công Ty": email,
    "4 Số Cuối ĐT": phoneLast4,
    "Phòng Ban": dept,
    "Link Ảnh Avatar": avatarPath,
    "Đôi Nét Bản Thân": "",
    "Câu 1: Món ăn yêu thích nhất": "",
    "Câu 2: Đồ uống chân ái khi làm việc": "",
    "Câu 3: Màu sắc yêu thích": "",
    "Câu 4: Đi làm bằng phương tiện gì": "",
    "Câu 5: Cung hoàng đạo": "",
    "Câu 6: Câu cửa miệng khi deadline dí": "",
    "Câu 7: Thể loại phim hay xem": "",
    "Câu 8: Ca sĩ / Ban nhạc hay nghe": "",
    "Câu 9: Một điều ít ai biết về bạn": "",
    "Câu 10: Ước muốn lớn nhất mùa Noel": "",
  });
});

console.log(`\nSuccessfully mapped & optimized: ${optimizedCount}/${rows.length} avatars`);
if (missingAvatars.length > 0) {
  console.log(`Missing avatars for ${missingAvatars.length} employees:`);
  missingAvatars.forEach(m => console.log(` - ${m}`));
}

// 3. Write new Excel workbook
const TEMPLATE_COL_WIDTHS = [
  { wch: 6 },  // STT
  { wch: 26 }, // Họ và Tên
  { wch: 32 }, // Email Công Ty
  { wch: 14 }, // 4 Số Cuối ĐT
  { wch: 22 }, // Phòng Ban
  { wch: 36 }, // Link Ảnh Avatar
  { wch: 36 }, // Đôi Nét Bản Thân
  { wch: 30 }, // Câu 1
  { wch: 32 }, // Câu 2
  { wch: 26 }, // Câu 3
  { wch: 30 }, // Câu 4
  { wch: 20 }, // Câu 5
  { wch: 32 }, // Câu 6
  { wch: 26 }, // Câu 7
  { wch: 28 }, // Câu 8
  { wch: 30 }, // Câu 9
  { wch: 32 }, // Câu 10
];

const newWb = XLSX.utils.book_new();
const newWs = XLSX.utils.json_to_sheet(mappedRows);
newWs["!cols"] = TEMPLATE_COL_WIDTHS;
newWs["!autofilter"] = { ref: `A1:Q${mappedRows.length + 1}` };

// Format phone column cells as strings so leading zeroes stay preserved
for (let i = 0; i < mappedRows.length; i++) {
  const cellRef = `D${i + 2}`;
  if (newWs[cellRef]) {
    newWs[cellRef].t = "s";
  }
}

XLSX.utils.book_append_sheet(newWb, newWs, "Danh_Sach_Thanh_Vien");

// Write guide sheet
const guideRows = [
  {
    "Cột / Mục": "Quy tắc chung",
    "Bắt buộc": "Quan trọng",
    "Lưu ý": "Danh sách này đã được hệ thống tự động ánh xạ với 52 ảnh trong thư mục public/avatars và nén siêu nhẹ (~30KB/ảnh).",
  },
  {
    "Cột / Mục": "Họ và Tên",
    "Bắt buộc": "Bắt buộc",
    "Lưu ý": "Họ tên đầy đủ của nhân sự.",
  },
  {
    "Cột / Mục": "Email Công Ty",
    "Bắt buộc": "Bắt buộc",
    "Lưu ý": "Dùng để đăng nhập nhận quà.",
  },
  {
    "Cột / Mục": "4 Số Cuối ĐT",
    "Bắt buộc": "Bắt buộc",
    "Lưu ý": "Dùng làm mật mã đăng nhập bảo mật.",
  },
  {
    "Cột / Mục": "Link Ảnh Avatar",
    "Bắt buộc": "Khuyến khích",
    "Lưu ý": "Đường dẫn nội bộ /avatars/<slug>.jpg. Nhân sự nào chưa có ảnh (PHAN MINH HUNG, TRẦN THỊ HẢI DUYÊN) có thể bổ sung sau.",
  },
  {
    "Cột / Mục": "Câu 1 -> Câu 10",
    "Bắt buộc": "Tùy chọn",
    "Lưu ý": "Chưa có câu hỏi thì hệ thống tự dùng gợi ý mặc định (rất hào phóng, thích bất ngờ, chúc Giáng sinh an lành). Có thể điền thêm bất cứ lúc nào.",
  },
];
const guideWs = XLSX.utils.json_to_sheet(guideRows);
guideWs["!cols"] = [{ wch: 24 }, { wch: 14 }, { wch: 80 }];
XLSX.utils.book_append_sheet(newWb, guideWs, "Huong_Dan");

// Ensure data dir exists
const dataDir = path.dirname(outputExcelProj);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

XLSX.writeFile(newWb, outputExcelProj);
console.log(`Saved project Excel to: ${outputExcelProj}`);

XLSX.writeFile(newWb, outputExcelDownloads);
console.log(`Saved downloads Excel to: ${outputExcelDownloads}`);
