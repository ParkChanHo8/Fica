// Escrow transactions implement FICA hold/release payment flow.
const { DataTypes } = require('sequelize');
const sequelize = require('../config/db');

const EscrowTransaction = sequelize.define('EscrowTransaction', {
  id: {
    type: DataTypes.INTEGER,
    autoIncrement: true,
    primaryKey: true,
  },
  company_amount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  held_amount: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  worker_payout: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  company_fee: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  worker_fee: {
    type: DataTypes.FLOAT,
    allowNull: false,
  },
  status: {
    type: DataTypes.ENUM('funded', 'released', 'cancelled'),
    allowNull: false,
    defaultValue: 'funded',
  },
}, {
  tableName: 'ESCROW_TRANSACTIONS',
  timestamps: true,
});

module.exports = EscrowTransaction;
