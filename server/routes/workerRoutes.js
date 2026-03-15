// Worker routes protected by worker role checks.
const express = require('express');
const auth = require('../middleware/auth');
const authorizeRole = require('../middleware/authorizeRole');
const {
  jobDetail,
  applyJob,
  cancelApplication,
  appliedJobs,
  getCurrentJobs,
  addRating,
} = require('../controllers/workerController');

const router = express.Router();

router.use(auth, authorizeRole('worker'));

router.get('/jobs/:jobId', jobDetail);
router.post('/jobs/:jobId/apply', applyJob);
router.patch('/jobs/:jobId/cancel', cancelApplication);
router.get('/applied-jobs', appliedJobs);
router.get('/current-jobs', getCurrentJobs);
router.post('/ratings', addRating);

module.exports = router;
