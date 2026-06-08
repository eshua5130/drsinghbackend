"use strict";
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
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendOtpViaMSG91 = sendOtpViaMSG91;
exports.verifyOtpViaMSG91 = verifyOtpViaMSG91;
exports.sendEmailOtpViaMSG91 = sendEmailOtpViaMSG91;
const MSG91_BASE = "https://control.msg91.com/api/v5/otp";
/**
 * Send an OTP SMS to the given Indian mobile number via MSG91.
 * MSG91 generates the OTP internally and delivers it via the approved template.
 * @param mobile  10-digit Indian mobile number (without country code)
 * @returns       true on success, throws on failure
 */
async function sendOtpViaMSG91(mobile) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    if (!authKey || !templateId) {
        throw new Error("MSG91 is not configured. Set MSG91_AUTH_KEY and MSG91_TEMPLATE_ID in your .env file.");
    }
    // MSG91 requires the number in international format without +
    const mobileWithCC = `91${mobile.trim()}`;
    const url = `${MSG91_BASE}?template_id=${templateId}&mobile=${mobileWithCC}&authkey=${authKey}`;
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
    });
    const data = await response.json();
    if (data.type !== "success") {
        throw new Error(`MSG91 send OTP failed: ${data.message}`);
    }
}
/**
 * Verify the OTP entered by the user via MSG91.
 * MSG91 validates the OTP on their side (no local storage needed).
 * @param mobile  10-digit Indian mobile number
 * @param otp     6-digit OTP entered by user
 * @returns       true if valid, throws with a descriptive message if invalid/expired
 */
async function verifyOtpViaMSG91(mobile, otp) {
    const authKey = process.env.MSG91_AUTH_KEY;
    if (!authKey) {
        throw new Error("MSG91 is not configured. Set MSG91_AUTH_KEY in your .env file.");
    }
    const mobileWithCC = `91${mobile.trim()}`;
    const url = `${MSG91_BASE}/verify?otp=${otp}&mobile=${mobileWithCC}`;
    const response = await fetch(url, {
        method: "GET",
        headers: {
            authkey: authKey,
            "Content-Type": "application/json",
        },
    });
    const data = await response.json();
    if (data.type !== "success") {
        // Map common MSG91 error messages to user-friendly ones
        const msg = data.message?.toLowerCase() ?? "";
        if (msg.includes("expire")) {
            throw new Error("OTP has expired. Please request a new one.");
        }
        if (msg.includes("invalid") || msg.includes("mismatch")) {
            throw new Error("Invalid OTP. Please try again.");
        }
        throw new Error(`OTP verification failed: ${data.message}`);
    }
}
/**
 * Send an OTP to the given email address via MSG91 transactional email.
 * @param email Recipient email address
 * @param otp   OTP code
 */
async function sendEmailOtpViaMSG91(email, otp) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    if (!authKey) {
        throw new Error("MSG91 is not configured. Set MSG91_AUTH_KEY in your .env file.");
    }
    const url = "https://control.msg91.com/api/v5/email/send";
    const body = {
        recipients: [
            {
                to: [{ email: email.trim() }],
                variables: { otp }
            }
        ],
        from: { name: "SDTech Support", email: "support@sdtech.com" },
        template_id: templateId
    };
    const response = await fetch(url, {
        method: "POST",
        headers: {
            authkey: authKey,
            "Content-Type": "application/json"
        },
        body: JSON.stringify(body)
    });
    const data = await response.json();
    if (data.type !== "success") {
        throw new Error(`MSG91 send email OTP failed: ${data.message}`);
    }
}
//# sourceMappingURL=msg91.js.map