import express from 'express';
import asyncHandler from 'express-async-handler';
import { LabTestOrder, LabResult } from '../models/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/lab/orders
router.get('/orders', protect, asyncHandler(async (req, res) => {
  const { status, patientId } = req.query;
  const query = {};
  if (status) query.status = status;
  if (patientId) query.patientId = patientId;
  const orders = await LabTestOrder.find(query)
    .populate('patientId', 'name patientId phone')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' })
    .sort({ orderedAt: -1 });
  res.json({ success: true, orders });
}));

// POST /api/lab/orders
router.post('/orders', protect, asyncHandler(async (req, res) => {
  const order = await LabTestOrder.create(req.body);
  const populated = await LabTestOrder.findById(order._id)
    .populate('patientId', 'name patientId')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  req.io?.emit('lab:newOrder', { id: order.testId });
  res.status(201).json({ success: true, message: 'Lab order created', order: populated });
}));

// PUT /api/lab/orders/:id
router.put('/orders/:id', protect, asyncHandler(async (req, res) => {
  if (req.body.status === 'sample_collected') req.body.sampleCollectedAt = new Date();
  const order = await LabTestOrder.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('patientId', 'name patientId')
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  if (!order) { res.status(404); throw new Error('Order not found'); }
  res.json({ success: true, order });
}));

// POST /api/lab/results
router.post('/results', protect, asyncHandler(async (req, res) => {
  const result = await LabResult.create({ ...req.body, verifiedBy: req.user._id });
  await LabTestOrder.findByIdAndUpdate(req.body.testOrderId, { status: 'completed' });
  res.status(201).json({ success: true, message: 'Lab results saved', result });
}));

// GET /api/lab/results/:orderId
router.get('/results/:orderId', protect, asyncHandler(async (req, res) => {
  const results = await LabResult.find({ testOrderId: req.params.orderId })
    .populate('patientId', 'name patientId');
  res.json({ success: true, results });
}));

export default router;
