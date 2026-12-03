import type { ISettings, IUser } from "./types";

export const DEFAULT_SURVEY_QUESTIONS = [
  "Món ăn yêu thích nhất", "Đồ uống chân ái khi làm việc", "Màu sắc yêu thích",
  "Đi làm bằng phương tiện gì", "Cung hoàng đạo", "Câu cửa miệng khi deadline dí",
  "Thể loại phim hay xem", "Ca sĩ / Ban nhạc hay nghe", "Một điều ít ai biết về bạn",
  "Ước muốn lớn nhất mùa Noel",
];

export function vietnamTime(value = "") {
  return Date.parse(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2})?$/.test(value) ? `${value}+07:00` : value);
}

export function revealIsOpen(date: string, now = Date.now()) {
  return now >= vietnamTime(date);
}

export function surveyClosedMessage(settings: ISettings, now = Date.now()) {
  const deadline = vietnamTime(settings.surveyDeadline);
  if (!Number.isFinite(deadline)) return "Ban tổ chức chưa bật khảo sát.";
  if (!Number.isFinite(vietnamTime(settings.revealDate))) return "Khảo sát chưa có lịch mở cổng hợp lệ.";
  if (now >= deadline || revealIsOpen(settings.revealDate, now)) return "Đã hết hạn gửi câu trả lời khảo sát.";
  return null;
}

export function surveyIsOpen(settings: ISettings, now = Date.now()) {
  return surveyClosedMessage(settings, now) === null;
}

export function surveySubmitted(user: IUser, questions: string[]) {
  return !!user.surveySubmittedAt && questions.length > 0 && questions.every(
    (question) => user.questions.some((item) => item.question === question && item.answer.trim())
  );
}
