const { EmbedBuilder } = require('discord.js');
const Team = require('../models/Team');
const RoleMapping = require('../models/RoleMapping');

async function handleTeamCommand(interaction) {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName !== 'team') return;

    const teamNameInput = interaction.options.getString('name');

    try {
        await interaction.deferReply();

        // Find Team (Case Insensitive)
        const team = await Team.findOne({ name: { $regex: new RegExp(`^${teamNameInput}$`, 'i') } });

        if (!team) {
            return interaction.editReply({ content: `Team "${teamNameInput}" not found.` });
        }

        // Fetch Members
        const mappings = await RoleMapping.find({ teamId: team._id });

        const lancers = mappings.filter(m => m.roleType === 'LANCER');
        const justers = mappings.filter(m => m.roleType === 'JUSTER'); // Updated to JUSTER

        // Format Mentions
        const lancerMentions = lancers.length > 0
            ? lancers.map(m => `<@${m.userId}>`).join(', ')
            : 'None';

        const justerMentions = justers.length > 0
            ? justers.map(m => `<@${m.userId}>`).join(', ')
            : 'None';

        // Create Embed
        const embed = new EmbedBuilder()
            .setColor('Gold')
            .setTitle(`Team: ${team.name}`)
            .addFields(
                { name: '🔵 Lancers', value: lancerMentions, inline: false },
                { name: '🟣 Justers', value: justerMentions, inline: false }
            )
            .setFooter({ text: 'Aroha Team System' })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });

    } catch (error) {
        console.error('Team command error:', error);
        await interaction.editReply({ content: 'Failed to fetch team details.' });
    }
}

module.exports = { handleTeamCommand };
