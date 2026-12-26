import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { db, getTodayDateStr } from '../db/database';

export const data = new SlashCommandBuilder()
  .setName('today')
  .setDescription('Xem tổng hợp deadline sắp tới và lịch thói quen hôm nay');

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const today = getTodayDateStr();

  const deadlines = db
    .prepare('SELECT id, title, subject, due_date FROM deadlines WHERE is_done = 0 ORDER BY due_date ASC LIMIT 5')
    .all() as { id: number; title: string; subject: string; due_date: string }[];

  const habits = db
    .prepare('SELECT name, time_hhmm, skip_date FROM habits WHERE is_active = 1 ORDER BY time_hhmm ASC')
    .all() as { name: string; time_hhmm: string; skip_date: string | null }[];

  const deadlineText =
    deadlines.length > 0
      ? deadlines.map((d) => `- **[#${d.id}] ${d.subject}**: ${d.title} (Hạn: \`${d.due_date}\`)`).join('\n')
      : 'Không có deadline nào đang chờ!';

  const habitText =
    habits.length > 0
      ? habits
          .map((h) => {
            const skipped = h.skip_date === today ? ' *(đã skip hôm nay)*' : '';
            return `- \`${h.time_hhmm}\` — **${h.name}**${skipped}`;
          })
          .join('\n')
      : 'Chưa có lịch thói quen nào đang bật.';

  await interaction.reply({
    content: `📅 **Lịch trình hôm nay (${today})**\n\n**📌 Deadline sắp tới:**\n${deadlineText}\n\n**⏰ Nhắc nhở thói quen:**\n${habitText}`,
  });
}
