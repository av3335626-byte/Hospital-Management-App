import express from 'express';

import {
  changePassword,
  getMe,
  login,
  register,
  updateProfile,
} from '../authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.put('/change-password', protect, changePassword);
router.put('/profile', protect, updateProfile);

export default router;
