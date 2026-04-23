import express from 'express';
import asyncHandler from 'express-async-handler';
import { Doctor, User } from '../models/index.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/doctors
router.get('/', protect, asyncHandler(async (req, res) => {
  const { department, specialization, search, available } = req.query;
  const query = {};
  if (department) query.department = { $regex: department, $options: 'i' };
  if (specialization) query.specialization = { $regex: specialization, $options: 'i' };
  if (available !== undefined) query.isAvailable = available === 'true';
  
  let doctors = await Doctor.find(query).populate('userId', 'name email phone profilePhoto isActive').sort({ createdAt: -1 });
  
  if (search) {
    doctors = doctors.filter(d => 
      d.userId?.name?.toLowerCase().includes(search.toLowerCase()) ||
      d.specialization?.toLowerCase().includes(search.toLowerCase()) ||
      d.department?.toLowerCase().includes(search.toLowerCase())
    );
  }
  
  res.json({ success: true, doctors });
}));

// POST /api/doctors
router.post('/', protect, adminOnly, asyncHandler(async (req, res) => {
  const { name, email, password, phone, specialization, department, qualifications, consultationFee, experience, licenseNo } = req.body;
  
  const existingUser = await User.findOne({ email });
  if (existingUser) { res.status(400); throw new Error('Email already registered'); }
  
  const user = await User.create({ name, email, password: password || 'doctor123', role: 'doctor', phone });
  const doctor = await Doctor.create({
    userId: user._id,
    employeeId: `DOC-${Date.now()}`,
    specialization, department,
    qualifications: qualifications || [],
    consultationFee: consultationFee || 500,
    experience: experience || 0,
    licenseNo,
  });
  
  const populated = await Doctor.findById(doctor._id).populate('userId', 'name email phone profilePhoto');
  res.status(201).json({ success: true, message: 'Doctor added successfully', doctor: populated });
}));

// GET /api/doctors/:id
router.get('/:id', protect, asyncHandler(async (req, res) => {
  const doctor = await Doctor.findById(req.params.id).populate('userId', 'name email phone profilePhoto isActive');
  if (!doctor) { res.status(404); throw new Error('Doctor not found'); }
  res.json({ success: true, doctor });
}));

// PUT /api/doctors/:id
router.put('/:id', protect, asyncHandler(async (req, res) => {
  const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('userId', 'name email phone profilePhoto');
  if (!doctor) { res.status(404); throw new Error('Doctor not found'); }
  res.json({ success: true, doctor });
}));

export default router;
