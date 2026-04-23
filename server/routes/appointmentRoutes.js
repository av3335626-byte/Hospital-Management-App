import express from 'express';
import asyncHandler from 'express-async-handler';
import { Appointment, Doctor, Patient } from '../models/index.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// GET /api/appointments
router.get('/', protect, asyncHandler(async (req, res) => {
  const { date, doctorId, patientId, status, type } = req.query;
  const query = {};
  if (doctorId) query.doctorId = doctorId;
  if (patientId) query.patientId = patientId;
  if (status) query.status = status;
  if (type) query.type = type;
  if (date) {
    const start = new Date(date); start.setHours(0,0,0,0);
    const end = new Date(date); end.setHours(23,59,59,999);
    query.date = { $gte: start, $lte: end };
  }
  
  const appointments = await Appointment.find(query)
    .populate({ path: 'patientId', select: 'name patientId phone dob gender' })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization department userId' })
    .sort({ date: -1, timeSlot: 1 });
  
  res.json({ success: true, appointments });
}));

// POST /api/appointments
router.post('/', protect, asyncHandler(async (req, res) => {
  const { patientId, doctorId, date, timeSlot, type, reason, notes } = req.body;
  
  const patient = await Patient.findById(patientId);
  if (!patient) { res.status(404); throw new Error('Patient not found'); }
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) { res.status(404); throw new Error('Doctor not found'); }
  
  const appointment = await Appointment.create({
    patientId, doctorId, date, timeSlot, type: type || 'opd', reason, notes, createdBy: req.user._id,
  });
  
  const populated = await Appointment.findById(appointment._id)
    .populate({ path: 'patientId', select: 'name patientId phone' })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  
  req.io?.emit('appointment:new', { id: appointment.appointmentId });
  res.status(201).json({ success: true, message: 'Appointment booked', appointment: populated });
}));

// PUT /api/appointments/:id
router.put('/:id', protect, asyncHandler(async (req, res) => {
  const appointment = await Appointment.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    .populate({ path: 'patientId', select: 'name patientId phone' })
    .populate({ path: 'doctorId', populate: { path: 'userId', select: 'name' }, select: 'specialization userId' });
  if (!appointment) { res.status(404); throw new Error('Appointment not found'); }
  res.json({ success: true, appointment });
}));

// DELETE /api/appointments/:id
router.delete('/:id', protect, asyncHandler(async (req, res) => {
  const apt = await Appointment.findByIdAndUpdate(req.params.id, { status: 'cancelled' }, { new: true });
  if (!apt) { res.status(404); throw new Error('Appointment not found'); }
  res.json({ success: true, message: 'Appointment cancelled' });
}));

export default router;
