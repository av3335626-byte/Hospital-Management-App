import express from 'express';
import asyncHandler from 'express-async-handler';
import { Medicine, Prescription, Dispensing } from '../models/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/pharmacy/medicines
router.get('/medicines', protect, asyncHandler(async (req, res) => {
  const { search, category, lowStock } = req.query;
  const query = { isActive: true };
  if (category) query.category = { $regex: category, $options: 'i' };
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { genericName: { $regex: search, $options: 'i' } },
      { brand: { $regex: search, $options: 'i' } },
    ];
  }
  if (lowStock === 'true') query.$expr = { $lte: ['$stock', '$minStockAlert'] };
  const medicines = await Medicine.find(query).sort({ name: 1 });
  res.json({ success: true, medicines });
}));

// POST /api/pharmacy/medicines
router.post('/medicines', protect, asyncHandler(async (req, res) => {
  const medicine = await Medicine.create(req.body);
  res.status(201).json({ success: true, message: 'Medicine added', medicine });
}));

// PUT /api/pharmacy/medicines/:id
router.put('/medicines/:id', protect, asyncHandler(async (req, res) => {
  const medicine = await Medicine.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!medicine) { res.status(404); throw new Error('Medicine not found'); }
  res.json({ success: true, medicine });
}));

// GET /api/pharmacy/prescriptions (undispensed)
router.get('/prescriptions', protect, asyncHandler(async (_req, res) => {
  const prescriptions = await Prescription.find({ isDispensed: false })
    .populate('patientId', 'name patientId phone')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' })
    .sort({ date: -1 });
  res.json({ success: true, prescriptions });
}));

// POST /api/pharmacy/dispense
router.post('/dispense', protect, asyncHandler(async (req, res) => {
  const { prescriptionId, medicines } = req.body;
  const prescription = await Prescription.findById(prescriptionId);
  if (!prescription) { res.status(404); throw new Error('Prescription not found'); }
  
  // Decrement stock for each medicine
  for (const med of medicines) {
    if (med.medicineId) {
      await Medicine.findByIdAndUpdate(med.medicineId, { $inc: { stock: -med.quantity } });
    }
  }
  
  const dispensing = await Dispensing.create({
    prescriptionId,
    patientId: prescription.patientId,
    dispensedBy: req.user._id,
    medicines,
    totalAmount: medicines.reduce((sum, m) => sum + (m.total || 0), 0),
  });
  
  await Prescription.findByIdAndUpdate(prescriptionId, { isDispensed: true, dispensedAt: new Date() });
  
  res.status(201).json({ success: true, message: 'Prescription dispensed', dispensing });
}));

export default router;
