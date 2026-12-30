import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  getCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../services/authService.ts'
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
} from '../types/auth.ts'
import { AuthContext } from './authContext.ts'

export interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshUser = useCallback(async (): Promise<AuthUser | null> => {
    try {
      const response = await getCurrentUser()
      setUser(response.data.user)
      return response.data.user
    } catch {
      setUser(null)
      return null
    }
  }, [])

  // Restore session from secure HttpOnly cookies (no tokens stored in localStorage).
  useEffect(() => {
    let mounted = true
    getCurrentUser()
      .then((res) => {
        if (mounted) setUser(res.data.user)
      })
      .catch(() => {
        if (mounted) setUser(null)
      })
      .finally(() => {
        if (mounted) setIsLoading(false)
      })
    return () => {
      mounted = false
    }
  }, [])

  const login = useCallback(async (payload: LoginPayload): Promise<AuthUser> => {
    const response = await loginAccount(payload)
    setUser(response.data.user)
    return response.data.user
  }, [])

  const register = useCallback(async (payload: RegisterPayload): Promise<AuthUser> => {
    const response = await registerAccount(payload)
    setUser(response.data.user)
    return response.data.user
  }, [])

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutAccount()
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      login,
      register,
      logout,
      refreshUser,
    }),
    [user, isLoading, login, register, logout, refreshUser],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
