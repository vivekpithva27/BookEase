import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  User,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { AuthLayout } from '../components/auth/AuthLayout.tsx'
import { Button, Input, Select } from '../components/common/index.ts'
import { useAuth } from '../hooks/useAuth.ts'
import { useToast } from '../hooks/useToast.ts'
import { ApiClientError } from '../services/api.ts'
import {
  BUSINESS_TYPE_OPTIONS,
  ROLE_DASHBOARD_ROUTES,
  type PublicRegistrationRole,
} from '../types/auth.ts'

export interface RegisterPageProps {
  onNavigate: (path: string) => void
}

export function RegisterPage({ onNavigate }: RegisterPageProps) {
  const { register } = useAuth()
  const { addToast } = useToast()

  const [role, setRole] = useState<PublicRegistrationRole>('business_owner')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [businessType, setBusinessType] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [acceptTerms, setAcceptTerms] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const clearFieldError = (name: string) => {
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    }
  }

  const validate = (): boolean => {
    const errors: Record<string, string> = {}

    if (fullName.trim().length < 2) {
      errors.fullName = 'Full name must be at least 2 characters.'
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      errors.email = 'Please enter a valid email address.'
    }
    if (!/^[+\d][\d\s()-]{6,20}$/.test(phone.trim())) {
      errors.phone = 'Please enter a valid phone number.'
    }
    if (role === 'business_owner') {
      if (businessName.trim().length < 2) {
        errors.businessName = 'Business name is required for business owners.'
      }
      if (!businessType.trim()) {
        errors.businessType = 'Please select a business type.'
      }
    }
    if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters long.'
    } else if (!/[a-z]/.test(password) || !/[A-Z]/.test(password) || !/[0-9]/.test(password)) {
      errors.password = 'Use uppercase, lowercase letters, and at least one number.'
    }
    if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.'
    }
    if (!acceptTerms) {
      errors.acceptTerms = 'You must accept the terms and conditions.'
    }

    setFieldErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setFormError(null)
    if (!validate()) return

    setSubmitting(true)
    try {
      const user = await register({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim(),
        password,
        confirmPassword,
        role,
        ...(role === 'business_owner'
          ? {
              businessName: businessName.trim(),
              businessType: businessType.trim(),
            }
          : {}),
        acceptTerms: true,
      })

      addToast({
        variant: 'success',
        title: 'Account created',
        description: `Welcome to BookEase, ${user.fullName}.`,
      })
      onNavigate(ROLE_DASHBOARD_ROUTES[user.role])
    } catch (error) {
      if (error instanceof ApiClientError) {
        setFormError(error.message)
        if (error.errors) {
          setFieldErrors(error.errors)
        }
      } else {
        setFormError('Unable to create account. Please try again.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      description="Start managing appointments as a Business Owner or book services as a Customer."
      onBackHome={() => onNavigate('/')}
      footer={
        <>
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="cursor-pointer font-semibold text-primary hover:text-primary-hover"
          >
            Log in
          </button>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-border bg-danger-soft px-3.5 py-3 text-sm text-danger-text"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
          </div>
        )}

        {/* Role Selector (Business Owner or Customer only) */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-foreground">
            Account type
          </span>
          <div className="grid grid-cols-2 gap-2 rounded-lg border border-border bg-surface-subtle p-1">
            {(
              [
                { value: 'business_owner', label: 'Business Owner' },
                { value: 'customer', label: 'Customer' },
              ] as const
            ).map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={role === option.value}
                onClick={() => {
                  setRole(option.value)
                  clearFieldError('businessName')
                  clearFieldError('businessType')
                }}
                className={`cursor-pointer rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
                  role === option.value
                    ? 'bg-surface text-primary shadow-xs'
                    : 'text-text-secondary hover:text-foreground'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        <Input
          label="Full name"
          name="fullName"
          autoComplete="name"
          placeholder="Your full name"
          value={fullName}
          onChange={(e) => {
            setFullName(e.target.value)
            clearFieldError('fullName')
          }}
          error={fieldErrors.fullName}
          leftIcon={<User className="h-4 w-4" />}
          required
        />

        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value)
            clearFieldError('email')
          }}
          error={fieldErrors.email}
          leftIcon={<Mail className="h-4 w-4" />}
          required
        />

        <Input
          label="Phone number"
          type="tel"
          name="phone"
          autoComplete="tel"
          placeholder="+91 98765 43210"
          value={phone}
          onChange={(e) => {
            setPhone(e.target.value)
            clearFieldError('phone')
          }}
          error={fieldErrors.phone}
          leftIcon={<Phone className="h-4 w-4" />}
          required
        />

        {role === 'business_owner' && (
          <div className="space-y-4 rounded-xl border border-border bg-surface-subtle/40 p-3.5">
            <Input
              label="Business name"
              name="businessName"
              placeholder="e.g., Studio Aurora"
              value={businessName}
              onChange={(e) => {
                setBusinessName(e.target.value)
                clearFieldError('businessName')
              }}
              error={fieldErrors.businessName}
              leftIcon={<Building2 className="h-4 w-4" />}
              required
            />

            <Select
              label="Business type"
              name="businessType"
              placeholder="Select business type..."
              value={businessType}
              onChange={(e) => {
                setBusinessType(e.target.value)
                clearFieldError('businessType')
              }}
              error={fieldErrors.businessType}
              options={BUSINESS_TYPE_OPTIONS}
              required
            />
          </div>
        )}

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="new-password"
          placeholder="Min 8 chars, upper, lower & number"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value)
            clearFieldError('password')
          }}
          error={fieldErrors.password}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="cursor-pointer text-text-muted transition-colors hover:text-foreground"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
          required
        />

        <Input
          label="Confirm password"
          type={showConfirmPassword ? 'text' : 'password'}
          name="confirmPassword"
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={confirmPassword}
          onChange={(e) => {
            setConfirmPassword(e.target.value)
            clearFieldError('confirmPassword')
          }}
          error={fieldErrors.confirmPassword}
          leftIcon={<Lock className="h-4 w-4" />}
          rightIcon={
            <button
              type="button"
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              aria-label={
                showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
              }
              className="cursor-pointer text-text-muted transition-colors hover:text-foreground"
            >
              {showConfirmPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
          required
        />

        <div>
          <label className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-text-secondary select-none">
            <input
              type="checkbox"
              checked={acceptTerms}
              onChange={(e) => {
                setAcceptTerms(e.target.checked)
                clearFieldError('acceptTerms')
              }}
              className="mt-0.5 h-4 w-4 shrink-0 rounded border-border accent-primary"
            />
            <span>
              I accept the BookEase{' '}
              <span className="font-medium text-foreground">
                Terms and Conditions
              </span>{' '}
              and Privacy Policy.
            </span>
          </label>
          {fieldErrors.acceptTerms && (
            <p role="alert" className="mt-1.5 text-xs text-danger-text">
              {fieldErrors.acceptTerms}
            </p>
          )}
        </div>

        <Button type="submit" fullWidth size="lg" loading={submitting}>
          {submitting ? 'Creating account...' : 'Create Account'}
        </Button>
      </form>
    </AuthLayout>
  )
}
