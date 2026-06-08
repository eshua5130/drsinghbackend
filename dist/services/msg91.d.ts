/**
 * MSG91 OTP Service
 * Docs: https://docs.msg91.com/reference/send-otp
 *
 * Uses MSG91 v5 API to send and verify OTPs via SMS.
 * MSG91 manages OTP generation, expiry, and validation on their side.
 *
 * Required ENV vars:
 *   MSG91_AUTH_KEY     — API key from MSG91 dashboard → API Keys
 *   MSG91_TEMPLATE_ID  — OTP template ID from MSG91 dashboard → OTP → Templates
 */
/**
 * Send an OTP SMS to the given Indian mobile number via MSG91.
 * MSG91 generates the OTP internally and delivers it via the approved template.
 * @param mobile  10-digit Indian mobile number (without country code)
 * @returns       true on success, throws on failure
 */
export declare function sendOtpViaMSG91(mobile: string): Promise<void>;
/**
 * Verify the OTP entered by the user via MSG91.
 * MSG91 validates the OTP on their side (no local storage needed).
 * @param mobile  10-digit Indian mobile number
 * @param otp     6-digit OTP entered by user
 * @returns       true if valid, throws with a descriptive message if invalid/expired
 */
export declare function verifyOtpViaMSG91(mobile: string, otp: string): Promise<void>;
/**
 * Send an OTP to the given email address via MSG91 transactional email.
 * @param email Recipient email address
 * @param otp   OTP code
 */
export declare function sendEmailOtpViaMSG91(email: string, otp: string): Promise<void>;
//# sourceMappingURL=msg91.d.ts.map