const { User } = require('../models');

// A simple controller to get all users with the 'worker' role.
async function getAllWorkers(req, res) {
  try {
    const workers = await User.findAll({
      where: { role: 'worker' },
      attributes: ['id', 'name', 'email', 'phone', 'rating'],
      order: [['rating', 'DESC']],
    });
    return res.json({ workers });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to fetch workers.', error: error.message });
  }
}

module.exports = {
  getAllWorkers,
};