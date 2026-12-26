import { ChatInputCommandInteraction, SlashCommandBuilder } from 'discord.js';
import { db, getTodayDateStr } from '../db/database';

export const data = new SlashCommandBuilder()
  .setName('habit')
  .setDescription('Quản lý và tùy chỉnh lịch nhắc thói quen hằng ngày')
  .addSubcommand((sub) => sub.setName('list').setDescription('Xem tất cả lịch nhắc thói quen'))
  .addSubcommand((sub) =>
    sub
      .setName('edit')
      .setDescription('Đổi giờ hoặc nội dung nhắc nhở (vd: đổi sang đi chơi)')
      .addStringOption((opt) => opt.setName('name').setDescription('Tên thói quen (vd: laundry, sleep)').setRequired(true))
      .addStringOption((opt) => opt.setName('time').setDescription('Giờ mới (HH:MM, vd: 22:00)').setRequired(true))
      .addStringOption((opt) => opt.setName('message').setDescription('Nội dung nhắc mới (tùy chọn)').setRequired(false))
  )
  .addSubcommand((sub) =>
    sub
      .setName('skip')
      .setDescription('Bỏ qua lịch nhắc này trong hôm nay')
      .addStringOption((opt) => opt.setName('name').setDescription('Tên thói quen').setRequired(true))
  )
  .addSubcommand((sub) =>
    sub
      .setName('toggle')
      .setDescription('Bật hoặc tắt hẳn một lịch nhắc')
      .addStringOption((opt) => opt.setName('name').setDescription('Tên thói quen').setRequired(true))
  );

export async function execute(interaction: ChatInputCommandInteraction): Promise<void> {
  const sub = interaction.options.getSubcommand();

  if (sub === 'list') {
    const rows = db
      .prepare('SELECT name, time_hhmm, message, is_active FROM habits ORDER BY time_hhmm ASC')
      .all() as { name: string; time_hhmm: string; message: string; is_active: number }[];

    const lines = rows.map(
      (r) => `- **${r.name}** (\`${r.time_hhmm}\`) [${r.is_active ? '🟢 Bật' : '🔴 Tắt'}]: ${r.message}`
    );
    await interaction.reply(`⏰ **Danh sách lịch nhắc thói quen:**\n${lines.join('\n')}`);
    return;
  }

  const name = interaction.options.getString('name', true);

  if (sub === 'edit') {
    const time = interaction.options.getString('time', true);
    const message = interaction.options.getString('message');

    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      await interaction.reply({ content: '❌ Giờ không hợp lệ. Vui lòng dùng định dạng `HH:MM` (vd: `21:30`).', ephemeral: true });
      return;
    }

    const info = message
      ? db.prepare('UPDATE habits SET time_hhmm = ?, message = ? WHERE name = ?').run(time, message, name)
      : db.prepare('UPDATE habits SET time_hhmm = ? WHERE name = ?').run(time, name);

    if (info.changes === 0) {
      await interaction.reply({ content: `❌ Không tìm thấy thói quen tên \`${name}\`. Dùng \`/habit list\` để xem tên.`, ephemeral: true });
      return;
    }
    await interaction.reply(`✅ Đã cập nhật **${name}** sang \`${time}\`${message ? ` với nội dung mới: "${message}"` : ''}.`);
    return;
  }

  if (sub === 'skip') {
    const today = getTodayDateStr();
    const info = db.prepare('UPDATE habits SET skip_date = ? WHERE name = ?').run(today, name);
    if (info.changes === 0) {
      await interaction.reply({ content: `❌ Không tìm thấy thói quen tên \`${name}\`.`, ephemeral: true });
      return;
    }
    await interaction.reply(`⏭️ Đã bỏ qua lịch nhắc **${name}** trong hôm nay (\`${today}\`).`);
    return;
  }

  if (sub === 'toggle') {
    const row = db.prepare('SELECT is_active FROM habits WHERE name = ?').get(name) as { is_active: number } | undefined;
    if (!row) {
      await interaction.reply({ content: `❌ Không tìm thấy thói quen tên \`${name}\`.`, ephemeral: true });
      return;
    }
    const nextState = row.is_active ? 0 : 1;
    db.prepare('UPDATE habits SET is_active = ? WHERE name = ?').run(nextState, name);
    await interaction.reply(`🔄 Đã **${nextState ? 'BẬT' : 'TẮT'}** lịch nhắc **${name}**.`);
  }
}
