import type { LoginFormValues } from '@/features/auth'
import type { ApiResponse } from '@/types'

/**
 * Auth API service — wire to your backend when ready.
 */
export async function login(
  credentials: LoginFormValues,
): Promise<ApiResponse<{ token: string }>> {
  // Placeholder — replace with real API call
  console.info('login attempt', credentials.email)
  return {
    success: true,
    data: { token: '' },
    message: 'Not connected to backend yet',
  }
}
