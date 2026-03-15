// Application entry point for FICA Temp Job Marketplace.
require('dotenv').config();
const express = require('express');
const path = require('path');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const { sequelize, User } = require('./server/models');

const authRoutes = require('./server/routes/authRoutes');
const companyRoutes = require('./server/routes/companyRoutes');
const workerRoutes = require('./server/routes/workerRoutes');
const commonRoutes = require('./server/routes/commonRoutes');

const app = express();
const PORT = process.env.PORT || 3001; // Changed port to 3001 to avoid conflict

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve frontend static assets.
app.use('/public', express.static(path.join(__dirname, 'public')));

// Health endpoint for uptime checks.
app.get('/health', (req, res) => {
  res.json({ status: 'ok', app: 'FICA Temp Job Marketplace' });
});

// API endpoints.
app.use('/api/auth', authRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/worker', workerRoutes);
app.use('/api', commonRoutes);

// Middleware xác thực và phân quyền người lao động
const authenticateWorker = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Cần đăng nhập để thực hiện' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fica_secret');
    if (decoded.role !== 'worker') return res.status(403).json({ message: 'Chỉ dành cho người lao động' });
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Phiên làm việc hết hạn, vui lòng đăng nhập lại' });
  }
};

// Middleware xác thực và phân quyền doanh nghiệp
const authenticateCompany = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ message: 'Cần đăng nhập để thực hiện' });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fica_secret');
    if (decoded.role !== 'company') return res.status(403).json({ message: 'Chỉ dành cho doanh nghiệp' });
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Phiên làm việc hết hạn, vui lòng đăng nhập lại' });
  }
};

// Route nạp tiền cho doanh nghiệp
app.post('/api/company/deposit', authenticateCompany, async (req, res) => {
  try {
    const { amount } = req.body;
    const user = await User.findByPk(req.user.id);
    await user.increment('wallet_balance', { by: amount });
    const updatedUser = await user.reload();
    res.json({ message: 'Nạp tiền thành công', balance: updatedUser.wallet_balance });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi nạp tiền: ' + error.message });
  }
});

// Route cập nhật hồ sơ người lao động
app.patch('/api/profile/worker', authenticateWorker, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id);
    if (!user) return res.status(404).json({ message: 'Người dùng không tồn tại' });

    // Chỉ cho phép cập nhật các trường thông tin hồ sơ
    const { 
      name, avatar_url, work_experience, skills, 
      personal_description, available_time_start, 
      available_time_end, available_days 
    } = req.body;

    const updatedUser = await user.update({
      name, avatar_url, work_experience, skills, 
      personal_description, available_time_start, 
      available_time_end, available_days
    });

    const { password, ...safeUser } = updatedUser.toJSON();
    res.json({ message: 'Cập nhật hồ sơ thành công', user: safeUser });
  } catch (error) {
    res.status(500).json({ message: 'Lỗi cập nhật hồ sơ: ' + error.message });
  }
});

// Render main frontend page.
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

// Generic not-found handler.
app.use((req, res) => {
  res.status(404).json({ message: 'Route not found.' });
});

// Generic error handler.
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ message: 'Internal server error.' });
});

async function start() {
  try {
    await sequelize.sync();
    app.listen(PORT, () => {
      console.log(`FICA server running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Failed to initialize server:', error);
    process.exit(1);
  }
}

start();
