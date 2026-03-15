// Company controller handles job posting, applicant management, and escrow actions.
const { Op } = require('sequelize');
const {
  Job,
  sequelize,
  User,
  Application,
  EscrowTransaction,
  Notification,
} = require('../models');
const { calculateEscrow } = require('../utils/escrow');

async function createJob(req, res) {
  try {
    const { title, location, salary, description, start_date, end_date, quantity, lat, lng } = req.body;

    if (!title || !location || !salary || !description || !start_date || !end_date) {
      return res.status(400).json({ message: 'All job fields are required.' });
    }

    const job = await Job.create({
      title,
      location,
      salary,
      description,
      start_date,
      end_date,
      quantity: quantity || 1,
      lat,
      lng,
      company_id: req.user.id,
      status: 'open',
    });

    return res.status(201).json({ message: 'Job posted successfully.', job });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to create job.', error: error.message });
  }
}

async function getCompanyJobs(req, res) {
  try {
    const jobs = await Job.findAll({
      where: { company_id: req.user.id },
      order: [['createdAt', 'DESC']],
      include: [{
        model: Application,
        as: 'applications',
      }],
    });

    return res.json({ jobs });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch company jobs.', error: error.message });
  }
}

async function getApplicants(req, res) {
  try {
    const { jobId } = req.params;

    const job = await Job.findOne({ where: { id: jobId, company_id: req.user.id } });
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    const applicants = await Application.findAll({
      where: { job_id: jobId, status: { [Op.ne]: 'cancelled' } },
      include: [{ model: User, as: 'worker', attributes: ['id', 'name', 'email', 'phone', 'rating'] }],
      order: [['createdAt', 'DESC']],
    });

    return res.json({ applicants });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch applicants.', error: error.message });
  }
}

async function approveWorker(req, res) {
  // Start a managed transaction
  const transaction = await sequelize.transaction();
  try {
    const { applicationId } = req.params;

    const application = await Application.findByPk(applicationId, {
      // Lock this row for the duration of the transaction
      include: [{ model: Job, as: 'job', lock: true }, { model: User, as: 'worker' }],
      transaction,
      lock: true,
    });

    if (!application || !application.job || application.job.company_id !== req.user.id) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Application not found.' });
    }


    // Check if already approved
    if (application.status === 'approved') {
      await transaction.rollback();
      return res.status(400).json({ message: 'Worker already approved.' });
    }

    // Check capacity
    if (application.job.hired_count >= application.job.quantity) {
      // If we hit our limit, roll back and inform the user
      await transaction.rollback();
      return res.status(400).json({ message: 'Job is already full.' });
    }

    // Update the application status
    application.status = 'approved';
    await application.save({ transaction });

    // Increment the hired count on the job
    // Optimistically increment hired_count
    // Check if job is now full
    if (application.job.hired_count + 1 >= application.job.quantity) {
      application.job.status = 'completed';
    } else if (application.job.status === 'open') {
      application.job.status = 'in_progress'; // Or some other relevant status
    }

    // Increment hired_count and save
    // Persist changes to the database
    application.job.hired_count = (application.job.hired_count || 0) + 1;
    await application.job.save({ transaction });

    await Notification.create({
      user_id: application.worker.id,
      title: 'Application Approved',
      content: `Your application for ${application.job.title} was approved.`,
    }, { transaction });

    // Commit the transaction
    await transaction.commit();

    // Return the updated application and job
    // IMPORTANT: Reload the job instance from the database to get the most up-to-date hired_count
    const updatedJob = await Job.findByPk(application.job.id);

    return res.json({ message: 'Worker approved successfully.', application, job: updatedJob });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({ message: 'Failed to approve worker.', error: error.message });
  }
}

async function updateJobStatus(req, res) {
  try {
    const { jobId } = req.params;
    const { status } = req.body;

    if (!['open', 'closed', 'in_progress', 'completed'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status value.' });
    }

    const job = await Job.findOne({ where: { id: jobId, company_id: req.user.id } });
    if (!job) {
      return res.status(404).json({ message: 'Job not found.' });
    }

    job.status = status;
    await job.save();

    return res.json({ message: 'Job status updated.', job });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update job status.', error: error.message });
  }
}

async function fundEscrow(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const { job_id, worker_id, amount } = req.body;

    const job = await Job.findOne({ where: { id: job_id, company_id: req.user.id }, transaction, lock: true });
    if (!job) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Job not found for this company.' });
    }

    const worker = await User.findOne({ where: { id: worker_id, role: 'worker' }, transaction, lock: true });
    if (!worker) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Worker not found.' });
    }

    const company = await User.findByPk(req.user.id, { transaction, lock: true });
    const baseAmount = Number(amount || job.salary);
    const escrow = calculateEscrow(baseAmount);

    if (company.wallet_balance < escrow.companyTotalCharge) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Insufficient company wallet balance.' });
    }

    company.wallet_balance -= escrow.companyTotalCharge;
    await company.save({ transaction });

    const escrowRecord = await EscrowTransaction.create({
      job_id: job.id,
      company_id: company.id,
      worker_id: worker.id,
      company_amount: escrow.companyAmount,
      held_amount: escrow.heldAmount,
      worker_payout: escrow.workerPayout,
      company_fee: escrow.companyFee,
      worker_fee: escrow.workerFee,
      status: 'funded',
    }, { transaction });

    await Notification.create({
      user_id: worker.id,
      title: 'Escrow Funded',
      content: `Escrow funded for job: ${job.title}.`,
    }, { transaction });

    await transaction.commit();

    return res.json({
      message: 'Escrow funded successfully.',
      escrow: escrowRecord,
      company_wallet_balance: company.wallet_balance,
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({ message: 'Failed to fund escrow.', error: error.message });
  }
}

async function releaseEscrow(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const { escrowId } = req.params;

    const escrow = await EscrowTransaction.findOne({
      where: { id: escrowId, company_id: req.user.id },
      include: [{ model: User, as: 'worker' }, { model: Job, as: 'job' }],
      transaction,
      lock: true,
    });

    if (!escrow) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Escrow transaction not found.' });
    }

    if (escrow.status !== 'funded') {
      await transaction.rollback();
      return res.status(400).json({ message: 'Only funded escrow can be released.' });
    }

    escrow.worker.wallet_balance += escrow.worker_payout;
    await escrow.worker.save({ transaction });

    escrow.status = 'released';
    await escrow.save({ transaction });

    if (escrow.job) {
      escrow.job.status = 'completed';
      await escrow.job.save({ transaction });
    }

    await Notification.create({
      user_id: escrow.worker.id,
      title: 'Escrow Released',
      content: `Payment released. You received ${escrow.worker_payout.toFixed(2)} credits.`,
    }, { transaction });

    await transaction.commit();

    return res.json({
      message: 'Escrow released to worker.',
      worker_wallet_balance: escrow.worker.wallet_balance,
      escrow,
    });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({ message: 'Failed to release escrow.', error: error.message });
  }
}

async function rejectWorker(req, res) {
    const transaction = await sequelize.transaction();
    try {
        const { applicationId } = req.params;
        const { reason } = req.body;

        const application = await Application.findByPk(applicationId, {
            include: [{ model: Job, as: 'job' }, { model: User, as: 'worker' }],
            transaction,
            lock: true,
        });

        if (!application || application.job.company_id !== req.user.id) {
            await transaction.rollback();
            return res.status(404).json({ message: 'Application not found.' });
        }

        if (application.status === 'approved' || application.status === 'rejected') {
            await transaction.rollback();
            return res.status(400).json({ message: 'Cannot reject an already approved or rejected application.' });
        }

        application.status = 'rejected';
        application.rejection_reason = reason; // Store the rejection reason
        await application.save({ transaction });

        await Notification.create({
            user_id: application.worker.id,
            title: 'Application Rejected',
            content: `Your application for ${application.job.title} was rejected. Reason: ${reason}`,
        }, { transaction });

        await transaction.commit();

        return res.json({ message: 'Worker rejected successfully.', application });
    } catch (error) {
        await transaction.rollback();
        return res.status(500).json({ message: 'Failed to reject worker.', error: error.message });
    }
}

async function cancelApproval(req, res) {
  const transaction = await sequelize.transaction();
  try {
    const { applicationId } = req.params;

    const application = await Application.findByPk(applicationId, {
      include: [{ model: Job, as: 'job', lock: true }, { model: User, as: 'worker' }],
      transaction,
      lock: true,
    });

    if (!application || application.job.company_id !== req.user.id) {
      await transaction.rollback();
      return res.status(404).json({ message: 'Application not found.' });
    }

    if (application.status !== 'approved') {
      await transaction.rollback();
      return res.status(400).json({ message: 'Application is not approved.' });
    }

    // Check 1 hour limit
    const ONE_HOUR = 60 * 60 * 1000;
    const timeSinceApproval = new Date() - new Date(application.updatedAt);
    
    if (timeSinceApproval > ONE_HOUR) {
      await transaction.rollback();
      return res.status(400).json({ message: 'Cannot cancel approval after 1 hour.' });
    }

    application.status = 'cancelled';
    await application.save({ transaction });

    if (application.job.hired_count > 0) application.job.hired_count -= 1;
    if (application.job.status === 'completed' || application.job.status === 'closed') {
        application.job.status = application.job.hired_count > 0 ? 'in_progress' : 'open';
    }
    await application.job.save({ transaction });

    await transaction.commit();

    const updatedJob = await Job.findByPk(application.job.id);

    return res.json({ message: 'Approval cancelled.', application, job: updatedJob });
  } catch (error) {
    await transaction.rollback();
    return res.status(500).json({ message: 'Failed to cancel approval.', error: error.message });
  }
}

module.exports = {
    createJob,
    getCompanyJobs,
    getApplicants,
    approveWorker,
    updateJobStatus,
    rejectWorker,
    fundEscrow,
    releaseEscrow,
    cancelApproval,
};
