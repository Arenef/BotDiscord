import { db } from './database';

export function seedInitialData(): void {
  const habitCount = db.prepare('SELECT COUNT(*) as count FROM habits').get() as { count: number };
  if (habitCount.count === 0) {
    const insertHabit = db.prepare(
      'INSERT INTO habits (name, time_hhmm, message, is_active) VALUES (?, ?, ?, 1)'
    );
    const defaultHabits = [
      ['morning_brief', '09:00', '☀️ Chào buổi sáng Bảo Khang! Đã 9h rồi, nhớ uống trà đường sáng và xem lịch hôm nay nhé.'],
      ['tea_noon', '12:00', '🍵 Trưa rồi! Nghỉ ngơi chút cho đỡ buồn ngủ và uống trà đường trưa nhé.'],
      ['laundry', '21:00', '🧺 Đến giờ tắm và giặt đồ (15 phút) rồi nè!'],
      ['sleep', '22:45', '🌙 Sắp 23:00 rồi, chuẩn bị tắt máy đi ngủ đúng giờ nhé!'],
    ];
    for (const [name, time, msg] of defaultHabits) {
      insertHabit.run(name, time, msg);
    }
  }

  const deadlineCount = db.prepare('SELECT COUNT(*) as count FROM deadlines').get() as { count: number };
  if (deadlineCount.count === 0) {
    const insertDeadline = db.prepare(
      'INSERT INTO deadlines (title, subject, due_date, is_done) VALUES (?, ?, ?, 0)'
    );
    const defaultDeadlines = [
      ['Bài tập tuần 6', 'Xử lí ảnh số', '2026-12-30'],
      ['Bài tập tuần 7', 'Xử lí ảnh số', '2027-01-06'],
      ['Viết báo cáo, chỉnh website, làm slide, học code project', 'Lập trình web', '2027-01-06'],
      ['Báo cáo cuối kỳ', 'Xử lí ảnh số', '2027-01-11'],
    ];
    for (const [title, subject, due] of defaultDeadlines) {
      insertDeadline.run(title, subject, due);
    }
  }
}
