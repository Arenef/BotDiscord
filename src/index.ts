import { Client, Events, GatewayIntentBits, REST, Routes } from 'discord.js';
import { config } from './config';
import { initDatabase } from './db/database';
import { seedInitialData } from './db/seed';
import { startScheduler } from './scheduler/cron';
import * as todayCmd from './commands/today';
import * as deadlineCmd from './commands/deadline';
import * as habitCmd from './commands/habit';
import * as goalCmd from './commands/goal';

const commands = [todayCmd, deadlineCmd, habitCmd, goalCmd];

async function registerCommands(): Promise<void> {
  if (!config.discordToken || !config.clientId) {
    console.warn('⚠️ Thiếu DISCORD_TOKEN hoặc DISCORD_CLIENT_ID trong .env, bỏ qua đăng ký slash commands.');
    return;
  }
  const rest = new REST({ version: '10' }).setToken(config.discordToken);
  await rest.put(Routes.applicationCommands(config.clientId), {
    body: commands.map((c) => c.data.toJSON()),
  });
  console.log('✅ Đã đăng ký Slash Commands thành công.');
}

async function main(): Promise<void> {
  initDatabase();
  seedInitialData();
  console.log('✅ Database đã sẵn sàng.');

  if (!config.discordToken) {
    console.error('❌ Chưa cấu hình DISCORD_TOKEN trong file .env');
    process.exit(1);
  }

  await registerCommands();

  const client = new Client({ intents: [GatewayIntentBits.Guilds] });

  client.once(Events.ClientReady, (readyClient) => {
    console.log(`🤖 Bot đã online với tên: ${readyClient.user.tag}`);
    startScheduler(client);
  });

  client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    const cmd = commands.find((c) => c.data.name === interaction.commandName);
    if (!cmd) return;

    try {
      await cmd.execute(interaction);
    } catch (err) {
      console.error(err);
      const replyMsg = '❌ Có lỗi xảy ra khi xử lý lệnh này.';
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: replyMsg, ephemeral: true });
      } else {
        await interaction.reply({ content: replyMsg, ephemeral: true });
      }
    }
  });

  await client.login(config.discordToken);
}

main().catch(console.error);
