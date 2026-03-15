// Company routes protected by company role checks.
const express = require('express');
const auth = require('../middleware/auth');
const authorizeRole = require('../middleware/authorizeRole');
const {
  createJob,
  getCompanyJobs,
  getApplicants,
  approveWorker,
  rejectWorker,
  cancelApproval,
  updateJobStatus,
  fundEscrow,
  releaseEscrow,
} = require('../controllers/companyController');
const { getAllWorkers } = require('../controllers/workerSearchController'); // Import new controller

const router = express.Router();

router.use(auth, authorizeRole('company'));

router.post('/jobs', createJob);
router.get('/jobs', getCompanyJobs);
router.get('/jobs/:jobId/applicants', getApplicants);
router.get('/workers', getAllWorkers); // Add new route
router.patch('/applications/:applicationId/approve', approveWorker);
router.patch('/applications/:applicationId/reject', rejectWorker);
router.patch('/applications/:applicationId/cancel-approval', cancelApproval);
router.patch('/jobs/:jobId/status', updateJobStatus);
router.post('/escrow/pay', fundEscrow);
router.post('/escrow/:escrowId/release', releaseEscrow);

module.exports = router;
