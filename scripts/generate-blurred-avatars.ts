import fs from "fs";
import path from "path";
import * as XLSX from "xlsx";
import { ensureMysteryAvatar } from "../src/lib/avatarBlur";

async function main() {
  const excelPath = path.join(process.cwd(), "data", "DS_Nhan_Vien_Da_Map_Anh.xlsx");
  if (!fs.existsSync(excelPath)) {
    console.error("Excel file not found:", excelPath);
    return;
  }

  const wb = XLSX.readFile(excelPath);
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]], { defval: "" });

  console.log(`Processing mystery avatars for ${rows.length} employees...`);
  let count = 0;

  for (const row of rows) {
    const email = String(row["Email Công Ty"] || row["Email"] || "").trim().toLowerCase();
    const avatar = String(row["Link Ảnh Avatar"] || "").trim();
    if (email && avatar) {
      const blurred = await ensureMysteryAvatar(email, avatar);
      if (blurred) {
        count++;
      }
    }
  }

  console.log(`Successfully generated ${count} anonymous mystery blurred avatars!`);
}

main();
