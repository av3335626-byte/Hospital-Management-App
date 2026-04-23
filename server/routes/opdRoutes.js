import express from 'express';
import asyncHandler from 'express-async-handler';
import { OpdVisit, Prescription } from '../models/index.js';
import { protect, doctorOrAdmin } from '../middleware/auth.js';

const router = express.Router();

// GET /api/opd
router.get('/', protect, asyncHandler(async (req, res) => {
  const { status, doctorId, date } = req.query;
  const query = {};
  if (status) query.status = status;
  if (doctorId) query.doctorId = doctorId;
  if (date) {
    const start = new Date(date); start.setHours(0,0,0,0);
    const end = new Date(date); end.setHours(23,59,59,999);
    query.visitDate = { $gte: start, $lte: end };
  }
  const visits = await OpdVisit.find(query)
    .populate({ path: 'patientId', select: 'name patientId phone dob gender' })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' })
    .sort({ visitDate: -1 });
  res.json({ success: true, visits });
}));

// POST /api/opd
router.post('/', protect, doctorOrAdmin, asyncHandler(async (req, res) => {
  const visit = await OpdVisit.create(req.body);
  const populated = await OpdVisit.findById(visit._id)
    .populate({ path: 'patientId', select: 'name patientId' })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  res.status(201).json({ success: true, message: 'OPD visit created', visit: populated });
}));

// PUT /api/opd/:id
router.put('/:id', protect, doctorOrAdmin, asyncHandler(async (req, res) => {
  const visit = await OpdVisit.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate({ path: 'patientId', select: 'name patientId' })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  if (!visit) { res.status(404); throw new Error('Visit not found'); }
  res.json({ success: true, visit });
}));

// POST /api/opd/:id/prescription
router.post('/:id/prescription', protect, doctorOrAdmin, asyncHandler(async (req, res) => {
  const visit = await OpdVisit.findById(req.params.id);
  if (!visit) { res.status(404); throw new Error('Visit not found'); }
  
  const prescription = await Prescription.create({
    patientId: visit.patientId,
    doctorId: visit.doctorId,
    visitId: visit._id,
    visitType: 'opd',
    medicines: req.body.medicines || [],
    notes: req.body.notes,
  });
  
  res.status(201).json({ success: true, message: 'Prescription created', prescription });
}));

export default router;
