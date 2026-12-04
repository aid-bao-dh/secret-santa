import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import ts from "typescript";
import XLSX from "xlsx";

const source = readFileSync(new URL("../src/lib/excelHelper.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2017 },
});
let bytes;
const exports = {};
runInNewContext(outputText, {
  exports,
  require(name) {
    assert.equal(name, "xlsx");
    return { ...XLSX, writeFile: (workbook) => { bytes = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" }); } };
  },
});

exports.exportMasterExcel([
  { name: "An", email: "an@example.test", department: "A", surveySubmittedAt: "2026-12-04T01:02:03Z",
    questions: [{ question: "Câu hiện tại", answer: "=1+1" }, { question: "Câu đã bỏ", answer: "Trà" }] },
  { name: "Bình", email: "binh@example.test", department: "B", questions: [] },
], [], "Test", ["Câu hiện tại", "Câu chưa có câu trả lời"]);

const workbook = XLSX.read(bytes);
assert.deepEqual(workbook.SheetNames, ["Ket_Qua_Secret_Santa", "Diem_Danh_Dem_Tiec", "Bao_Cao_Thong_Ke", "Khao_Sat"]);
const sheet = workbook.Sheets.Khao_Sat;
const rows = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: "" });
assert.deepEqual(rows[0], ["Họ và Tên", "Email Công Ty", "Phòng Ban", "Gửi lúc (giờ Việt Nam)", "Câu hiện tại", "Câu chưa có câu trả lời", "Câu đã bỏ"]);
assert.deepEqual(rows[1].slice(4), ["=1+1", "", "Trà"]);
assert.match(rows[1][3], /08:02:03/);
assert.deepEqual(rows[2], ["Bình", "binh@example.test", "B", "", "", "", ""]);
assert.equal(sheet.E2.f, undefined);
console.log("Excel export passed: survey answers, old questions, blanks, Vietnam time, and text cells.");
