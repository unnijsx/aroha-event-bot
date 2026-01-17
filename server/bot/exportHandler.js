const { AttachmentBuilder } = require('discord.js');

async function handleExport(interaction) {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName !== 'export') return;

    // Check permissions (Admin only)
    if (!interaction.member.permissions.has('Administrator')) {
        return interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
    }

    try {
        await interaction.deferReply({ ephemeral: true });

        const channel = interaction.channel;
        let messages = await channel.messages.fetch({ limit: 100 }); // Fetch last 100 (naive implementation)
        // For full history, one would need to pagination. Keeping it simple.

        // Sort chronologically
        const sortedMessages = messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);

        let logContent = `Chat Export for #${channel.name}\nGenerated: ${new Date().toISOString()}\n\n`;

        sortedMessages.forEach(msg => {
            const time = new Date(msg.createdTimestamp).toISOString();
            logContent += `[${time}] ${msg.author.tag}: ${msg.content}\n`;
        });

        const buffer = Buffer.from(logContent, 'utf-8');
        const attachment = new AttachmentBuilder(buffer, { name: `${channel.name}-export.txt` });

        await interaction.editReply({ files: [attachment] });

    } catch (error) {
        console.error('Export error:', error);
        await interaction.editReply({ content: 'Failed to export chat.' });
    }
}

module.exports = { handleExport };
