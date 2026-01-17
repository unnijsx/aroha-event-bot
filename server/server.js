require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const { Client, GatewayIntentBits } = require('discord.js');
const { client } = require('./bot/discordClient');

const app = express();
const server = require('http').createServer(app);
const { Server } = require("socket.io");
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5173", // Vite default port
        methods: ["GET", "POST"]
    }
});

const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(cors());
app.use(helmet());

// Database Connection
// Database Connection
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.error('MongoDB Connection Error:', err));

// Basic Route
app.get('/', (req, res) => {
    res.send('AROHA Server is running.');
});

// Import Routes and Bot logic
const apiRoutes = require('./routes/api');
const { setupRelay } = require('./bot/messageRelay');

app.use('/api', apiRoutes);

// Setup Bot
if (process.env.DISCORD_TOKEN) {
    client.login(process.env.DISCORD_TOKEN)
        .then(() => setupRelay(client))
        .catch(err => {
            console.error("\n[ERROR] Discord Login Failed:", err.message);
            if (err.message.includes("Used disallowed intents")) {
                console.error(">>> FIX REQUIRED: Enable 'Prescence', 'Server Members', and 'Message Content' Privileged Intents in the Discord Developer Portal under the 'Bot' tab.\n");
            }
        });
} else {
    console.log('DISCORD_TOKEN not found in .env. Bot not started.');
}
server.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});

module.exports = { app, client, io };
