// Application model links workers to jobs with application status.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const Application = sequelize.define('Application', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  status: {
    type: DataTypes.ENUM('applied', 'cancelled', 'approved', 'rejected'),
    allowNull: false,
    defaultValue: 'applied',
  },
}, {
  tableName: 'APPLICATIONS',
  timestamps: true,
});

module.exports = Application;
