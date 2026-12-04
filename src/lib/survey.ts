import type { ISettings, IUser } from "./types";

export const DEFAULT_SURVEY_QUESTIONS = [
  "Món ăn yêu thích nhất",
  "Đồ uống chân ái khi làm việc",
  "Màu sắc yêu thích",
  "Cung hoàng đạo",
  "Câu cửa miệng khi deadline dí",
  "Thể loại phim hay xem",
  "Ca sĩ / Ban nhạc hay nghe",
  "Một điều ít ai biết về bạn",
  "Bạn thích ăn cay hay ăn ngọt?",
  "Cà phê hay trà sữa?",
  "Tên bạn có bao nhiêu chữ cái?",
  "Bạn sinh vào tháng mấy?",
  "Điều ước vào ngày giáng sinh của bạn là?",
  "Một địa điểm bạn mong công ty sẽ tổ chức team building",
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
