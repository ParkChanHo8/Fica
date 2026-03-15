// Worker controller handles browsing, applying, and rating.
const { Op } = require('sequelize');
const {
  Job,
  User,
  Application,
  Notification,
  Rating,
  sequelize,
} = require('../models');

async function jobDetail(req, res) {
  try {
    const { jobId } = req.params;

    const job = await Job.findByPk(jobId, {
      include: [{ model: User, as: 'company', attributes: ['id', 'name', 'rating', 'email', 'phone'] }],
    });

    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    return res.json({ job });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch job detail.', error: error.message });
  }
}

async function applyJob(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const { jobId } = req.params; // Lấy jobId từ params của URL
    const workerId = req.user.id;

    // Explicit validation
    if (!jobId || !workerId) {
        await transaction.rollback();
        return res.status(400).json({ message: 'Job ID and Worker ID are required.' });
    }

    const job = await Job.findOne({ where: { id: jobId, status: 'open' }, transaction });
    if (!job) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Open job not found.' });
    }

    // Ensure the job has a company to notify
    if (!job.company_id) {
        await transaction.rollback();
        return res.status(500).json({ message: 'Job is not associated with a company.' });
    }

    const [application, created] = await Application.findOrCreate({
      where: { job_id: job.id, worker_id: workerId },
      defaults: { status: 'applied' },
      transaction,
    });

    if (!created) {
        if (application.status === 'cancelled') {
            // Allow re-applying if previously cancelled
            application.status = 'applied';
            await application.save({ transaction });
        } else {
            // Already applied and not cancelled
            await transaction.rollback();
            return res.status(400).json({ message: 'You have already applied to this job.' });
        }
    }

    await Notification.create({
      user_id: job.company_id,
      title: 'New Application',
      content: `A worker applied for ${job.title}.`,
    }, { transaction });

    await transaction.commit();

    return res.json({ message: 'Application submitted successfully.', application });
  } catch (error) {
    await transaction.rollback();
    console.error('Apply Job Error:', error); // Log the actual error for debugging
    return res.status(500).json({ message: 'Failed to apply.', error: error.message });
  }
}

async function cancelApplication(req, res) {
  try {
    const { jobId } = req.params;

    const application = await Application.findOne({ where: { job_id: jobId, worker_id: req.user.id } });
    if (!application || application.status === 'cancelled') {
      return res.status(404).json({ message: 'Active application not found.' });
    }

    application.status = 'cancelled';
    await application.save();

    return res.json({ message: 'Application cancelled.', application });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to cancel application.', error: error.message });
  }
}

async function appliedJobs(req, res) {
  try {
    const applications = await Application.findAll({
      where: { worker_id: req.user.id, status: { [Op.ne]: 'cancelled' } },
      include: [{
        model: Job,
        as: 'job',
        include: [{ model: User, as: 'company', attributes: ['id', 'name', 'rating'] }],
      }],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ applications });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch applied jobs.', error: error.message });
  }
}

async function getCurrentJobs(req, res) {
  try {
    const applications = await Application.findAll({
      where: { worker_id: req.user.id, status: 'approved' },
      include: [{
        model: Job,
        as: 'job',
        include: [{ model: User, as: 'company', attributes: ['id', 'name', 'rating', 'email', 'phone'] }],
      }],
      order: [['updatedAt', 'DESC']],
    });

    return res.json({ jobs: applications });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch current jobs.', error: error.message });
  }
}

async function addRating(req, res) {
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

module.exports = {
  jobDetail,
  applyJob,
  cancelApplication,
  appliedJobs,
  getCurrentJobs,
  addRating,
};
