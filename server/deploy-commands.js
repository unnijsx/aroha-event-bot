require('dotenv').config();
const { REST, Routes, SlashCommandBuilder } = require('discord.js');

const commands = [
    // /export
    new SlashCommandBuilder()
        .setName('export')
        .setDescription('Export chat logs to text file (Admin Only)'),

    // /team
    new SlashCommandBuilder()
        .setName('team')
        .setDescription('List members of a specific team')
        .addStringOption(option =>
            option.setName('name')
                .setDescription('The name of the team')
                .setRequired(true))
]
    .map(command => command.toJSON());

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('Started refreshing application (/) commands.');

        await rest.put(
            Routes.applicationGuildCommands(process.env.DISCORD_CLIENT_ID, process.env.DISCORD_GUILD_ID),
            { body: commands },
        );

        console.log('Successfully reloaded application (/) commands.');
        process.exit(0);
    } catch (error) {
        console.error(error);
        process.exit(1);
    }
})();
