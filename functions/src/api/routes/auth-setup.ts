import { Router } from 'express'
import { GoogleAuth } from 'google-auth-library'
import { logger } from 'firebase-functions'

export const authSetupRouter = Router()

const PROJECT_ID = process.env.GCLOUD_PROJECT || process.env.GCP_PROJECT || 'waste-management-edcfd'
const ACTION_URL = 'https://waste-management-edcfd.web.app/auth/action'

const resetEmailHtml = `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#F7F4EC;font-family:Arial,Helvetica,sans-serif;color:#1E1E1E;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#F7F4EC;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #E8E6DF;">
            <tr>
              <td style="background:#3C7A4E;padding:28px 28px 22px;">
                <div style="font-size:13px;letter-spacing:0.08em;text-transform:uppercase;color:#E7FFB6;font-weight:700;">SmartWasteWise</div>
                <div style="margin-top:10px;font-size:24px;line-height:1.3;font-weight:700;color:#ffffff;">Reset your password</div>
              </td>
            </tr>
            <tr>
              <td style="padding:28px;">
                <p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#61677D;">Hello,</p>
                <p style="margin:0 0 18px;font-size:15px;line-height:1.6;color:#61677D;">
                  We received a request to reset the password for <strong style="color:#1E1E1E;">%EMAIL%</strong>.
                  Use the secure button below to choose a new password. This link expires for your security.
                </p>
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin:0 0 22px;">
                  <tr>
                    <td align="center" bgcolor="#E8A93C" style="border-radius:12px;">
                      <a href="%LINK%" style="display:inline-block;padding:14px 28px;font-size:15px;font-weight:700;color:#1E1E1E;text-decoration:none;">
                        Reset password
                      </a>
                    </td>
                  </tr>
                </table>
                <p style="margin:0 0 10px;font-size:13px;line-height:1.6;color:#7C8BA0;">
                  If the button does not work, copy and paste this link into your browser:
                </p>
                <p style="margin:0 0 22px;font-size:12px;line-height:1.5;word-break:break-all;color:#3C7A4E;">%LINK%</p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#7C8BA0;">
                  If you did not request this, ignore this email. Your password will stay the same.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 28px 22px;border-top:1px solid #F0EEE8;background:#FCFAF5;">
                <p style="margin:0;font-size:12px;line-height:1.5;color:#9AA3B2;text-align:center;">
                  SmartWasteWise · Secure password reset
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`

authSetupRouter.post('/configure-reset-email', async (req, res) => {
  const secret = (req.headers['x-setup-secret'] || '').toString()
  const expected = (process.env.AUTH_SETUP_SECRET || 'smartwise-setup-reset-email').trim()
  if (!secret || secret !== expected) {
    res.status(401).json({ success: false, message: 'Unauthorized' })
    return
  }

  try {
    const auth = new GoogleAuth({
      scopes: [
        'https://www.googleapis.com/auth/cloud-platform',
        'https://www.googleapis.com/auth/identitytoolkit',
        'https://www.googleapis.com/auth/firebase',
      ],
    })
    const client = await auth.getClient()
    const token = (await client.getAccessToken()).token
    if (!token) {
      res.status(500).json({ success: false, message: 'No access token' })
      return
    }

    const authClient = client as {
      request: <T>(opts: {
        url: string
        method: string
        data?: unknown
      }) => Promise<{ data: T }>
    }

    // 1) Point Auth action links at our styled reset page.
    const callbackResult = await authClient.request({
      url: `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROJECT_ID}/config?updateMask=notification.sendEmail.callbackUri`,
      method: 'PATCH',
      data: {
        notification: {
          sendEmail: {
            callbackUri: ACTION_URL,
          },
        },
      },
    })

    // 2) Best-effort template update (requires Identity Platform / custom email).
    let templateUpdated = false
    let templateError: unknown = null
    try {
      await authClient.request({
        url: `https://identitytoolkit.googleapis.com/admin/v2/projects/${PROJECT_ID}/config?updateMask=notification.sendEmail.resetPasswordTemplate`,
        method: 'PATCH',
        data: {
          notification: {
            sendEmail: {
              resetPasswordTemplate: {
                senderLocalPart: 'noreply',
                subject: 'Reset your SmartWasteWise password',
                body: resetEmailHtml,
                bodyFormat: 'HTML',
                customized: true,
              },
            },
          },
        },
      })
      templateUpdated = true
    } catch (error) {
      templateError = error
      logger.warn('Auth email HTML template update not allowed on this plan', error)
    }

    res.json({
      success: true,
      message: templateUpdated
        ? 'Password reset email template and action URL updated'
        : 'Action URL updated. Customize the email body in Firebase Console → Authentication → Templates.',
      actionUrl: ACTION_URL,
      templateUpdated,
      callbackResult: callbackResult.data,
      templateError: templateError
        ? String((templateError as { message?: string }).message || templateError)
        : null,
    })
  } catch (error) {
    logger.error('configure-reset-email error', error)
    res.status(500).json({ success: false, message: 'Failed to update template' })
  }
})
