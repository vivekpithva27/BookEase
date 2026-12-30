import { z } from 'zod'
import { PUBLIC_REGISTRATION_ROLES } from '../types/auth.js'

const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters long.')
  .max(128, 'Password must be at most 128 characters long.')
  .regex(/[a-z]/, 'Password must include at least one lowercase letter.')
  .regex(/[A-Z]/, 'Password must include at least one uppercase letter.')
  .regex(/[0-9]/, 'Password must include at least one number.')

export const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters.')
      .max(100, 'Full name must be at most 100 characters.'),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please enter a valid email address.'),
    phone: z
      .string()
      .trim()
      .regex(/^[+\d][\d\s()-]{6,20}$/, 'Please enter a valid phone number.'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your password.'),
    role: z.enum(PUBLIC_REGISTRATION_ROLES, {
      error: 'Role must be either business_owner or customer.',
    }),
    businessName: z.string().trim().max(120).optional(),
    businessType: z.string().trim().max(80).optional(),
    acceptTerms: z.literal(true, {
      error: 'You must accept the terms and conditions.',
    }),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      })
    }

    if (data.role === 'business_owner') {
      if (!data.businessName || data.businessName.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['businessName'],
          message: 'Business name is required for business owners.',
        })
      }
      if (!data.businessType || data.businessType.length < 2) {
        ctx.addIssue({
          code: 'custom',
          path: ['businessType'],
          message: 'Business type is required for business owners.',
        })
      }
    }
  })

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
  rememberMe: z.boolean().optional().default(false),
})

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address.'),
})

export const resetPasswordSchema = z
  .object({
    token: z.string().trim().min(16, 'Reset token is invalid.'),
    password: passwordSchema,
    confirmPassword: z.string().min(1, 'Please confirm your new password.'),
  })
  .superRefine((data, ctx) => {
    if (data.password !== data.confirmPassword) {
      ctx.addIssue({
        code: 'custom',
        path: ['confirmPassword'],
        message: 'Passwords do not match.',
      })
    }
  })

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>
