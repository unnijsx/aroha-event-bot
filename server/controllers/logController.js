const { client } = require('../bot/discordClient');

exports.getLogs = async (req, res) => {
    try {
        const guildId = process.env.DISCORD_GUILD_ID;
        const guild = client.guilds.cache.get(guildId);
        if (!guild) return res.status(500).json({ error: 'Discord Guild not found' });

        const logChannel = guild.channels.cache.find(c => c.name === 'chat-logs');
        if (!logChannel) return res.status(404).json({ error: 'Log channel not found' });

        if (!logChannel.isTextBased()) return res.status(400).json({ error: 'Log channel is not text-based' });

        // Fetch last 100 messages
        const messages = await logChannel.messages.fetch({ limit: 50 });

        const logs = messages.map(msg => {
            // Check if it's an embed (new format) or text (old format)
            if (msg.embeds.length > 0) {
                const embed = msg.embeds[0];
                return {
                    id: msg.id,
                    type: 'embed',
                    team: embed.title?.replace('Message Log: ', '') || 'Unknown',
                    // Fields: Role, User, Time, Content
                    role: embed.fields.find(f => f.name === 'Role')?.value,
                    user: embed.fields.find(f => f.name === 'User')?.value,
                    time: embed.fields.find(f => f.name === 'Time')?.value,
                    content: embed.fields.find(f => f.name === 'Content')?.value,
                    timestamp: msg.createdTimestamp
                };
            } else {
                // Parse old text format if needed, or just return raw content
                return {
                    id: msg.id,
                    type: 'text',
                    content: msg.content,
                    timestamp: msg.createdTimestamp,
                    isLegacy: true
                };
            }
        });

        res.json(logs);

    } catch (error) {
        console.error('Error fetching logs:', error);
        res.status(500).json({ error: 'Failed to fetch logs' });
    }
};
