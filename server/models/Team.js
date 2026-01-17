const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
    name: { type: String, required: true, unique: true },
    slug: { type: String, required: true, unique: true }, // For URL friendly ID
    categoryId: { type: String, required: true }, // Discord Category ID
    lancerRoleId: { type: String, required: true },
    justerRoleId: { type: String, required: true },
    lancerChannelId: { type: String, required: true },
    justerChannelId: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Team', teamSchema);
