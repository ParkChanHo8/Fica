// Shared controller exposes chat, notifications, wallet, and cross-role rating endpoints.
const { Op } = require('sequelize');
const {
  Job,
  User,
  ChatMessage,
  Notification,
  EscrowTransaction,
  Rating,
  sequelize,
} = require('../models');

async function marketplaceJobs(req, res) {
  try {
    const { search = '', location = '', status = 'open' } = req.query;

    const jobs = await Job.findAll({
      where: {
        status,
        [Op.or]: [
          { title: { [Op.like]: `%${search}%` } },
          { description: { [Op.like]: `%${search}%` } },
        ],
        location: { [Op.like]: `%${location}%` },
        end_date: { [Op.gte]: new Date() }, // Only show jobs that have not ended
      },
      include: [{ model: User, as: 'company', attributes: ['id', 'name', 'rating'] }],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ jobs });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch marketplace jobs.', error: error.message });
  }
}

async function sendChatMessage(req, res) {
  try {
    const { jobId } = req.params;
    const { receiver_id, message } = req.body;

    if (!receiver_id || !message) {
      return res.status(400).json({ message: 'receiver_id and message are required.' });
    }

    const job = await Job.findByPk(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    const receiver = await User.findByPk(receiver_id);
    if (!receiver) {
      return res.status(404).json({ message: 'Receiver not found.' });
    }

    const chat = await ChatMessage.create({
      job_id: job.id,
      sender_id: req.user.id,
      receiver_id,
      message,
    });

    await Notification.create({
      user_id: receiver.id,
      title: 'New Message',
      content: `You have a new message about job: ${job.title}`,
    });

    return res.status(201).json({ message: 'Chat message sent.', chat });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to send chat message.', error: error.message });
  }
}

async function getChatMessages(req, res) {
  try {
    const { jobId } = req.params;
    const { withUserId } = req.query;

    const messages = await ChatMessage.findAll({
      where: {
        job_id: jobId,
        [Op.or]: [
          { sender_id: req.user.id, receiver_id: withUserId },
          { sender_id: withUserId, receiver_id: req.user.id },
        ],
      },
      include: [
        { model: User, as: 'sender', attributes: ['id', 'name', 'role'] },
        { model: User, as: 'receiver', attributes: ['id', 'name', 'role'] },
      ],
      order: [['createdAt', 'ASC']],
    });

    return res.json({ messages });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch chat messages.', error: error.message });
  }
}

async function myNotifications(req, res) {
  try {
    const notifications = await Notification.findAll({
      where: { user_id: req.user.id },
      order: [['createdAt', 'DESC']],
      limit: 20,
    });

    return res.json({ notifications });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch notifications.', error: error.message });
  }
}

async function markNotificationRead(req, res) {
  try {
    const { notificationId } = req.params;

    const notification = await Notification.findOne({
      where: { id: notificationId, user_id: req.user.id },
    });

    if (!notification) {
      return res.status(404).json({ message: 'Notification not found.' });
    }

    notification.is_read = true;
    await notification.save();

    return res.json({ message: 'Notification marked as read.', notification });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update notification.', error: error.message });
  }
}

async function walletSummary(req, res) {
  try {
    const user = await User.findByPk(req.user.id, {
      attributes: ['id', 'name', 'role', 'wallet_balance'],
    });

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const escrow = await EscrowTransaction.findAll({
      where: {
        [Op.or]: [{ company_id: user.id }, { worker_id: user.id }],
      },
      order: [['createdAt', 'DESC']],
      limit: 10,
    });

    return res.json({ user, escrow });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch wallet.', error: error.message });
  }
}

async function submitRating(req, res) {
  try {
    const { target_user_id, job_id, score, comment } = req.body;

    if (!target_user_id || !job_id || !score || !comment) {
      return res.status(400).json({ message: 'target_user_id, job_id, score, and comment are required.' });
    }

    const target = await User.findByPk(target_user_id);
    if (!target) {
      return res.status(404).json({ message: 'Target user not found.' });
    }

    await Rating.create({
      rater_id: req.user.id,
      target_user_id,
      job_id,
      score,
      comment,
    });

    const result = await Rating.findAll({
      where: { target_user_id },
      attributes: [[sequelize.fn('AVG', sequelize.col('score')), 'avgRating']],
      raw: true,
    });

    target.rating = parseFloat(Number(result[0].avgRating || 5).toFixed(2));
    await target.save();

    return res.status(201).json({ message: 'Rating submitted.', target_rating: target.rating });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to submit rating.', error: error.message });
  }
}

async function getAllCompanies(req, res) {
  try {
    const companies = await User.findAll({
      where: { role: 'company' },
      attributes: ['id', 'name', 'email', 'phone', 'rating'],
      order: [['createdAt', 'DESC']],
    });
    return res.json({ companies });
  } catch (error) {
    console.error('Failed to fetch companies:', error);
    return res.status(500).json({ message: 'Failed to fetch companies.', error: error.message });
  }
}

module.exports = {
  marketplaceJobs,
  sendChatMessage,
  getChatMessages,
  myNotifications,
  markNotificationRead,
  walletSummary,
  submitRating,
  getAllCompanies,
};
