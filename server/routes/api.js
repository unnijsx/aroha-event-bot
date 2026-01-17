const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const authController = require('../controllers/authController');
const logController = require('../controllers/logController');

// Auth
router.post('/login', authController.login);

// Logs
router.get('/logs', logController.getLogs);

// Team Routes
router.post('/teams', teamController.createTeam);
router.get('/teams', teamController.getTeams);
router.post('/teams/assign', teamController.assignUser);
router.post('/teams/remove', teamController.removeUser);
router.delete('/teams/:teamId', teamController.deleteTeam);

module.exports = router;
