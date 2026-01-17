const { EmbedBuilder, ChannelType, PermissionsBitField } = require('discord.js');
const Team = require('../models/Team');

async function setupRelay(client) {
    const { handleExport } = require('./exportHandler');
    const { handleTeamCommand } = require('./teamCommandHandler');

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isChatInputCommand()) return;

        if (interaction.commandName === 'export') {
            await handleExport(interaction);
        } else if (interaction.commandName === 'team') {
            await handleTeamCommand(interaction);
        }
    });

    client.on('messageCreate', async (message) => {
        if (message.author.bot) return;
        if (!message.guild) return;

        try {
            // Find if this channel belongs to a team
            const team = await Team.findOne({
                $or: [
                    { lancerChannelId: message.channel.id },
                    { justerChannelId: message.channel.id }
                ]
            });

            if (!team) return; // Not a team channel

            const isLancerChannel = message.channel.id === team.lancerChannelId;
            const targetChannelId = isLancerChannel ? team.justerChannelId : team.lancerChannelId;
            const sourceRoleName = isLancerChannel ? 'LANCER' : 'JUSTER';

            const targetChannel = message.guild.channels.cache.get(targetChannelId);
            if (!targetChannel) return;


            // Message Constraint Check
            const MAX_LENGTH = parseInt(process.env.MESSAGE_COUNT) || 4;
            if (message.content.length > MAX_LENGTH) {
                await message.reply(`❌ Message too long. Maximum allowed is ${MAX_LENGTH} characters.`);
                return;
            }

            // Create Embed
            const embed = new EmbedBuilder()
                .setColor(isLancerChannel ? 'Blue' : 'Purple') // Auto-relies on logic
                .setAuthor({ name: `${sourceRoleName}: ${message.author.username}`, iconURL: message.author.displayAvatarURL() })
                .setDescription(message.content)
                .setTimestamp();

            // Send to Target
            await targetChannel.send({ embeds: [embed] });

            // Acknowledge Sender
            await message.reply('✅ Message Forwarded.');

            // Log it
            await logMessage(message.guild, team.name, sourceRoleName, message.author.username, message.content);

        } catch (error) {
            console.error('Relay Error:', error);
        }
    });

    console.log('Message Relay System Active');
}

async function logMessage(guild, teamName, role, username, content) {
    // Find or Create #chat-logs
    let logChannel = guild.channels.cache.find(c => c.name === 'chat-logs');

    if (!logChannel) {
        // Create it if not exists (Optional auto-setup)
        try {
            logChannel = await guild.channels.create({
                name: 'chat-logs',
                type: ChannelType.GuildText,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: [PermissionsBitField.Flags.ViewChannel],
                    },
                    // Add Admin/Coordinator overrides here if we had their IDs, 
                    // for now just hidden from everyone (bot can see)
                ],
                topic: 'Centralized Chat Logs'
            });
        } catch (e) {
            console.error('Failed to create log channel', e);
            return;
        }
    }

    // TIMESTAMP: timestamp with seconds
    const timestamp = new Date().toISOString().replace('T', ' ').split('.')[0];

    // Create Log Embed
    const logEmbed = new EmbedBuilder()
        .setColor('Green')
        .setTitle(`Message Log: ${teamName}`)
        .addFields(
            { name: 'Role', value: role, inline: true },
            { name: 'User', value: username, inline: true },
            { name: 'Time', value: timestamp, inline: true },
            { name: 'Content', value: content }
        )
        .setFooter({ text: 'AROHA Centralized Logs' });

    await logChannel.send({ embeds: [logEmbed] });

    // Emit Socket Event
    try {
        const { io } = require('../server');
        if (io) {
            io.emit('new-log', {
                team: teamName,
                role: role,
                user: username,
                time: timestamp,
                content: content,
                type: 'embed'
            });
        }
    } catch (err) {
        console.error("Socket Emit Error:", err.message);
    }
}

module.exports = { setupRelay };
