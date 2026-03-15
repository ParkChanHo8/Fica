// Notification helper for creating consistent system notifications.
const { Notification } = require('../models');

async function sendNotification(userId, title, content) {
  return Notification.create({
    user_id: userId,
    title,
    content,
  });
}

module.exports = {
  sendNotification,
};
