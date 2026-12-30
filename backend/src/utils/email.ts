import nodemailer from 'nodemailer'
import { env } from '../config/env.js'

export interface SendPasswordResetEmailParams {
  to: string
  fullName: string
  resetUrl: string
}

export async function sendPasswordResetEmail({
  to,
  fullName,
  resetUrl,
}: SendPasswordResetEmailParams): Promise<void> {
  const { host, port, secure, user, pass, from } = env.email
  const hasSmtp = Boolean(host && user && pass)

  if (!hasSmtp) {
    if (!env.isProduction && !env.isTest) {
      console.info(
        `[email] SMTP not configured. Password reset link for ${to}: ${resetUrl}`,
      )
    } else if (env.isProduction) {
      console.error(
        '[email] SMTP credentials are missing in production; reset email could not be sent.',
      )
    }
    return
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  })

  const expiresMinutes = env.resetTokenExpiresMinutes

  await transporter.sendMail({
    from,
    to,
    subject: 'Reset your BookEase password',
    text: [
      `Hi ${fullName},`,
      '',
      'We received a request to reset your BookEase password.',
      `Open this link within ${expiresMinutes} minutes to set a new password:`,
      resetUrl,
      '',
      'If you did not request this, you can safely ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #4f46e5;">BookEase Password Reset</h2>
        <p>Hi ${fullName},</p>
        <p>We received a request to reset your BookEase password. Click the button below within ${expiresMinutes} minutes to set a new password.</p>
        <p style="margin: 24px 0;">
          <a href="${resetUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
            Reset Password
          </a>
        </p>
        <p style="font-size: 13px; color: #64748b;">If you did not request this, you can safely ignore this email.</p>
      </div>
    `,
  })
}

export interface SendStaffInvitationEmailParams {
  to: string
  staffName: string
  businessName: string
  acceptUrl: string
}

export async function sendStaffInvitationEmail({
  to,
  staffName,
  businessName,
  acceptUrl,
}: SendStaffInvitationEmailParams): Promise<boolean> {
  const { host, port, secure, user, pass, from } = env.email
  const hasSmtp = Boolean(host && user && pass)

  if (!hasSmtp) {
    if (!env.isProduction && !env.isTest) {
      console.info(
        `[email] SMTP not configured. Staff invitation link for ${to}: ${acceptUrl}`,
      )
    }
    return false
  }

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    auth: { user, pass },
  })

  await transporter.sendMail({
    from,
    to,
    subject: `You're invited to join ${businessName} on BookEase`,
    text: [
      `Hi ${staffName},`,
      '',
      `${businessName} has invited you to join their team on BookEase.`,
      'Accept your invitation within 7 days using this link:',
      acceptUrl,
    ].join('\n'),
    html: `
      <div style="font-family: Inter, Arial, sans-serif; max-width: 520px; margin: 0 auto; color: #0f172a;">
        <h2 style="color: #4f46e5;">Team Invitation — ${businessName}</h2>
        <p>Hi ${staffName},</p>
        <p>${businessName} has added you as a team member on BookEase. Click below within 7 days to accept your invitation.</p>
        <p style="margin: 24px 0;">
          <a href="${acceptUrl}" style="display:inline-block;background:#4f46e5;color:#ffffff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:600;">
            Accept Invitation
          </a>
        </p>
      </div>
    `,
  })

  return true
}

export interface SendNotificationEmailParams {
  to: string
  subject: string
  heading: string
  bodyText: string
}

export async function sendNotificationEmail({
  to,
  subject,
  heading,
  bodyText,
}: SendNotificationEmailParams): Promise<boolean> {
  const { host, port, secure, user, pass, from } = env.email
  if (!host || !user || !pass) {
    return false
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
    })

    await transporter.sendMail({
      from,
      to,
      subject,
      text: `${heading}\n\n${bodyText}\n\n— BookEase`,
      html: `
        <div style="font-family: Inter, Arial, sans-serif; max-width: 540px; margin: 0 auto; color: #0f172a; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden;">
          <div style="background: linear-gradient(135deg, #4f46e5, #7c3aed); padding: 20px 24px; color: #ffffff;">
            <strong style="font-size: 18px;">BookEase</strong>
          </div>
          <div style="padding: 24px;">
            <h2 style="margin: 0 0 12px; font-size: 18px; color: #0f172a;">${heading}</h2>
            <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6; color: #334155;">${bodyText}</p>
            <p style="margin: 0; font-size: 12px; color: #94a3b8;">Manage your notification preferences anytime in your BookEase Settings.</p>
          </div>
        </div>
      `,
    })
    return true
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err)
    console.error(`[email] Failed to send "${subject}" to ${to}: ${msg}`)
    return false
  }
}
