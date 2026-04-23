import express from 'express';
import asyncHandler from 'express-async-handler';
import { Ward, Bed, IpdAdmission } from '../models/index.js';
import { protect, adminOnly } from '../middleware/auth.js';

const router = express.Router();

// GET /api/ipd/wards
router.get('/wards', protect, asyncHandler(async (_req, res) => {
  const wards = await Ward.find({ isActive: true }).sort({ name: 1 });
  const wardsWithBeds = await Promise.all(wards.map(async (w) => {
    const totalBeds = await Bed.countDocuments({ wardId: w._id });
    const occupiedBeds = await Bed.countDocuments({ wardId: w._id, status: 'occupied' });
    const availableBeds = await Bed.countDocuments({ wardId: w._id, status: 'available' });
    return { ...w.toObject(), totalBeds, occupiedBeds, availableBeds };
  }));
  res.json({ success: true, wards: wardsWithBeds });
}));

// POST /api/ipd/wards
router.post('/wards', protect, adminOnly, asyncHandler(async (req, res) => {
  const ward = await Ward.create(req.body);
  res.status(201).json({ success: true, message: 'Ward created', ward });
}));

// GET /api/ipd/beds
router.get('/beds', protect, asyncHandler(async (req, res) => {
  const { wardId, status } = req.query;
  const query = {};
  if (wardId) query.wardId = wardId;
  if (status) query.status = status;
  const beds = await Bed.find(query)
    .populate('wardId', 'name type floor chargePerDay')
    .populate('currentPatientId', 'name patientId')
    .sort({ bedNumber: 1 });
  res.json({ success: true, beds });
}));

// GET /api/ipd/admissions
router.get('/admissions', protect, asyncHandler(async (req, res) => {
  const { status } = req.query;
  const query = {};
  if (status) query.status = status;
  const admissions = await IpdAdmission.find(query)
    .populate('patientId', 'name patientId phone dob gender')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' })
    .populate('wardId', 'name type floor')
    .populate('bedId', 'bedNumber')
    .sort({ admissionDate: -1 });
  res.json({ success: true, admissions });
}));

// POST /api/ipd/admissions
router.post('/admissions', protect, asyncHandler(async (req, res) => {
  const { patientId, doctorId, wardId, bedId, admissionReason, diagnosis } = req.body;
  
  const bed = await Bed.findById(bedId);
  if (!bed || bed.status !== 'available') { res.status(400); throw new Error('Bed is not available'); }
  
  const admission = await IpdAdmission.create({
    patientId, doctorId, wardId, bedId, admissionReason, diagnosis: diagnosis || [],
  });
  
  await Bed.findByIdAndUpdate(bedId, { status: 'occupied', currentPatientId: patientId, admissionId: admission._id });
  
  const populated = await IpdAdmission.findById(admission._id)
    .populate('patientId', 'name patientId')
    .populate('wardId', 'name type')
    .populate('bedId', 'bedNumber');
  
  req.io?.emit('ipd:admission', { id: admission.admissionId });
  res.status(201).json({ success: true, message: 'Patient admitted', admission: populated });
}));

// PUT /api/ipd/admissions/:id (discharge)
router.put('/admissions/:id', protect, asyncHandler(async (req, res) => {
  const admission = await IpdAdmission.findById(req.params.id);
  if (!admission) { res.status(404); throw new Error('Admission not found'); }
  
  if (req.body.status === 'discharged' && admission.status === 'admitted') {
    req.body.dischargeDate = new Date();
    await Bed.findByIdAndUpdate(admission.bedId, { status: 'available', currentPatientId: null, admissionId: null });
  }
  
  const updated = await IpdAdmission.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('patientId', 'name patientId')
    .populate('wardId', 'name type')
    .populate('bedId', 'bedNumber');
  
  res.json({ success: true, admission: updated });
}));

// PUT /api/ipd/beds/:id
router.put('/beds/:id', protect, asyncHandler(async (req, res) => {
  const bed = await Bed.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('wardId', 'name type')
    .populate('currentPatientId', 'name patientId');
  if (!bed) { res.status(404); throw new Error('Bed not found'); }
  res.json({ success: true, bed });
}));

export default router;
