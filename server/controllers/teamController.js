const Team = require('../models/Team');
const RoleMapping = require('../models/RoleMapping');
const { ChannelType, PermissionsBitField, AttachmentBuilder } = require('discord.js');
const { client } = require('../bot/discordClient');

exports.createTeam = async (req, res) => {
    const { teamName } = req.body;
    const guildId = process.env.DISCORD_GUILD_ID;

    if (!teamName) return res.status(400).json({ error: 'Team name is required' });

    try {
        const guild = client.guilds.cache.get(guildId);
        if (!guild) return res.status(500).json({ error: 'Discord Guild not found' });

        // 1. Create Roles
        const lancerRole = await guild.roles.create({
            name: `${teamName}_LANCER`,
            color: 'Blue',
            reason: `Role for team ${teamName}`,
        });

        const justerRole = await guild.roles.create({
            name: `${teamName}_JUSTER`,
            color: 'Purple',
            reason: `Role for team ${teamName}`,
        });

        // 2. Create Category
        const category = await guild.channels.create({
            name: teamName,
            type: ChannelType.GuildCategory,
            permissionOverwrites: [
                {
                    id: guild.id, // @everyone
                    deny: [PermissionsBitField.Flags.ViewChannel],
                },
                {
                    id: lancerRole.id,
                    allow: [PermissionsBitField.Flags.ViewChannel],
                },
                {
                    id: justerRole.id,
                    allow: [PermissionsBitField.Flags.ViewChannel],
                },
            ],
        });

        // 3. Create Channels
        // Lancer Channel - Only visible to Lancer (and Admin/Coordinator implicitly)
        const lancerChannel = await guild.channels.create({
            name: `${teamName.toLowerCase()}-lancer`,
            type: ChannelType.GuildText,
            parent: category.id,
            permissionOverwrites: [
                {
                    id: guild.id,
                    deny: [PermissionsBitField.Flags.ViewChannel],
                },
                {
                    id: lancerRole.id,
                    allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
                },
                {
                    id: justerRole.id,
                    deny: [PermissionsBitField.Flags.ViewChannel], // Explicitly deny Juster
                },
            ],
        });

        // Juster Channel - Only visible to Juster
        const justerChannel = await guild.channels.create({
            name: `${teamName.toLowerCase()}-juster`,
            type: ChannelType.GuildText,
            parent: category.id,
            permissionOverwrites: [
                {
                    id: guild.id,
                    deny: [PermissionsBitField.Flags.ViewChannel],
                },
                {
                    id: justerRole.id,
                    allow: [PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages],
                },
                {
                    id: lancerRole.id,
                    deny: [PermissionsBitField.Flags.ViewChannel], // Explicitly deny Lancer
                },
            ],
        });

        // 4. Save to DB
        const newTeam = new Team({
            name: teamName,
            slug: teamName.toLowerCase().replace(/\s+/g, '-'),
            categoryId: category.id,
            lancerRoleId: lancerRole.id,
            justerRoleId: justerRole.id,
            lancerChannelId: lancerChannel.id,
            justerChannelId: justerChannel.id,
        });

        await newTeam.save();

        res.status(201).json({ message: 'Team created successfully', team: newTeam });

    } catch (error) {
        console.error('Error creating team:', error);
        res.status(500).json({ error: 'Failed to create team', details: error.message });
    }
};

exports.getTeams = async (req, res) => {
    try {
        const teams = await Team.find();
        const mappings = await RoleMapping.find();

        // Attach members to team objects
        const teamsWithMembers = teams.map(team => {
            const teamMembers = mappings.filter(m => m.teamId.toString() === team._id.toString());
            return {
                ...team.toObject(),
                members: teamMembers
            };
        });

        res.json(teamsWithMembers);
    } catch (error) {
        console.error('Fetch error:', error);
        res.status(500).json({ error: 'Failed to fetch teams' });
    }
};

exports.assignUser = async (req, res) => {
    const { userId, teamName, roleType } = req.body; // roleType: 'LANCER' or 'JUSTER'
    const guildId = process.env.DISCORD_GUILD_ID;

    if (!userId || !teamName || !roleType) {
        return res.status(400).json({ error: 'Missing userId, teamName, or roleType' });
    }

    try {
        const team = await Team.findOne({ name: teamName });
        if (!team) return res.status(404).json({ error: 'Team not found' });

        const guild = client.guilds.cache.get(guildId);
        const member = await guild.members.fetch(userId).catch(() => null);
        if (!member) return res.status(404).json({ error: 'User not found in Discord server' });

        // Check if user is already in a team (optional strictly, but good for isolation)
        const existingMapping = await RoleMapping.findOne({ userId });
        if (existingMapping) {
            return res.status(400).json({ error: `User is already assigned to team ${existingMapping.teamId} as ${existingMapping.roleType}` });
        }

        // Determine Role ID
        const roleId = roleType === 'LANCER' ? team.lancerRoleId : team.justerRoleId;
        if (!roleId) return res.status(400).json({ error: 'Invalid role type' });

        // Assign Role in Discord
        await member.roles.add(roleId);

        // Create Mapping in DB
        const mapping = new RoleMapping({
            userId,
            username: member.user.username,
            teamId: team._id,
            roleType
        });
        await mapping.save();

        res.json({ message: `User assigned to ${teamName} as ${roleType}`, mapping });

    } catch (error) {
        console.error('Error assigning user:', error);
        res.status(500).json({ error: 'Failed to assign user', details: error.message });
    }
};

exports.removeUser = async (req, res) => {
    const { userId, teamName } = req.body;
    const guildId = process.env.DISCORD_GUILD_ID;

    try {
        const mapping = await RoleMapping.findOne({ userId }).populate('teamId'); // teamId ref
        if (!mapping) return res.status(404).json({ error: 'User not assigned to any team' });

        // Verify team name matches if provided (safety check)
        if (teamName && mapping.teamId.name !== teamName) {
            return res.status(400).json({ error: 'User is in a different team' });
        }

        const team = mapping.teamId;
        const guild = client.guilds.cache.get(guildId);
        const member = await guild.members.fetch(userId).catch(() => null);

        if (member) {
            // Remove both roles just in case
            await member.roles.remove(team.lancerRoleId).catch(e => console.warn('Role remove error', e));
            await member.roles.remove(team.justerRoleId).catch(e => console.warn('Role remove error', e));
        }

        await RoleMapping.deleteOne({ _id: mapping._id });

        res.json({ message: 'User removed from team successfully' });

    } catch (error) {
        console.error('Error removing user:', error);
        res.status(500).json({ error: 'Failed to remove user' });
    }
};

// Helper to fetch all messages
async function fetchAllMessages(channel) {
    let messages = [];
    let lastId;
    while (true) {
        const options = { limit: 100 };
        if (lastId) options.before = lastId;

        const fetched = await channel.messages.fetch(options);
        messages = messages.concat(Array.from(fetched.values()));
        lastId = fetched.last()?.id;

        if (fetched.size !== 100) break;
    }
    return messages.sort((a, b) => a.createdTimestamp - b.createdTimestamp);
}

exports.deleteTeam = async (req, res) => {
    const { teamId } = req.params;
    const guildId = process.env.DISCORD_GUILD_ID;

    try {
        const team = await Team.findById(teamId);
        if (!team) return res.status(404).json({ error: 'Team not found' });

        const guild = client.guilds.cache.get(guildId);
        if (guild) {
            // 1. Export Logs
            const lancerChannel = guild.channels.cache.get(team.lancerChannelId);
            const justerChannel = guild.channels.cache.get(team.justerChannelId);
            const logChannel = guild.channels.cache.find(c => c.name === 'chat-logs');

            if (logChannel) {
                let fullLogContent = `ARCHIVED LOGS FOR TEAM: ${team.name}\nGenerated: ${new Date().toISOString()}\n\n`;

                if (lancerChannel) {
                    const lancerMsgs = await fetchAllMessages(lancerChannel);
                    fullLogContent += `--- LANCER CHANNEL (${lancerChannel.name}) ---\n`;
                    lancerMsgs.forEach(msg => {
                        fullLogContent += `[${new Date(msg.createdTimestamp).toISOString()}] ${msg.author.tag}: ${msg.content}\n`;
                    });
                    fullLogContent += `\n`;
                }

                if (justerChannel) {
                    const justerMsgs = await fetchAllMessages(justerChannel);
                    fullLogContent += `--- JUSTER CHANNEL (${justerChannel.name}) ---\n`;
                    justerMsgs.forEach(msg => {
                        fullLogContent += `[${new Date(msg.createdTimestamp).toISOString()}] ${msg.author.tag}: ${msg.content}\n`;
                    });
                }

                const buffer = Buffer.from(fullLogContent, 'utf-8');
                const attachment = new AttachmentBuilder(buffer, { name: `Archived-${team.slug}.txt` });
                await logChannel.send({ content: `**Team Deleted:** ${team.name}`, files: [attachment] });
            }

            // 2. Cleanup Discord Resources
            if (lancerChannel) await lancerChannel.delete().catch(e => console.error('Failed delete lancer ch', e));
            if (justerChannel) await justerChannel.delete().catch(e => console.error('Failed delete juster ch', e));

            const category = guild.channels.cache.get(team.categoryId);
            if (category) await category.delete().catch(e => console.error('Failed delete category', e));

            const lancerRole = guild.roles.cache.get(team.lancerRoleId);
            if (lancerRole) await lancerRole.delete().catch(e => console.error('Failed delete lancer role', e));

            const justerRole = guild.roles.cache.get(team.justerRoleId);
            if (justerRole) await justerRole.delete().catch(e => console.error('Failed delete juster role', e));
        }

        // 3. Cleanup DB
        await RoleMapping.deleteMany({ teamId: team._id });
        await Team.findByIdAndDelete(teamId);

        res.json({ message: 'Team deleted and logs archived successfully' });

    } catch (error) {
        console.error('Delete team error:', error);
        res.status(500).json({ error: 'Failed to delete team', details: error.message });
    }
};
