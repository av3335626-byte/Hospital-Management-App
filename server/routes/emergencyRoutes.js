import express from 'express';
import asyncHandler from 'express-async-handler';
import { Emergency } from '../models/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/emergency
router.get('/', protect, asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = {};
  if (status) query.status = status;
  else query.status = { $in: ['triaged', 'under_treatment', 'stabilized'] };
  
  const cases = await Emergency.find(query)
    .populate('patientId', 'name patientId phone dob gender')
    .populate({ path: 'assignedDoctor', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' })
    .sort({ arrivalTime: -1 });
  res.json({ success: true, cases });
}));

// POST /api/emergency
router.post('/', protect, asyncHandler(async (req, res) => {
  const emergencyCase = await Emergency.create(req.body);
  const populated = await Emergency.findById(emergencyCase._id)
    .populate('patientId', 'name patientId')
    .populate({ path: 'assignedDoctor', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  req.io?.emit('emergency:new', { id: emergencyCase.caseId, triageLevel: emergencyCase.triageLevel });
  res.status(201).json({ success: true, message: 'Emergency case registered', case: populated });
}));

// PUT /api/emergency/:id
router.put('/:id', protect, asyncHandler(async (req, res) => {
  if (req.body.triageLevel && !req.body.triageTime) req.body.triageTime = new Date();
  const emergencyCase = await Emergency.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('patientId', 'name patientId')
    .populate({ path: 'assignedDoctor', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  if (!emergencyCase) { res.status(404); throw new Error('Case not found'); }
  req.io?.emit('emergency:update', { id: emergencyCase.caseId, status: emergencyCase.status });
  res.json({ success: true, case: emergencyCase });
}));

export default router;
