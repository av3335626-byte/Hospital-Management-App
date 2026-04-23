import express from 'express';

import {
  Appointment,
  Bed,
  Bill,
  Emergency,
  IpdAdmission,
  Medicine,
  Patient,
} from '../models/index.js';

const router = express.Router();

const compactCurrency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const calculateAge = (dob) => {
  if (!dob) return null;

  const birthday = new Date(dob);
  const today = new Date();
  let age = today.getFullYear() - birthday.getFullYear();
  const monthDiff = today.getMonth() - birthday.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthday.getDate())) {
    age -= 1;
  }

  return age;
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const toneFromLoad = (value) => {
  if (value >= 80) return 'rose';
  if (value >= 55) return 'amber';
  return 'emerald';
};

const buildSpotlight = ({ totalPatients, emergencyCases, bedOccupancyRate, pendingAppointments }) => {
  if (totalPatients === 0) {
    return {
      title: 'Launch-ready care cockpit',
      message: 'The command center is online and ready for your first patient intake, triage, and bed-flow operations.',
      confidence: 96,
      tone: 'violet',
    };
  }

  if (emergencyCases >= 4) {
    return {
      title: 'Emergency response load is climbing',
      message: 'Real-time alerts suggest the ER lane needs faster assignment and triage completion over the next 2 hours.',
      confidence: 91,
      tone: 'rose',
    };
  }

  if (bedOccupancyRate >= 80) {
    return {
      title: 'Inpatient capacity is nearing the watch zone',
      message: 'Bed utilization is approaching the upper threshold. Prepare discharge coordination and transfer visibility.',
      confidence: 88,
      tone: 'amber',
    };
  }

  if (pendingAppointments >= 10) {
    return {
      title: 'Outpatient demand is building steadily',
      message: 'Appointment flow is trending upward. Opening an extra consultation lane can protect wait-time targets.',
      confidence: 84,
      tone: 'accent',
    };
  }

  return {
    title: 'Hospital operations are running smoothly',
    message: 'Queue pressure, bed usage, and emergency flow are all within a healthy operating envelope right now.',
    confidence: 82,
    tone: 'emerald',
  };
};

const buildInsights = ({
  totalPatients,
  bedOccupancyRate,
  pendingAppointments,
  emergencyCases,
  collectionRate,
  lowStockMedicines,
}) => {
  if (totalPatients === 0) {
    return [
      {
        id: 'seed-demo',
        severity: 'info',
        title: 'No live patient records yet',
        description: 'Registering the first patient will activate richer trends, live queues, and utilization insights across the dashboard.',
        actionLabel: 'Open patient desk',
        target: 'patients',
      },
      {
        id: 'opd-prep',
        severity: 'success',
        title: 'OPD lane is ready for intake',
        description: 'The outpatient workflow is connected and ready to start handling real patient volume.',
        actionLabel: 'Open OPD board',
        target: 'opd',
      },
      {
        id: 'capacity-prep',
        severity: 'info',
        title: 'Bed-flow automation can be unlocked next',
        description: 'Add wards and bed inventory to enable occupancy prediction and admission balancing.',
        actionLabel: 'Open IPD map',
        target: 'ipd',
      },
    ];
  }

  return [
    {
      id: 'bed-watch',
      severity: bedOccupancyRate >= 80 ? 'critical' : bedOccupancyRate >= 60 ? 'warning' : 'success',
      title: bedOccupancyRate >= 80 ? 'Capacity pressure detected' : 'Capacity buffer is healthy',
      description: bedOccupancyRate >= 80
        ? `Beds are ${bedOccupancyRate}% utilized. Prepare discharge, transfer, or overflow coordination.`
        : `Bed utilization is at ${bedOccupancyRate}%, leaving reasonable room for incoming admissions.`,
      actionLabel: 'Review bed map',
      target: 'ipd',
    },
    {
      id: 'queue-watch',
      severity: pendingAppointments >= 12 ? 'warning' : 'success',
      title: pendingAppointments >= 12 ? 'Consultation queue is expanding' : 'Consultation queue is under control',
      description: pendingAppointments >= 12
        ? `${pendingAppointments} appointments are still pending or confirmed today. Consider opening another OPD lane.`
        : `${pendingAppointments} appointments are waiting today. Flow remains manageable for the available staff.`,
      actionLabel: 'Open OPD flow',
      target: 'opd',
    },
    {
      id: 'er-watch',
      severity: emergencyCases >= 3 ? 'critical' : 'info',
      title: emergencyCases >= 3 ? 'ER cases need close attention' : 'ER lane remains stable',
      description: emergencyCases >= 3
        ? `${emergencyCases} emergency cases are active. Keep doctor assignment and vitals monitoring in focus.`
        : 'Emergency intake is stable, giving you room to focus on throughput and preventive monitoring.',
      actionLabel: 'Open emergency board',
      target: 'emergency',
    },
    {
      id: 'finance-watch',
      severity: collectionRate < 70 || lowStockMedicines > 0 ? 'warning' : 'success',
      title: lowStockMedicines > 0 ? 'Inventory and revenue need a glance' : 'Collections are moving well',
      description: lowStockMedicines > 0
        ? `${lowStockMedicines} medicines are at or below alert stock, and the collection rate is ${collectionRate}%.`
        : `The collection rate is ${collectionRate}%, and medicine inventory looks stable right now.`,
      actionLabel: 'Open billing',
      target: 'billing',
    },
  ];
};

const buildForecast = ({
  bedOccupancyRate,
  pendingAppointments,
  emergencyCases,
  activeAdmissions,
}) => {
  const labels = ['Now', '+1h', '+2h', '+4h', '+6h', 'Tonight'];
  const offsets = [0, 6, 12, 8, -3, -10];
  const baseLoad = clamp(
    Math.round(
      24 +
      (bedOccupancyRate * 0.32) +
      (pendingAppointments * 2.8) +
      (emergencyCases * 8) +
      (activeAdmissions * 3.5)
    ),
    18,
    92
  );

  return labels.map((label, index) => {
    const load = clamp(baseLoad + offsets[index], 12, 96);
    return {
      label,
      load,
      tone: toneFromLoad(load),
      detail: load >= 80 ? 'Peak watch' : load >= 55 ? 'Building load' : 'Healthy flow',
    };
  });
};

router.get('/overview', async (_req, res) => {
  const now = new Date();
  const weekStart = new Date(now);
  weekStart.setHours(0, 0, 0, 0);
  weekStart.setDate(weekStart.getDate() - 6);

  const todayStart = new Date(now);
  todayStart.setHours(0, 0, 0, 0);

  const tomorrowStart = new Date(todayStart);
  tomorrowStart.setDate(tomorrowStart.getDate() + 1);

  const [
    totalPatients,
    activePatients,
    newThisWeek,
    recentPatients,
    todaysAppointments,
    pendingAppointments,
    activeAdmissions,
    totalBeds,
    occupiedBeds,
    emergencyCases,
    lowStockMedicines,
    billingTotals,
  ] = await Promise.all([
    Patient.countDocuments(),
    Patient.countDocuments({ isActive: true }),
    Patient.countDocuments({ createdAt: { $gte: weekStart } }),
    Patient.find()
      .sort({ createdAt: -1 })
      .limit(8)
      .populate('registeredBy', 'name')
      .select('patientId name dob phone isActive registeredBy createdAt')
      .lean(),
    Appointment.countDocuments({
      date: { $gte: todayStart, $lt: tomorrowStart },
      status: { $nin: ['cancelled', 'no-show'] },
    }),
    Appointment.countDocuments({
      date: { $gte: todayStart, $lt: tomorrowStart },
      status: { $in: ['pending', 'confirmed'] },
    }),
    IpdAdmission.countDocuments({ status: 'admitted' }),
    Bed.countDocuments(),
    Bed.countDocuments({ status: 'occupied' }),
    Emergency.countDocuments({ status: { $in: ['triaged', 'under_treatment', 'stabilized'] } }),
    Medicine.countDocuments({
      $expr: { $lte: ['$stock', '$minStockAlert'] },
    }),
    Bill.aggregate([
      {
        $match: {
          createdAt: { $gte: todayStart, $lt: tomorrowStart },
        },
      },
      {
        $group: {
          _id: null,
          billed: { $sum: '$totalAmount' },
          paid: { $sum: '$paidAmount' },
        },
      },
    ]),
  ]);

  const billedToday = billingTotals[0]?.billed || 0;
  const paidToday = billingTotals[0]?.paid || 0;
  const collectionRate = billedToday > 0 ? Math.round((paidToday / billedToday) * 100) : 100;
  const bedOccupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;

  const operationalMetrics = {
    totalPatients,
    bedOccupancyRate,
    pendingAppointments,
    emergencyCases,
    collectionRate,
    lowStockMedicines,
    activeAdmissions,
  };

  const spotlight = buildSpotlight(operationalMetrics);
  const insights = buildInsights(operationalMetrics);
  const forecast = buildForecast({
    bedOccupancyRate,
    pendingAppointments,
    emergencyCases,
    activeAdmissions,
  });

  res.json({
    success: true,
    summary: {
      totalPatients,
      activePatients,
      newThisWeek,
    },
    recentPatients: recentPatients.map((patient) => ({
      id: patient.patientId || String(patient._id),
      name: patient.name,
      age: calculateAge(patient.dob) ?? 'N/A',
      phone: patient.phone || 'Not provided',
      registeredBy: patient.registeredBy?.name || 'System',
      status: patient.isActive ? 'Active' : 'Inactive',
    })),
    commandCenter: {
      spotlight,
      pulse: [
        {
          id: 'beds',
          label: 'Bed Utilization',
          value: `${bedOccupancyRate}%`,
          detail: totalBeds ? `${occupiedBeds}/${totalBeds} beds occupied` : 'Add bed inventory to track occupancy',
          tone: toneFromLoad(bedOccupancyRate),
        },
        {
          id: 'appointments',
          label: 'Appointment Flow',
          value: `${todaysAppointments}`,
          detail: `${pendingAppointments} still queued for today`,
          tone: pendingAppointments >= 12 ? 'amber' : 'accent',
        },
        {
          id: 'emergency',
          label: 'Emergency Active',
          value: `${emergencyCases}`,
          detail: emergencyCases > 0 ? 'Cases are under active monitoring' : 'No active emergency load',
          tone: emergencyCases >= 3 ? 'rose' : 'emerald',
        },
        {
          id: 'collections',
          label: 'Revenue Run Rate',
          value: compactCurrency.format(billedToday || 0),
          detail: `${collectionRate}% collected today`,
          tone: collectionRate < 70 ? 'amber' : 'cyan',
        },
      ],
      insights,
      forecast,
      quickActions: [
        {
          id: 'patient-intake',
          label: 'Patient Intake Desk',
          description: totalPatients
            ? 'Open live patient records and registration workflows'
            : 'Create the first patient profile and light up the care timeline',
          target: 'patients',
          accent: 'accent',
        },
        {
          id: 'emergency-watch',
          label: 'Emergency Watch',
          description: emergencyCases
            ? `${emergencyCases} active emergency cases need rapid visibility`
            : 'Emergency triage lane is stable and ready for incoming cases',
          target: 'emergency',
          accent: 'rose',
        },
        {
          id: 'opd-orbit',
          label: 'OPD Flow Board',
          description: pendingAppointments
            ? `${pendingAppointments} appointments are still waiting today`
            : 'Consultation queue is clear and ready for fresh intake',
          target: 'opd',
          accent: 'amber',
        },
        {
          id: 'bed-orbit',
          label: 'Bed Orbit Map',
          description: totalBeds
            ? `${occupiedBeds}/${totalBeds} beds are occupied across the facility`
            : 'Add ward inventory to unlock smart bed orchestration',
          target: 'ipd',
          accent: 'cyan',
        },
      ],
    },
  });
});

export default router;
