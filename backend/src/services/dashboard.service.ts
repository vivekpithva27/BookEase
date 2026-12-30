import mongoose from 'mongoose'
import { Appointment } from '../models/Appointment.js'
import { Payment } from '../models/Payment.js'
import { User } from '../models/User.js'
import type { SafeUser } from '../types/auth.js'
import type { BusinessDashboardOverview } from '../types/dashboard.js'
import { AppError } from '../utils/AppError.js'
import { getNowInTimezone, resolveSafeTimezone } from '../utils/timezone.js'

/**
 * Builds the Business Owner dashboard overview strictly scoped to the
 * authenticated owner's workspace using real MongoDB records.
 */
export async function getBusinessDashboardOverview(
  owner: SafeUser,
): Promise<BusinessDashboardOverview> {
  const freshOwner = await User.findById(owner.id)
  if (!freshOwner || !freshOwner.isActive) {
    throw new AppError('Business owner account is unavailable.', 401)
  }

  const workspaceId = new mongoose.Types.ObjectId(owner.id)
  const timezone = resolveSafeTimezone(freshOwner.timezone)
  const todayStr = getNowInTimezone(timezone).dateStr

  const [
    totalAppointments,
    todaysAppointments,
    distinctCustomers,
    upcomingDocs,
    todayDocs,
    recentDocs,
    statusAgg,
    revenueAgg,
  ] = await Promise.all([
    Appointment.countDocuments({ workspaceId }),
    Appointment.countDocuments({
      workspaceId,
      appointmentDate: todayStr,
      status: { $ne: 'cancelled' },
    }),
    Appointment.distinct('customerId', { workspaceId }),
    Appointment.find({
      workspaceId,
      appointmentDate: { $gte: todayStr },
      status: { $in: ['pending', 'confirmed'] },
    })
      .sort({ appointmentDate: 1, startTime: 1 })
      .limit(20)
      .lean(),
    Appointment.find({
      workspaceId,
      appointmentDate: todayStr,
    })
      .sort({ startTime: 1 })
      .limit(12)
      .lean(),
    Appointment.find({ workspaceId })
      .sort({ updatedAt: -1 })
      .limit(6)
      .lean(),
    Appointment.aggregate<{ _id: string; count: number }>([
      { $match: { workspaceId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Payment.aggregate<{ _id: null; totalPaid: number }>([
      { $match: { workspaceId, paymentStatus: 'paid' } },
      { $group: { _id: null, totalPaid: { $sum: '$amount' } } },
    ]),
  ])
  const totalRevenue = revenueAgg[0]?.totalPaid ?? 0

  const statusCounts = new Map<string, number>()
  for (const row of statusAgg) {
    statusCounts.set(row._id, row.count)
  }

  const bookingStatusDistribution =
    totalAppointments > 0
      ? [
          {
            status: 'confirmed' as const,
            label: 'Confirmed',
            count: statusCounts.get('confirmed') ?? 0,
          },
          {
            status: 'pending' as const,
            label: 'Pending',
            count: statusCounts.get('pending') ?? 0,
          },
          {
            status: 'completed' as const,
            label: 'Completed',
            count: statusCounts.get('completed') ?? 0,
          },
          {
            status: 'cancelled' as const,
            label: 'Cancelled',
            count:
              (statusCounts.get('cancelled') ?? 0) +
              (statusCounts.get('rejected') ?? 0),
          },
        ]
      : []

  return {
    workspace: {
      ownerId: String(freshOwner._id),
      ownerName: freshOwner.fullName,
      ownerEmail: freshOwner.email,
      businessName: freshOwner.businessName ?? `${freshOwner.fullName}'s Business`,
      businessType: freshOwner.businessType ?? 'Service Business',
    },
    dataSource: 'live',
    modulesReady: {
      appointments: true,
      services: true,
      staff: true,
      customers: true,
      payments: true,
      invoices: true,
    },
    metrics: {
      totalAppointments,
      todaysAppointments,
      totalCustomers: distinctCustomers.length,
      totalRevenue,
      currency: 'INR',
      comparisonsAvailable: false,
    },
    charts: {
      appointmentTrends: [],
      monthlyRevenue: [],
      bookingStatusDistribution,
      customerGrowth: [],
    },
    upcomingAppointments: upcomingDocs.map((doc) => ({
      id: String(doc._id),
      customerName: doc.customerDetails.fullName,
      serviceName: doc.serviceSnapshot.name,
      staffName: doc.staffSnapshot.fullName,
      date: doc.appointmentDate,
      time: doc.startTime,
      status: doc.status,
      notes: doc.notes,
      amount: doc.priceSnapshot.amount,
    })),
    todaysSchedule: todayDocs.map((doc) => ({
      id: String(doc._id),
      time: doc.startTime,
      customerName: doc.customerDetails.fullName,
      serviceName: doc.serviceSnapshot.name,
      staffName: doc.staffSnapshot.fullName,
      status: doc.status,
    })),
    recentActivities: recentDocs.map((doc) => ({
      id: String(doc._id),
      type:
        doc.status === 'confirmed'
          ? 'appointment_confirmed'
          : 'appointment_created',
      title:
        doc.status === 'confirmed'
          ? 'Appointment confirmed'
          : doc.status === 'cancelled'
            ? 'Appointment cancelled'
            : 'Appointment booked',
      description: `${doc.customerDetails.fullName} — ${doc.serviceSnapshot.name} (${doc.appointmentDate} ${doc.startTime})`,
      timestamp: new Date(doc.updatedAt).toLocaleString(),
    })),
    generatedAt: new Date().toISOString(),
  }
}
