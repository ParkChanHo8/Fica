// Shared authenticated routes for chat, notifications, wallet, and ratings.
const express = require('express');
const auth = require('../middleware/auth');
const {
  marketplaceJobs,
  sendChatMessage,
  getChatMessages,
  myNotifications,
  markNotificationRead,
  walletSummary,
  submitRating,
  getAllCompanies,
} = require('../controllers/commonController');

const router = express.Router();

// Public route for all users (including guests) to see jobs
router.get('/jobs', marketplaceJobs);

router.use(auth);

router.post('/chat/:jobId/messages', sendChatMessage);
router.get('/chat/:jobId/messages', getChatMessages);
router.get('/notifications', myNotifications);
router.patch('/notifications/:notificationId/read', markNotificationRead);
router.get('/wallet', walletSummary);
router.post('/ratings', submitRating);
router.get('/companies', getAllCompanies);

module.exports = router;
