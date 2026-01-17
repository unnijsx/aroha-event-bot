const mongoose = require('mongoose');

const roleMappingSchema = new mongoose.Schema({
    userId: { type: String, required: true }, // Discord User ID
    username: { type: String, required: true },
    teamId: { type: mongoose.Schema.Types.ObjectId, ref: 'Team', required: true },
    roleType: { type: String, enum: ['LANCER', 'JESTER'], required: true },
    assignedAt: { type: Date, default: Date.now }
});

// Ensure a user can only have one role per team (or globally? "Strict team isolation" implies globally usually, but let's stick to team context first. 
// "Assigns users to the correct team role while preventing role conflicts"
// Assuming a user participates in only one team for now, but the schema allows flexibility if index is adjusted.
// Let's enforce unique userId globally if strict isolation means 1 team per user. 
// "Strict team isolation... fewer than 30 users". Usually means 1 person = 1 team.
// I'll make userId unique for now.
roleMappingSchema.index({ userId: 1 }, { unique: true });

module.exports = mongoose.model('RoleMapping', roleMappingSchema);
