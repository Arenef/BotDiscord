import cron from 'node-cron';
import { Client, TextChannel } from 'discord.js';
import { config } from '../config';
import { db, getCurrentTimeHHMM, getTodayDateStr } from '../db/database';

interface HabitRow {
  id: number;
  name: string;
  time_hhmm: string;
  message: string;
  is_active: number;
  skip_date: string | null;
}

interface DeadlineRow {
  id: number;
  title: string;
  subject: string;
  due_date: string;
}

function diffDays(fromDateStr: string, toDateStr: string): number {
  const from = new Date(`${fromDateStr}T00:00:00Z`).getTime();
  const to = new Date(`${toDateStr}T00:00:00Z`).getTime();
  return Math.round((to - from) / (1000 * 60 * 60 * 24));
}

export function startScheduler(client: Client): void {
  cron.schedule(
    '* * * * *',
    async () => {
      if (!config.channelId) return;

      const channel = await client.channels.fetch(config.channelId).catch(() => null);
      if (!channel || !channel.isTextBased()) return;
      const textChannel = channel as TextChannel;

      const currentTime = getCurrentTimeHHMM();
      const today = getTodayDateStr();

      // 1. Check habits matching current HH:MM
      const habits = db
        .prepare(
          'SELECT * FROM habits WHERE is_active = 1 AND time_hhmm = ? AND (skip_date IS NULL OR skip_date != ?)'
        )
        .all(currentTime, today) as unknown as HabitRow[];

      for (const habit of habits) {
        await textChannel.send(habit.message);
      }

      // 2. At 09:00, also send upcoming deadline reminders (0, 1, or 3 days left)
      if (currentTime === '09:00') {
        const deadlines = db
          .prepare('SELECT * FROM deadlines WHERE is_done = 0 ORDER BY due_date ASC')
          .all() as unknown as DeadlineRow[];

        const urgent = deadlines
          .map((d) => ({ ...d, daysLeft: diffDays(today, d.due_date) }))
          .filter((d) => d.daysLeft === 0 || d.daysLeft === 1 || d.daysLeft === 3);

        if (urgent.length > 0) {
          const lines = urgent.map((d) => {
            const tag = d.daysLeft === 0 ? '🔴 HÔM NAY' : `🟡 Còn ${d.daysLeft} ngày`;
            return `- ${tag}: **${d.subject}** — ${d.title} (${d.due_date})`;
          });
          await textChannel.send(`📌 **Nhắc nhở Deadline:**\n${lines.join('\n')}`);
        }
      }
    },
    { timezone: config.timezone }
  );
}
