// seed.js — Populate the database with realistic demo data
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import {
  User, Patient, Doctor, Appointment, OpdVisit, Ward, Bed,
  IpdAdmission, Medicine, LabTestOrder, LabResult, Bill, Payment, Emergency, Prescription
} from './models/index.js';

dotenv.config();

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✅ Connected to MongoDB for seeding');

  // Clear existing data
  await Promise.all([
    User.deleteMany(), Patient.deleteMany(), Doctor.deleteMany(),
    Appointment.deleteMany(), OpdVisit.deleteMany(), Ward.deleteMany(),
    Bed.deleteMany(), IpdAdmission.deleteMany(), Medicine.deleteMany(),
    LabTestOrder.deleteMany(), LabResult.deleteMany(), Bill.deleteMany(),
    Payment.deleteMany(), Emergency.deleteMany(), Prescription.deleteMany(),
  ]);
  console.log('🗑️  Cleared existing data');

  // ── ADMIN USER ───────────────────────────────────────────────────────────
  const admin = await User.create({
    name: 'Dr. Admin', email: 'admin@medicore.com', password: 'admin123',
    role: 'admin', phone: '+91 98765 00001',
  });
  console.log('👤 Admin created: admin@medicore.com / admin123');

  // ── DOCTOR USERS + PROFILES ──────────────────────────────────────────────
  const doctorData = [
    { name: 'Dr. Rajesh Patel', email: 'rajesh@medicore.com', spec: 'Cardiology', dept: 'Cardiology', exp: 15, fee: 800, q: ['MBBS', 'MD Cardiology', 'DM'] },
    { name: 'Dr. Priya Sharma', email: 'priya@medicore.com', spec: 'Neurology', dept: 'Neurology', exp: 12, fee: 1000, q: ['MBBS', 'MD Neurology'] },
    { name: 'Dr. Anand Kumar', email: 'anand@medicore.com', spec: 'Orthopedics', dept: 'Orthopedics', exp: 10, fee: 700, q: ['MBBS', 'MS Ortho'] },
    { name: 'Dr. Meera Nair', email: 'meera@medicore.com', spec: 'Pediatrics', dept: 'Pediatrics', exp: 8, fee: 600, q: ['MBBS', 'MD Pediatrics'] },
    { name: 'Dr. Sanjay Gupta', email: 'sanjay@medicore.com', spec: 'General Medicine', dept: 'General', exp: 20, fee: 500, q: ['MBBS', 'MD Medicine'] },
    { name: 'Dr. Fatima Khan', email: 'fatima@medicore.com', spec: 'Gynecology', dept: 'Gynecology', exp: 14, fee: 900, q: ['MBBS', 'MS OBG'] },
  ];

  const doctors = [];
  for (const d of doctorData) {
    const user = await User.create({ name: d.name, email: d.email, password: 'doctor123', role: 'doctor', phone: `+91 98765 ${String(doctors.length + 10).padStart(5, '0')}` });
    const doc = await Doctor.create({
      userId: user._id, employeeId: `DOC-${1001 + doctors.length}`,
      specialization: d.spec, department: d.dept, experience: d.exp,
      consultationFee: d.fee, qualifications: d.q, licenseNo: `MCI-${20000 + doctors.length}`,
      avgRating: 3.5 + Math.random() * 1.5, totalReviews: Math.floor(Math.random() * 100 + 20),
      schedule: [
        { day: 'Mon', startTime: '09:00', endTime: '13:00', maxAppointments: 20, slotDuration: 15 },
        { day: 'Wed', startTime: '09:00', endTime: '13:00', maxAppointments: 20, slotDuration: 15 },
        { day: 'Fri', startTime: '14:00', endTime: '18:00', maxAppointments: 16, slotDuration: 15 },
      ],
    });
    doctors.push(doc);
  }
  console.log(`👨‍⚕️ ${doctors.length} doctors created`);

  // ── NURSE / STAFF USERS ──────────────────────────────────────────────────
  const nurse = await User.create({ name: 'Nurse Lakshmi', email: 'nurse@medicore.com', password: 'nurse123', role: 'nurse', phone: '+91 98765 20001' });
  const receptionist = await User.create({ name: 'Reena Desai', email: 'reception@medicore.com', password: 'reception123', role: 'receptionist', phone: '+91 98765 30001' });
  const labTech = await User.create({ name: 'Vikram Singh', email: 'lab@medicore.com', password: 'lab123', role: 'lab_tech', phone: '+91 98765 40001' });
  const pharmacist = await User.create({ name: 'Amit Joshi', email: 'pharmacy@medicore.com', password: 'pharmacy123', role: 'pharmacist', phone: '+91 98765 50001' });

  // ── PATIENTS ─────────────────────────────────────────────────────────────
  const patientData = [
    { name: 'Arjun Mehta', dob: '1980-03-15', gender: 'male', bg: 'A+', phone: '+91 99876 10001', allergies: ['Penicillin'], chronic: ['Hypertension'] },
    { name: 'Priya Verma', dob: '1992-07-22', gender: 'female', bg: 'B+', phone: '+91 99876 10002', allergies: [], chronic: [] },
    { name: 'Rohan Das', dob: '1958-11-30', gender: 'male', bg: 'O+', phone: '+91 99876 10003', allergies: ['Sulfa'], chronic: ['Diabetes', 'Arthritis'] },
    { name: 'Sunita Joshi', dob: '1997-01-12', gender: 'female', bg: 'AB-', phone: '+91 99876 10004', allergies: [], chronic: [] },
    { name: 'Vikram Nair', dob: '1973-05-18', gender: 'male', bg: 'A-', phone: '+91 99876 10005', allergies: ['Aspirin'], chronic: ['Asthma'] },
    { name: 'Geeta Reddy', dob: '1985-09-25', gender: 'female', bg: 'B-', phone: '+91 99876 10006', allergies: [], chronic: ['Thyroid'] },
    { name: 'Mohit Saxena', dob: '1970-12-01', gender: 'male', bg: 'O-', phone: '+91 99876 10007', allergies: ['Ibuprofen'], chronic: ['Heart Disease'] },
    { name: 'Kavita Iyer', dob: '1995-04-07', gender: 'female', bg: 'AB+', phone: '+91 99876 10008', allergies: [], chronic: [] },
    { name: 'Deepak Yadav', dob: '1963-08-19', gender: 'male', bg: 'A+', phone: '+91 99876 10009', allergies: [], chronic: ['COPD'] },
    { name: 'Anjali Kapoor', dob: '1988-02-14', gender: 'female', bg: 'O+', phone: '+91 99876 10010', allergies: ['Latex'], chronic: [] },
    { name: 'Rahul Gupta', dob: '2000-06-30', gender: 'male', bg: 'B+', phone: '+91 99876 10011', allergies: [], chronic: [] },
    { name: 'Neha Singh', dob: '1991-11-03', gender: 'female', bg: 'A+', phone: '+91 99876 10012', allergies: [], chronic: ['Migraine'] },
    { name: 'Anil Kumar', dob: '1968-07-14', gender: 'male', bg: 'O+', phone: '+91 99876 10013', allergies: [], chronic: ['Diabetes'] },
    { name: 'Lata Sharma', dob: '1987-03-28', gender: 'female', bg: 'B-', phone: '+91 99876 10014', allergies: [], chronic: [] },
    { name: 'Ravi Patel', dob: '1983-10-09', gender: 'male', bg: 'AB+', phone: '+91 99876 10015', allergies: ['Codeine'], chronic: ['Hypertension'] },
  ];

  const patients = [];
  for (const p of patientData) {
    const patient = await Patient.create({
      name: p.name, dob: new Date(p.dob), gender: p.gender, bloodGroup: p.bg,
      phone: p.phone, email: `${p.name.split(' ')[0].toLowerCase()}@email.com`,
      allergies: p.allergies, chronicConditions: p.chronic,
      address: { street: `${Math.floor(Math.random()*200+1)} MG Road`, city: 'Mumbai', state: 'Maharashtra', zip: `40000${Math.floor(Math.random()*9+1)}`, country: 'India' },
      emergencyContact: { name: 'Family Member', phone: '+91 99999 00000', relation: 'Spouse' },
      registeredBy: admin._id,
    });
    patients.push(patient);
  }
  console.log(`🧑‍🤝‍🧑 ${patients.length} patients created`);

  // ── WARDS & BEDS ─────────────────────────────────────────────────────────
  const wardData = [
    { name: 'General Ward A', type: 'general', floor: 1, totalBeds: 12, chargePerDay: 1500 },
    { name: 'ICU', type: 'icu', floor: 2, totalBeds: 8, chargePerDay: 8000 },
    { name: 'Maternity Ward', type: 'maternity', floor: 3, totalBeds: 10, chargePerDay: 3000 },
  ];

  const wards = [];
  const allBeds = [];
  for (const w of wardData) {
    const ward = await Ward.create(w);
    wards.push(ward);
    for (let i = 1; i <= w.totalBeds; i++) {
      const bed = await Bed.create({
        bedNumber: `${w.name.charAt(0)}${w.floor}-${String(i).padStart(2, '0')}`,
        wardId: ward._id,
        status: 'available',
      });
      allBeds.push(bed);
    }
  }
  console.log(`🏥 ${wards.length} wards, ${allBeds.length} beds created`);

  // ── APPOINTMENTS ─────────────────────────────────────────────────────────
  const today = new Date();
  const appointments = [];
  const timeSlots = ['09:00', '09:15', '09:30', '09:45', '10:00', '10:15', '10:30', '11:00', '11:30', '14:00', '14:30', '15:00'];
  const statuses = ['pending', 'confirmed', 'completed', 'completed', 'completed'];

  for (let i = 0; i < 20; i++) {
    const date = new Date(today);
    date.setDate(date.getDate() - Math.floor(Math.random() * 7));
    date.setHours(0, 0, 0, 0);
    const apt = await Appointment.create({
      patientId: patients[i % patients.length]._id,
      doctorId: doctors[i % doctors.length]._id,
      date,
      timeSlot: timeSlots[i % timeSlots.length],
      type: i < 15 ? 'opd' : 'emergency',
      status: i < 4 ? 'pending' : i < 8 ? 'confirmed' : statuses[i % statuses.length],
      reason: ['Fever', 'Follow-up', 'Chest pain', 'Headache', 'BP Check', 'Joint pain', 'Cough', 'Diabetes review'][i % 8],
      createdBy: admin._id,
    });
    appointments.push(apt);
  }
  console.log(`📅 ${appointments.length} appointments created`);

  // ── IPD ADMISSIONS ───────────────────────────────────────────────────────
  const admissionPatients = [patients[0], patients[2], patients[4], patients[6], patients[8]];
  for (let i = 0; i < 5; i++) {
    const bed = allBeds[i];
    const admission = await IpdAdmission.create({
      patientId: admissionPatients[i]._id,
      doctorId: doctors[i % doctors.length]._id,
      wardId: wards[0]._id,
      bedId: bed._id,
      admissionReason: ['Post-surgery recovery', 'Cardiac monitoring', 'Pneumonia treatment', 'Fracture care', 'Diabetes management'][i],
      diagnosis: [['Post-op care'], ['Arrhythmia'], ['Pneumonia'], ['Tibial fracture'], ['DKA']][i],
      status: 'admitted',
    });
    await Bed.findByIdAndUpdate(bed._id, { status: 'occupied', currentPatientId: admissionPatients[i]._id, admissionId: admission._id });
  }
  // Mark 3 beds as maintenance
  for (let i = 25; i < 28; i++) {
    if (allBeds[i]) await Bed.findByIdAndUpdate(allBeds[i]._id, { status: 'maintenance' });
  }
  console.log('🛏️  5 IPD admissions, 3 maintenance beds created');

  // ── MEDICINES ────────────────────────────────────────────────────────────
  const medicineData = [
    { name: 'Amoxicillin', genericName: 'Amoxicillin', category: 'antibiotic', form: 'capsule', strength: '500mg', stock: 250, minStockAlert: 50, unitPrice: 8, brand: 'Moxikind' },
    { name: 'Paracetamol', genericName: 'Acetaminophen', category: 'analgesic', form: 'tablet', strength: '500mg', stock: 500, minStockAlert: 100, unitPrice: 3, brand: 'Dolo' },
    { name: 'Metformin', genericName: 'Metformin HCl', category: 'antidiabetic', form: 'tablet', strength: '500mg', stock: 300, minStockAlert: 60, unitPrice: 5, brand: 'Glycomet' },
    { name: 'Amlodipine', genericName: 'Amlodipine Besylate', category: 'antihypertensive', form: 'tablet', strength: '5mg', stock: 200, minStockAlert: 40, unitPrice: 7, brand: 'Amlopress' },
    { name: 'Omeprazole', genericName: 'Omeprazole', category: 'antacid', form: 'capsule', strength: '20mg', stock: 180, minStockAlert: 30, unitPrice: 6, brand: 'Omez' },
    { name: 'Cetirizine', genericName: 'Cetirizine HCl', category: 'antihistamine', form: 'tablet', strength: '10mg', stock: 400, minStockAlert: 80, unitPrice: 4, brand: 'Zyrtec' },
    { name: 'Azithromycin', genericName: 'Azithromycin', category: 'antibiotic', form: 'tablet', strength: '500mg', stock: 12, minStockAlert: 30, unitPrice: 45, brand: 'Azee' },
    { name: 'Ibuprofen', genericName: 'Ibuprofen', category: 'analgesic', form: 'tablet', strength: '400mg', stock: 8, minStockAlert: 50, unitPrice: 5, brand: 'Brufen' },
    { name: 'Salbutamol Inhaler', genericName: 'Salbutamol', category: 'bronchodilator', form: 'inhaler', strength: '100mcg', stock: 35, minStockAlert: 10, unitPrice: 120, brand: 'Asthalin' },
    { name: 'Cough Syrup', genericName: 'Dextromethorphan', category: 'antitussive', form: 'syrup', strength: '15mg/5ml', stock: 60, minStockAlert: 15, unitPrice: 85, brand: 'Benadryl' },
  ];

  const medicines = [];
  for (const m of medicineData) {
    const med = await Medicine.create({
      ...m,
      batchNo: `BATCH-${Math.floor(Math.random() * 9000 + 1000)}`,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      supplier: ['PharmaCo', 'MedSupply', 'HealthDist', 'IndoPharma'][Math.floor(Math.random() * 4)],
    });
    medicines.push(med);
  }
  console.log(`💊 ${medicines.length} medicines created`);

  // ── LAB TEST ORDERS ──────────────────────────────────────────────────────
  const labOrders = [];
  const testSets = [
    [{ testName: 'Complete Blood Count', testCode: 'CBC', urgency: 'routine', price: 400 }, { testName: 'ESR', testCode: 'ESR', urgency: 'routine', price: 150 }],
    [{ testName: 'Blood Sugar Fasting', testCode: 'BSF', urgency: 'urgent', price: 200 }, { testName: 'HbA1c', testCode: 'HBA1C', urgency: 'urgent', price: 600 }],
    [{ testName: 'Lipid Profile', testCode: 'LIPID', urgency: 'routine', price: 800 }],
    [{ testName: 'Liver Function Test', testCode: 'LFT', urgency: 'routine', price: 700 }, { testName: 'Kidney Function Test', testCode: 'KFT', urgency: 'routine', price: 700 }],
    [{ testName: 'Thyroid Profile', testCode: 'T3T4TSH', urgency: 'stat', price: 900 }],
  ];

  for (let i = 0; i < 5; i++) {
    const order = await LabTestOrder.create({
      patientId: patients[i]._id,
      doctorId: doctors[i % doctors.length]._id,
      tests: testSets[i],
      status: ['ordered', 'sample_collected', 'processing', 'completed', 'completed'][i],
      assignedTo: labTech._id,
      sampleCollectedAt: i > 0 ? new Date() : undefined,
    });
    labOrders.push(order);

    // Add results for completed orders
    if (i >= 3) {
      await LabResult.create({
        testOrderId: order._id,
        patientId: patients[i]._id,
        results: testSets[i].map(t => ({
          testName: t.testName,
          value: String(Math.floor(Math.random() * 100 + 50)),
          unit: 'mg/dL',
          referenceRange: '60-100',
          flag: Math.random() > 0.7 ? 'high' : 'normal',
        })),
        remarks: 'Results verified and approved.',
        verifiedBy: labTech._id,
      });
    }
  }
  console.log(`🧪 ${labOrders.length} lab orders created`);

  // ── PRESCRIPTIONS ────────────────────────────────────────────────────────
  for (let i = 0; i < 4; i++) {
    await Prescription.create({
      patientId: patients[i]._id,
      doctorId: doctors[i % doctors.length]._id,
      visitType: 'opd',
      medicines: [
        { medicineId: medicines[0]._id, name: medicines[0].name, dosage: '500mg', frequency: '1-0-1', duration: '5 days', route: 'oral', instructions: 'After meals' },
        { medicineId: medicines[1]._id, name: medicines[1].name, dosage: '500mg', frequency: 'SOS', duration: '3 days', route: 'oral', instructions: 'If fever' },
      ],
      notes: 'Follow up after 5 days if symptoms persist.',
      isDispensed: i < 2,
      dispensedAt: i < 2 ? new Date() : undefined,
    });
  }
  console.log('📄 4 prescriptions created');

  // ── BILLS & PAYMENTS ─────────────────────────────────────────────────────
  for (let i = 0; i < 8; i++) {
    const items = [
      { description: 'Consultation Fee', category: 'consultation', quantity: 1, unitPrice: 500, total: 500 },
      { description: 'Blood Test (CBC)', category: 'lab', quantity: 1, unitPrice: 400, total: 400 },
    ];
    if (i > 4) items.push({ description: 'Room Charges (2 days)', category: 'room', quantity: 2, unitPrice: 1500, total: 3000 });

    const subtotal = items.reduce((s, it) => s + it.total, 0);
    const tax = Math.round(subtotal * 0.05);
    const discount = i % 3 === 0 ? 100 : 0;
    const totalAmount = subtotal + tax - discount;
    const paidAmount = i < 3 ? totalAmount : i < 5 ? Math.round(totalAmount * 0.5) : 0;

    const bill = await Bill.create({
      patientId: patients[i]._id,
      referenceType: i > 4 ? 'ipd' : 'opd',
      items,
      subtotal, tax, discount, totalAmount, paidAmount,
      status: paidAmount >= totalAmount ? 'paid' : paidAmount > 0 ? 'partial' : 'pending',
      generatedBy: admin._id,
    });

    if (paidAmount > 0) {
      await Payment.create({
        billId: bill._id,
        patientId: patients[i]._id,
        amount: paidAmount,
        method: ['cash', 'card', 'upi', 'insurance'][i % 4],
        transactionId: `TXN-${Date.now()}-${i}`,
        receivedBy: admin._id,
      });
    }
  }
  console.log('🧾 8 bills with payments created');

  // ── EMERGENCY CASES ──────────────────────────────────────────────────────
  const emergencyData = [
    { patientName: 'Unknown Male', complaint: 'Chest pain, dyspnea', level: 1, color: 'red', mode: 'ambulance', status: 'under_treatment' },
    { patientId: patients[1]._id, patientName: patients[1].name, complaint: 'High fever, convulsion', level: 2, color: 'orange', mode: 'walk-in', status: 'triaged' },
    { patientId: patients[3]._id, patientName: patients[3].name, complaint: 'Fracture — left arm', level: 4, color: 'green', mode: 'walk-in', status: 'stabilized' },
  ];

  for (const e of emergencyData) {
    await Emergency.create({
      patientId: e.patientId || undefined,
      patientName: e.patientName,
      phone: '+91 99999 11111',
      chiefComplaint: e.complaint,
      triageLevel: e.level,
      triageColor: e.color,
      arrivalMode: e.mode,
      status: e.status,
      assignedDoctor: doctors[0]._id,
      vitalsOnArrival: { bp: '148/92', pulse: 98, spo2: 94, gcs: e.level === 1 ? 13 : 15, temp: 99.4 },
    });
  }
  console.log('🚨 3 emergency cases created');

  console.log('\n✅ Database seeded successfully!');
  console.log('📧 Login: admin@medicore.com / admin123');
  console.log('📧 Doctor: rajesh@medicore.com / doctor123');
  process.exit(0);
};

seed().catch(err => { console.error('❌ Seed error:', err); process.exit(1); });
