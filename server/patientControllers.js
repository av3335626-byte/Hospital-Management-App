import asyncHandler from 'express-async-handler';

import {
  Bill,
  IpdAdmission,
  LabResult,
  OpdVisit,
  Patient,
  Prescription,
} from './models/index.js';

export const getPatients = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 20,
    search,
    bloodGroup,
    gender,
    isActive = true,
  } = req.query;

  const query = { isActive };

  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { patientId: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }

  if (bloodGroup) query.bloodGroup = bloodGroup;
  if (gender) query.gender = gender;

  const total = await Patient.countDocuments(query);
  const patients = await Patient.find(query)
    .populate('registeredBy', 'name')
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  res.json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    patients,
  });
});

export const createPatient = asyncHandler(async (req, res) => {
  const patientData = { ...req.body, registeredBy: req.user._id };
  const patient = await Patient.create(patientData);

  res.status(201).json({
    success: true,
    message: 'Patient registered successfully',
    patient,
  });

  req.io?.emit('patient:new', { patientId: patient.patientId, name: patient.name });
});

export const getPatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findById(req.params.id)
    .populate('registeredBy', 'name email');

  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  res.json({ success: true, patient });
});

export const updatePatient = asyncHandler(async (req, res) => {
  const patient = await Patient.findByIdAndUpdate(
    req.params.id,
    req.body,
    { new: true, runValidators: true }
  );

  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  res.json({ success: true, patient });
});

export const getPatientHistory = asyncHandler(async (req, res) => {
  const patientId = req.params.id;

  const [patient, opdVisits, ipdAdmissions, prescriptions, labResults, bills] = await Promise.all([
    Patient.findById(patientId),
    OpdVisit.find({ patientId }).populate('doctorId', 'userId specialization')
      .sort({ visitDate: -1 }).limit(10),
    IpdAdmission.find({ patientId }).populate('wardId bedId doctorId')
      .sort({ admissionDate: -1 }).limit(10),
    Prescription.find({ patientId }).sort({ date: -1 }).limit(10),
    LabResult.find({ patientId }).sort({ completedAt: -1 }).limit(10),
    Bill.find({ patientId }).sort({ createdAt: -1 }).limit(10),
  ]);

  if (!patient) {
    res.status(404);
    throw new Error('Patient not found');
  }

  res.json({
    success: true,
    history: { patient, opdVisits, ipdAdmissions, prescriptions, labResults, bills },
  });
});

export const deletePatient = asyncHandler(async (req, res) => {
  await Patient.findByIdAndUpdate(req.params.id, { isActive: false });
  res.json({ success: true, message: 'Patient deactivated' });
});
