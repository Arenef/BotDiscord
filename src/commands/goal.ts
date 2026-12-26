import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { db, getTodayDateStr } from '../db/database';

export const data = new SlashCommandBuilder()
  .setName('goal')
  .setDescription('Theo dõi tiến độ mục tiêu (OOP, LeetCode, Phỏng vấn, Intern IT, Tiếng Anh)')
  .addSubcommand((sub) =>
    sub
      .setName('log')
      .setDescription('Ghi nhận 1 phiên ôn tập hôm nay')
      .addStringOption((opt) =>
        opt
          .setName('name')
          .setDescription('Chọn mục tiêu')
          .setRequired(true)
          .addChoices(
            { name: 'Ôn OOP', value: 'OOP' },
            { name: 'Ôn LeetCode', value: 'LeetCode' },
            { name: 'Ôn Phỏng vấn', value: 'Interview' },
            { name: 'Tìm việc Intern IT', value: 'Intern' },
            { name: 'Luyện Tiếng Anh giao tiếp', value: 'English' }
          )
      )
      .addStringOption((opt) => opt.setName('note').setDescription('Ghi chú ngắn (tùy chọn)').setRequired(false))
  )
  .addSubcommand((sub) => sub.setName('stats').setDescription('Xem thống kê số lần ôn tập'));

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand();

  if (sub === 'log') {
    const goalName = interaction.options.getString('name', true);
    const note = interaction.options.getString('note') || '';
    const today = getTodayDateStr();

    db.prepare('INSERT INTO goal_logs (goal_name, note, logged_at) VALUES (?, ?, ?)').run(goalName, note, today);
    await interaction.reply(`🔥 Tuyệt vời! Đã ghi nhận phiên **${goalName}** hôm nay${note ? `: *${note}*` : ''}.`);
    return;
  }

  if (sub === 'stats') {
    const rows = db
      .prepare('SELECT goal_name, COUNT(*) as total FROM goal_logs GROUP BY goal_name ORDER BY total DESC')
      .all() as { goal_name: string; total: number }[];

    if (rows.length === 0) {
      await interaction.reply('📊 Chưa có dữ liệu ôn tập nào. Dùng `/goal log` để bắt đầu nhé!');
      return;
    }

    const lines = rows.map((r) => `- **${r.goal_name}**: ${r.total} lần`);
    await interaction.reply(`📊 **Thống kê tiến độ mục tiêu:**\n${lines.join('\n')}`);
  }
}
