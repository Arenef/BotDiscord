import dotenv from 'dotenv';

dotenv.config();

export const config = {
  discordToken: process.env.DISCORD_TOKEN || '',
  clientId: process.env.DISCORD_CLIENT_ID || '',
  channelId: process.env.DISCORD_CHANNEL_ID || '',
  timezone: process.env.TIMEZONE || 'Asia/Ho_Chi_Minh',
  dbPath: process.env.DB_PATH || './data/troly.db',
};
