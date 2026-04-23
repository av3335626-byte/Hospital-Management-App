// server/models/index.js — All Mongoose Models

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const { Schema, model, Types } = mongoose;

// ─── USER ─────────────────────────────────────────────────────────────────────

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true, minlength: 6 },
  role: {
    type: String,
    enum: ['admin', 'doctor', 'nurse', 'patient', 'receptionist', 'lab_tech', 'pharmacist'],
    required: true,
  },
  phone: { type: String },
  profilePhoto: { type: String },
  isActive: { type: Boolean, default: true },
  lastLogin: { type: Date },
  refreshToken: { type: String },
}, { timestamps: true });

userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.matchPassword = function (entered) {
  return bcrypt.compare(entered, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshToken;
  return obj;
};

export const User = model('User', userSchema);

// ─── PATIENT ──────────────────────────────────────────────────────────────────

const patientSchema = new Schema({
  patientId: { type: String, unique: true }, // auto-generated PAT-YYYY-NNNN
  userId: { type: Types.ObjectId, ref: 'User' },
  name: { type: String, required: true },
  dob: { type: Date, required: true },
  gender: { type: String, enum: ['male', 'female', 'other'], required: true },
  bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] },
  phone: { type: String, required: true },
  email: { type: String },
  emergencyContact: {
    name: String,
    phone: String,
    relation: String,
  },
  address: {
    street: String,
    city: String,
    state: String,
    zip: String,
    country: { type: String, default: 'India' },
  },
  allergies: [String],
  chronicConditions: [String],
  insuranceDetails: {
    provider: String,
    policyNo: String,
    validTill: Date,
  },
  registeredBy: { type: Types.ObjectId, ref: 'User' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

// Auto-generate patientId
patientSchema.pre('save', async function () {
  if (this.isNew) {
    const year = new Date().getFullYear();
    const count = await Patient.countDocuments();
    this.patientId = `PAT-${year}-${String(count + 1).padStart(4, '0')}`;
  }
});

// Virtual: age
patientSchema.virtual('age').get(function () {
  const diff = Date.now() - this.dob.getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25));
});

export const Patient = model('Patient', patientSchema);

// ─── DOCTOR ───────────────────────────────────────────────────────────────────

const scheduleSlotSchema = new Schema({
  day: { type: String, enum: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] },
  startTime: String,
  endTime: String,
  maxAppointments: { type: Number, default: 20 },
  slotDuration: { type: Number, default: 15 }, // minutes
}, { _id: false });

const doctorSchema = new Schema({
  userId: { type: Types.ObjectId, ref: 'User', required: true },
  employeeId: { type: String, unique: true },
  specialization: { type: String, required: true },
  department: { type: String, required: true },
  qualifications: [String],
  consultationFee: { type: Number, default: 0 },
  schedule: [scheduleSlotSchema],
  experience: { type: Number, default: 0 }, // years
  licenseNo: { type: String },
  isAvailable: { type: Boolean, default: true },
  avgRating: { type: Number, default: 0 },
  totalReviews: { type: Number, default: 0 },
}, { timestamps: true });

export const Doctor = model('Doctor', doctorSchema);

// ─── APPOINTMENT ──────────────────────────────────────────────────────────────

const appointmentSchema = new Schema({
  appointmentId: { type: String, unique: true },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
  date: { type: Date, required: true },
  timeSlot: { type: String, required: true }, // "09:00"
  type: { type: String, enum: ['opd', 'ipd', 'emergency', 'telemedicine'], default: 'opd' },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'in-progress', 'completed', 'cancelled', 'no-show'],
    default: 'pending',
  },
  reason: { type: String },
  notes: { type: String },
  followUpDate: { type: Date },
  tokenNumber: { type: Number },
  createdBy: { type: Types.ObjectId, ref: 'User' },
}, { timestamps: true });

appointmentSchema.pre('save', async function () {
  if (this.isNew) {
    const count = await Appointment.countDocuments();
    this.appointmentId = `APT-${String(count + 1).padStart(6, '0')}`;
  }
});

export const Appointment = model('Appointment', appointmentSchema);

// ─── OPD VISIT ────────────────────────────────────────────────────────────────

const vitalsSchema = new Schema({
  bp: String, pulse: Number, temp: Number,
  weight: Number, height: Number,
  spo2: Number, respRate: Number,
  recordedAt: { type: Date, default: Date.now },
  recordedBy: { type: Types.ObjectId, ref: 'User' },
}, { _id: false });

const opdVisitSchema = new Schema({
  appointmentId: { type: Types.ObjectId, ref: 'Appointment' },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
  vitals: vitalsSchema,
  chiefComplaint: String,
  clinicalNotes: String,
  diagnosis: [String],
  icdCodes: [String],
  followUpInDays: Number,
  referredTo: { type: Types.ObjectId, ref: 'Doctor' },
  visitDate: { type: Date, default: Date.now },
  status: { type: String, enum: ['open', 'completed'], default: 'open' },
}, { timestamps: true });

export const OpdVisit = model('OpdVisit', opdVisitSchema);

// ─── WARD & BED ───────────────────────────────────────────────────────────────

const wardSchema = new Schema({
  name: { type: String, required: true },
  type: {
    type: String,
    enum: ['general', 'icu', 'icu_private', 'maternity', 'pediatric', 'emergency', 'surgical'],
    required: true,
  },
  floor: { type: Number },
  totalBeds: { type: Number, default: 0 },
  chargePerDay: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export const Ward = model('Ward', wardSchema);

const bedSchema = new Schema({
  bedNumber: { type: String, required: true },
  wardId: { type: Types.ObjectId, ref: 'Ward', required: true },
  status: {
    type: String,
    enum: ['available', 'occupied', 'reserved', 'maintenance'],
    default: 'available',
  },
  currentPatientId: { type: Types.ObjectId, ref: 'Patient' },
  admissionId: { type: Types.ObjectId, ref: 'IpdAdmission' },
}, { timestamps: true });

export const Bed = model('Bed', bedSchema);

// ─── IPD ADMISSION ────────────────────────────────────────────────────────────

const ipdAdmissionSchema = new Schema({
  admissionId: { type: String, unique: true },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
  wardId: { type: Types.ObjectId, ref: 'Ward' },
  bedId: { type: Types.ObjectId, ref: 'Bed' },
  admissionDate: { type: Date, default: Date.now },
  dischargeDate: { type: Date },
  admissionReason: String,
  diagnosis: [String],
  surgeries: [String],
  nurseAssigned: { type: Types.ObjectId, ref: 'User' },
  vitalHistory: [vitalsSchema],
  status: {
    type: String,
    enum: ['admitted', 'discharged', 'transferred'],
    default: 'admitted',
  },
}, { timestamps: true });

ipdAdmissionSchema.pre('save', async function () {
  if (this.isNew) {
    const count = await IpdAdmission.countDocuments();
    this.admissionId = `IPD-${String(count + 1).padStart(6, '0')}`;
  }
});

export const IpdAdmission = model('IpdAdmission', ipdAdmissionSchema);

// ─── PRESCRIPTION ─────────────────────────────────────────────────────────────

const prescriptionMedSchema = new Schema({
  medicineId: { type: Types.ObjectId, ref: 'Medicine' },
  name: String,
  dosage: String,
  frequency: String, // "1-0-1", "TDS", "BD"
  duration: String,  // "5 days"
  route: { type: String, enum: ['oral', 'iv', 'im', 'topical', 'sublingual', 'inhaled'] },
  instructions: String,
}, { _id: false });

const prescriptionSchema = new Schema({
  prescriptionId: { type: String, unique: true },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
  visitId: { type: Types.ObjectId },
  visitType: { type: String, enum: ['opd', 'ipd'] },
  medicines: [prescriptionMedSchema],
  notes: String,
  date: { type: Date, default: Date.now },
  isDispensed: { type: Boolean, default: false },
  dispensedAt: Date,
}, { timestamps: true });

prescriptionSchema.pre('save', async function () {
  if (this.isNew) {
    const count = await Prescription.countDocuments();
    this.prescriptionId = `RX-${String(count + 1).padStart(6, '0')}`;
  }
});

export const Prescription = model('Prescription', prescriptionSchema);

// ─── MEDICINE (INVENTORY) ─────────────────────────────────────────────────────

const medicineSchema = new Schema({
  name: { type: String, required: true },
  genericName: String,
  category: String, // antibiotic, analgesic, etc.
  brand: String,
  form: { type: String, enum: ['tablet', 'syrup', 'injection', 'capsule', 'cream', 'drops', 'inhaler'] },
  strength: String,
  stock: { type: Number, default: 0 },
  minStockAlert: { type: Number, default: 10 },
  batchNo: String,
  expiryDate: Date,
  unitPrice: { type: Number, default: 0 },
  supplier: String,
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

medicineSchema.virtual('isLowStock').get(function () {
  return this.stock <= this.minStockAlert;
});

export const Medicine = model('Medicine', medicineSchema);

// ─── LAB TEST ORDER ───────────────────────────────────────────────────────────

const labTestOrderSchema = new Schema({
  testId: { type: String, unique: true },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  doctorId: { type: Types.ObjectId, ref: 'Doctor', required: true },
  tests: [{
    testName: String,
    testCode: String,
    urgency: { type: String, enum: ['routine', 'urgent', 'stat'], default: 'routine' },
    price: Number,
  }],
  orderedAt: { type: Date, default: Date.now },
  status: {
    type: String,
    enum: ['ordered', 'sample_collected', 'processing', 'completed', 'cancelled'],
    default: 'ordered',
  },
  assignedTo: { type: Types.ObjectId, ref: 'User' },
  sampleCollectedAt: Date,
  notes: String,
}, { timestamps: true });

labTestOrderSchema.pre('save', async function () {
  if (this.isNew) {
    const count = await LabTestOrder.countDocuments();
    this.testId = `LAB-${String(count + 1).padStart(6, '0')}`;
  }
});

export const LabTestOrder = model('LabTestOrder', labTestOrderSchema);

// ─── LAB RESULT ───────────────────────────────────────────────────────────────

const labResultSchema = new Schema({
  testOrderId: { type: Types.ObjectId, ref: 'LabTestOrder', required: true },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  results: [{
    testName: String,
    value: String,
    unit: String,
    referenceRange: String,
    flag: { type: String, enum: ['normal', 'high', 'low', 'critical'] },
  }],
  remarks: String,
  completedAt: { type: Date, default: Date.now },
  verifiedBy: { type: Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export const LabResult = model('LabResult', labResultSchema);

// ─── BILL & PAYMENT ───────────────────────────────────────────────────────────

const billItemSchema = new Schema({
  description: String,
  category: {
    type: String,
    enum: ['consultation', 'lab', 'medicine', 'room', 'procedure', 'nursing', 'misc'],
  },
  quantity: { type: Number, default: 1 },
  unitPrice: { type: Number, default: 0 },
  total: { type: Number, default: 0 },
}, { _id: false });

const billSchema = new Schema({
  billId: { type: String, unique: true },
  patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
  referenceId: { type: Types.ObjectId }, // visitId or admissionId
  referenceType: { type: String, enum: ['opd', 'ipd', 'emergency'] },
  items: [billItemSchema],
  subtotal: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  totalAmount: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'pending', 'partial', 'paid', 'cancelled'],
    default: 'pending',
  },
  dueDate: Date,
  generatedBy: { type: Types.ObjectId, ref: 'User' },
}, { timestamps: true });

billSchema.pre('save', async function () {
  if (this.isNew) {
    const count = await Bill.countDocuments();
    this.billId = `BILL-${new Date().getFullYear()}-${String(count + 1).padStart(5, '0')}`;
  }
  // Auto-calculate totals
  this.subtotal = this.items.reduce((sum, i) => sum + i.total, 0);
  this.totalAmount = this.subtotal + this.tax - this.discount;
});

export const Bill = model('Bill', billSchema);

const paymentSchema = new Schema({
  billId: { type: Types.ObjectId, ref: 'Bill', required: true },
  patientId: { type: Types.ObjectId, ref: 'Patient' },
  amount: { type: Number, required: true },
  method: { type: String, enum: ['cash', 'card', 'upi', 'insurance', 'online', 'cheque'] },
  transactionId: String,
  paidAt: { type: Date, default: Date.now },
  receivedBy: { type: Types.ObjectId, ref: 'User' },
  notes: String,
}, { timestamps: true });

export const Payment = model('Payment', paymentSchema);

// ─── EMERGENCY ────────────────────────────────────────────────────────────────

const emergencySchema = new Schema({
  caseId: { type: String, unique: true },
  patientId: { type: Types.ObjectId, ref: 'Patient' }, // nullable
  patientName: String, // for unregistered
  phone: String,
  chiefComplaint: { type: String, required: true },
  triageLevel: { type: Number, min: 1, max: 5 }, // 1=Critical
  triageColor: { type: String, enum: ['red', 'orange', 'yellow', 'green', 'blue'] },
  arrivalMode: { type: String, enum: ['ambulance', 'walk-in', 'referred', 'police'] },
  vitalsOnArrival: {
    bp: String, pulse: Number, spo2: Number, gcs: Number, temp: Number,
  },
  assignedDoctor: { type: Types.ObjectId, ref: 'Doctor' },
  assignedBed: { type: Types.ObjectId, ref: 'Bed' },
  status: {
    type: String,
    enum: ['triaged', 'under_treatment', 'stabilized', 'admitted', 'discharged', 'expired'],
    default: 'triaged',
  },
  arrivalTime: { type: Date, default: Date.now },
  triageTime: Date,
  notes: String,
}, { timestamps: true });

emergencySchema.pre('save', async function () {
  if (this.isNew) {
    const count = await Emergency.countDocuments();
    this.caseId = `ER-${String(count + 1).padStart(5, '0')}`;
  }
});

export const Emergency = model('Emergency', emergencySchema);

// ─── AUDIT LOG ────────────────────────────────────────────────────────────────

const auditLogSchema = new Schema({
  userId: { type: Types.ObjectId, ref: 'User' },
  action: { type: String, required: true }, // CREATE, UPDATE, DELETE, LOGIN, etc.
  module: String,
  recordId: Types.ObjectId,
  oldData: Schema.Types.Mixed,
  newData: Schema.Types.Mixed,
  ipAddress: String,
  userAgent: String,
}, { timestamps: true });

export const AuditLog = model('AuditLog', auditLogSchema);

// ─── DISPENSING ───────────────────────────────────────────────────────────────

const dispensingSchema = new Schema({
  prescriptionId: { type: Types.ObjectId, ref: 'Prescription', required: true },
  patientId: { type: Types.ObjectId, ref: 'Patient' },
  dispensedBy: { type: Types.ObjectId, ref: 'User' },
  medicines: [{
    medicineId: { type: Types.ObjectId, ref: 'Medicine' },
    name: String,
    quantity: Number,
    unitPrice: Number,
    total: Number,
  }],
  totalAmount: Number,
  dispensedAt: { type: Date, default: Date.now },
  notes: String,
}, { timestamps: true });

export const Dispensing = model('Dispensing', dispensingSchema);
