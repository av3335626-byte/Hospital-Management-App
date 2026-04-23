import express from 'express';

import {
  createPatient,
  deletePatient,
  getPatient,
  getPatientHistory,
  getPatients,
  updatePatient,
} from '../patientControllers.js';
import { adminOnly, doctorOrAdmin, protect } from '../middleware/auth.js';

const router = express.Router();

router.route('/')
  .get(protect, getPatients)
  .post(protect, createPatient);

router.get('/:id/history', protect, doctorOrAdmin, getPatientHistory);

router.route('/:id')
  .get(protect, getPatient)
  .put(protect, updatePatient)
  .delete(protect, adminOnly, deletePatient);

export default router;
