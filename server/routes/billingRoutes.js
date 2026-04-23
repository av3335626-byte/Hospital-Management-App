import express from 'express';
import asyncHandler from 'express-async-handler';
import { Bill, Payment } from '../models/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/billing/bills
router.get('/bills', protect, asyncHandler(async (req, res) => {
  const { status, patientId } = req.query;
  const query = {};
  if (status) query.status = status;
  if (patientId) query.patientId = patientId;
  const bills = await Bill.find(query)
    .populate('patientId', 'name patientId phone')
    .sort({ createdAt: -1 });
  res.json({ success: true, bills });
}));

// POST /api/billing/bills
router.post('/bills', protect, asyncHandler(async (req, res) => {
  const billData = { ...req.body, generatedBy: req.user._id };
  // Auto-calc item totals
  if (billData.items) {
    billData.items = billData.items.map(item => ({
      ...item,
      total: (item.quantity || 1) * (item.unitPrice || 0),
    }));
  }
  const bill = await Bill.create(billData);
  const populated = await Bill.findById(bill._id).populate('patientId', 'name patientId phone');
  res.status(201).json({ success: true, message: 'Bill generated', bill: populated });
}));

// PUT /api/billing/bills/:id
router.put('/bills/:id', protect, asyncHandler(async (req, res) => {
  if (req.body.items) {
    req.body.items = req.body.items.map(item => ({
      ...item,
      total: (item.quantity || 1) * (item.unitPrice || 0),
    }));
  }
  const bill = await Bill.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate('patientId', 'name patientId phone');
  if (!bill) { res.status(404); throw new Error('Bill not found'); }
  res.json({ success: true, bill });
}));

// POST /api/billing/payments
router.post('/payments', protect, asyncHandler(async (req, res) => {
  const payment = await Payment.create({ ...req.body, receivedBy: req.user._id });
  
  // Update bill paid amount and status
  const bill = await Bill.findById(req.body.billId);
  if (bill) {
    bill.paidAmount += payment.amount;
    if (bill.paidAmount >= bill.totalAmount) bill.status = 'paid';
    else if (bill.paidAmount > 0) bill.status = 'partial';
    await bill.save();
  }
  
  res.status(201).json({ success: true, message: 'Payment recorded', payment });
}));

// GET /api/billing/bills/:id/payments
router.get('/bills/:id/payments', protect, asyncHandler(async (req, res) => {
  const payments = await Payment.find({ billId: req.params.id }).sort({ paidAt: -1 });
  res.json({ success: true, payments });
}));

export default router;
