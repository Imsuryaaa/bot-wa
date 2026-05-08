/**
 * =============================================
 *   COMMAND: !ping
 * =============================================
 * Cek apakah bot aktif dan tampilkan latensi.
 */

module.exports = {
  name: 'ping',
  description: 'Cek status bot dan latensi respon',
  usage: '!ping',
  category: 'info',
  groupOnly: false,

  async execute(sock, msg, { reply }) {
    const start = Date.now();
    const sentMsg = await reply('🏓 Pong!');
    const latency = Date.now() - start;

    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);

    const uptimeStr = `${hours}j ${minutes}m ${seconds}d`;

    await reply(
      `🤖 *Bot Status*\n\n` +
      `⚡ Latensi: ${latency}ms\n` +
      `⏱️ Uptime: ${uptimeStr}\n` +
      `💾 RAM: ${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(1)} MB\n` +
      `🟢 Status: Online`
    );
  },
};
