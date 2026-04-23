// server/controllers/authController.js
import asyncHandler from 'express-async-handler';
import { AuditLog, Doctor, Patient, User } from './models/index.js';
import { generateToken } from './utils/generateToken.js';

// ─── @desc    Register a new user (Admin only in production)
// ─── @route   POST /api/auth/register
// ─── @access  Public (or Admin-only behind protect+adminOnly)
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone } = req.body;

  const exists = await User.findOne({ email });
  if (exists) {
    res.status(400);
    throw new Error('User with this email already exists');
  }

  const user = await User.create({ name, email, password, role, phone });

  // If doctor role, create a doctor profile stub
  if (role === 'doctor') {
    await Doctor.create({
      userId: user._id,
      specialization: req.body.specialization || 'General',
      department: req.body.department || 'General',
      employeeId: `DOC-${Date.now()}`,
    });
  }

  const token = generateToken(user._id);

  await AuditLog.create({
    userId: user._id,
    action: 'REGISTER',
    module: 'auth',
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  });
});

// ─── @desc    Login
// ─── @route   POST /api/auth/login
// ─── @access  Public
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!user.isActive) {
    res.status(401);
    throw new Error('Your account has been deactivated. Contact admin.');
  }

  user.lastLogin = new Date();
  await user.save({ validateBeforeSave: false });

  const token = generateToken(user._id);

  await AuditLog.create({
    userId: user._id,
    action: 'LOGIN',
    module: 'auth',
    ipAddress: req.ip,
    userAgent: req.headers['user-agent'],
  });

  // Fetch role-specific profile
  let profile = null;
  if (user.role === 'doctor') {
    profile = await Doctor.findOne({ userId: user._id });
  } else if (user.role === 'patient') {
    profile = await Patient.findOne({ userId: user._id });
  }

  res.json({
    success: true,
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      profilePhoto: user.profilePhoto,
    },
    profile,
  });
});

// ─── @desc    Get current user profile
// ─── @route   GET /api/auth/me
// ─── @access  Private
export const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  let profile = null;
  if (user.role === 'doctor') {
    profile = await Doctor.findOne({ userId: user._id });
  } else if (user.role === 'patient') {
    profile = await Patient.findOne({ userId: user._id });
  }

  res.json({ success: true, user, profile });
});

// ─── @desc    Change password
// ─── @route   PUT /api/auth/change-password
// ─── @access  Private
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    res.status(400);
    throw new Error('Current password is incorrect');
  }

  user.password = newPassword;
  await user.save();

  res.json({ success: true, message: 'Password updated successfully' });
});

// ─── @desc    Update profile (name, phone, photo)
// ─── @route   PUT /api/auth/profile
// ─── @access  Private
export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, profilePhoto } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name, phone, profilePhoto },
    { new: true, runValidators: true }
  );
  res.json({ success: true, user });
});
