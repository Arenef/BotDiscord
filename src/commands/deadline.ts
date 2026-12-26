import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { db } from '../db/database';

export const data = new SlashCommandBuilder()
  .setName('deadline')
  .setDescription('Quản lý các deadline môn học và đồ án')
  .addSubcommand((sub) => sub.setName('list').setDescription('Xem tất cả deadline chưa hoàn thành'))
  .addSubcommand((sub) =>
    sub
      .setName('add')
      .setDescription('Thêm deadline mới')
      .addStringOption((opt) => opt.setName('subject').setDescription('Tên môn học').setRequired(true))
      .addStringOption((opt) => opt.setName('title').setDescription('Nội dung bài tập/đồ án').setRequired(true))
      .addStringOption((opt) => opt.setName('due_date').setDescription('Ngày hết hạn (YYYY-MM-DD)').setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('done')
      .setDescription('Đánh dấu hoàn thành deadline')
      .addIntegerOption((opt) => opt.setName('id').setDescription('ID của deadline').setRequired(true))
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand();

  if (sub === 'list') {
    const rows = db
      .prepare('SELECT id, title, subject, due_date FROM deadlines WHERE is_done = 0 ORDER BY due_date ASC')
      .all() as { id: number; title: string; subject: string; due_date: string }[];

    if (rows.length === 0) {
      await interaction.reply('🎉 Bạn đã hoàn thành hết tất cả deadline!');
      return;
    }

    const lines = rows.map((r) => `- **[#${r.id}] ${r.subject}**: ${r.title} — Hạn \`${r.due_date}\``);
    await interaction.reply(`📌 **Danh sách Deadline:**\n${lines.join('\n')}`);
    return;
  }

  if (sub === 'add') {
    const subject = interaction.options.getString('subject', true);
    const title = interaction.options.getString('title', true);
    const dueDate = interaction.options.getString('due_date', true);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      await interaction.reply({ content: '❌ Định dạng ngày không hợp lệ. Vui lòng dùng `YYYY-MM-DD` (vd: `2027-01-15`).', ephemeral: true });
      return;
    }

    const info = db
      .prepare('INSERT INTO deadlines (title, subject, due_date, is_done) VALUES (?, ?, ?, 0)')
      .run(title, subject, dueDate);

    await interaction.reply(`✅ Đã thêm deadline **#${info.lastInsertRowid}**: **${subject}** — ${title} (Hạn: \`${dueDate}\`)`);
    return;
  }

  if (sub === 'done') {
    const id = interaction.options.getInteger('id', true);
    const info = db.prepare('UPDATE deadlines SET is_done = 1 WHERE id = ?').run(id);
    if (info.changes === 0) {
      await interaction.reply({ content: `❌ Không tìm thấy deadline có ID #${id}.`, ephemeral: true });
      return;
    }
    await interaction.reply(`🎉 Đã đánh dấu hoàn thành deadline **#${id}**!`);
  }
}
