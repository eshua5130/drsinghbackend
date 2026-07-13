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
exports.sendCourseAnnouncementBatch = sendCourseAnnouncementBatch;
exports.sendPaymentSuccessSMS = sendPaymentSuccessSMS;
exports.sendPaymentRefundSMS = sendPaymentRefundSMS;
exports.sendPaymentRefundEmail = sendPaymentRefundEmail;
exports.sendPaymentSubmitSMS = sendPaymentSubmitSMS;
exports.sendPaymentSubmitEmail = sendPaymentSubmitEmail;
exports.sendPaymentSuccessEmail = sendPaymentSuccessEmail;
exports.sendRefundRequestSMS = sendRefundRequestSMS;
exports.sendRefundRequestEmail = sendRefundRequestEmail;
const MSG91_BASE = "https://control.msg91.com/api/v5/otp";
function isMsg91EmailSuccess(data) {
    return (data.type === "success" ||
        data.hasError === false ||
        (data.message && data.message.toLowerCase().includes("queued")));
}
/**
 * Send an OTP SMS to the given Indian mobile number via MSG91.
 * MSG91 generates the OTP internally and delivers it via the approved template.
 * @param mobile  10-digit Indian mobile number (without country code)
 * @returns       true on success, throws on failure
 */
async function sendOtpViaMSG91(mobile, customOtp) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_TEMPLATE_ID;
    if (!authKey || !templateId) {
        throw new Error("MSG91 is not configured. Set MSG91_AUTH_KEY and MSG91_TEMPLATE_ID in your .env file.");
    }
    // MSG91 requires the number in international format without +
    const mobileWithCC = `91${mobile.trim()}`;
    let url = `${MSG91_BASE}?template_id=${templateId}&mobile=${mobileWithCC}&authkey=${authKey}&otp_length=6`;
    if (customOtp) {
        url += `&otp=${customOtp}`;
    }
    const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
    });
    const data = (await response.json());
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
    const data = (await response.json());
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
    const templateId = process.env.MSG91_EMAIL_TEMPLATE_ID || "template_12_06_2026_10_06_4";
    if (!authKey) {
        throw new Error("MSG91 is not configured. Set MSG91_AUTH_KEY in your .env file.");
    }
    const domain = process.env.MSG91_DOMAIN || "sdtacademy.com";
    const fromEmail = process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com";
    const fromName = process.env.MSG91_FROM_NAME || "SDT Academy";
    const url = "https://control.msg91.com/api/v5/email/send";
    const body = {
        recipients: [
            {
                to: [{ email: email.trim() }],
                variables: { otp },
            },
        ],
        from: { name: fromName, email: fromEmail },
        domain: domain,
        template_id: templateId,
    };
    const response = await fetch(url, {
        method: "POST",
        headers: {
            authkey: authKey,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });
    const data = (await response.json());
    if (!isMsg91EmailSuccess(data)) {
        throw new Error(`MSG91 send email OTP failed: ${data.message || JSON.stringify(data)}`);
    }
}
/**
 * Send a course/workshop announcement email to a batch of recipients via MSG91.
 * All recipients receive the same template variables (no per-user personalisation needed).
 * Keep batch size ≤ 100 to stay within MSG91 limits.
 */
async function sendCourseAnnouncementBatch(emails, vars, templateId) {
    const authKey = process.env.MSG91_AUTH_KEY;
    if (!authKey || !templateId) {
        throw new Error("MSG91 course email not configured. Set MSG91_AUTH_KEY and template ID in .env");
    }
    const domain = process.env.MSG91_DOMAIN || "sdtacademy.com";
    const fromEmail = process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com";
    const fromName = process.env.MSG91_FROM_NAME || "SDT Academy";
    const body = {
        recipients: emails.map((email) => ({
            to: [{ email }],
            variables: vars,
        })),
        from: { name: fromName, email: fromEmail },
        domain,
        template_id: templateId,
    };
    const response = await fetch("https://control.msg91.com/api/v5/email/send", {
        method: "POST",
        headers: {
            authkey: authKey,
            "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
    });
    const data = (await response.json());
    if (data.type === "error") {
        throw new Error(`MSG91 course announcement batch failed: ${data.message}`);
    }
}
/**
 * Send a payment confirmation SMS to the user upon admin approval.
 * MSG91 SMS DLT templates require a template ID from your MSG91 dashboard.
 */
async function sendPaymentSuccessSMS(mobile, templateType, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = templateType === "registration"
        ? process.env.MSG91_SMS_PAYMENT_REG_TEMPLATE
        : process.env.MSG91_SMS_PAYMENT_COURSE_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Payment SMS not configured for ${templateType}. Please add MSG91_SMS_PAYMENT_REG_TEMPLATE and MSG91_SMS_PAYMENT_COURSE_TEMPLATE in .env`);
        return;
    }
    const mobileWithCC = `91${mobile.trim()}`;
    const url = "https://control.msg91.com/api/v5/flow/";
    const body = {
        template_id: templateId,
        short_url: "0",
        recipients: [
            {
                mobiles: mobileWithCC,
                ...variables,
            },
        ],
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (data.type === "error" || data.hasError) {
            console.warn(`[MSG91] send payment SMS failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[SMS] Sent ${templateType} payment confirmation to ${mobile}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send payment SMS error: ${err.message}`);
    }
}
/**
 * Send a payment refund SMS to the user upon admin refund.
 */
async function sendPaymentRefundSMS(mobile, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_SMS_PAYMENT_REFUND_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Payment Refund SMS not configured. Please add MSG91_SMS_PAYMENT_REFUND_TEMPLATE in .env`);
        return;
    }
    const mobileWithCC = `91${mobile.trim()}`;
    const url = "https://control.msg91.com/api/v5/flow/";
    const body = {
        template_id: templateId,
        short_url: "0",
        recipients: [
            {
                mobiles: mobileWithCC,
                ...variables,
            },
        ],
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (data.type === "error" || data.hasError) {
            console.warn(`[MSG91] send refund SMS failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[SMS] Sent payment refund confirmation to ${mobile}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send refund SMS error: ${err.message}`);
    }
}
/**
 * Send a payment refund email to the user upon admin refund.
 */
async function sendPaymentRefundEmail(email, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_EMAIL_PAYMENT_REFUND_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Payment Refund Email not configured. Please add MSG91_EMAIL_PAYMENT_REFUND_TEMPLATE in .env`);
        return;
    }
    const domain = process.env.MSG91_DOMAIN || "sdtacademy.com";
    const fromEmail = process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com";
    const fromName = process.env.MSG91_FROM_NAME || "SDT Academy";
    const url = "https://control.msg91.com/api/v5/email/send";
    const body = {
        recipients: [
            {
                to: [{ email: email.trim() }],
                variables: variables,
            },
        ],
        from: { name: fromName, email: fromEmail },
        domain: domain,
        template_id: templateId,
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (!isMsg91EmailSuccess(data)) {
            console.warn(`[MSG91] send refund email failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[Email] Sent payment refund confirmation to ${email}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send refund email error: ${err.message}`);
    }
}
/**
 * Send payment submission SMS confirmation to user.
 */
async function sendPaymentSubmitSMS(mobile, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_SMS_PAYMENT_SUBMIT_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Payment Submit SMS not configured. Add MSG91_SMS_PAYMENT_SUBMIT_TEMPLATE in .env`);
        return;
    }
    const mobileWithCC = `91${mobile.trim()}`;
    const url = "https://control.msg91.com/api/v5/flow/";
    const body = {
        template_id: templateId,
        short_url: "0",
        recipients: [
            {
                mobiles: mobileWithCC,
                ...variables,
            },
        ],
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (data.type === "error" || data.hasError) {
            console.warn(`[MSG91] send payment submit SMS failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[SMS] Sent payment submit SMS confirmation to ${mobile}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send payment submit SMS error: ${err.message}`);
    }
}
/**
 * Send payment submission Email confirmation to user.
 */
async function sendPaymentSubmitEmail(email, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_EMAIL_PAYMENT_SUBMIT_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Payment Submit Email not configured. Add MSG91_EMAIL_PAYMENT_SUBMIT_TEMPLATE in .env`);
        return;
    }
    const domain = process.env.MSG91_DOMAIN || "sdtacademy.com";
    const fromEmail = process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com";
    const fromName = process.env.MSG91_FROM_NAME || "SDT Academy";
    const url = "https://control.msg91.com/api/v5/email/send";
    const body = {
        recipients: [
            {
                to: [{ email: email.trim() }],
                variables: variables,
            },
        ],
        from: { name: fromName, email: fromEmail },
        domain: domain,
        template_id: templateId,
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (!isMsg91EmailSuccess(data)) {
            console.warn(`[MSG91] send payment submit email failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[Email] Sent payment submit email confirmation to ${email}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send payment submit email error: ${err.message}`);
    }
}
/**
 * Send payment success Email confirmation to user.
 */
async function sendPaymentSuccessEmail(email, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_EMAIL_PAYMENT_SUCCESS_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Payment Success Email not configured. Add MSG91_EMAIL_PAYMENT_SUCCESS_TEMPLATE in .env`);
        return;
    }
    const domain = process.env.MSG91_DOMAIN || "sdtacademy.com";
    const fromEmail = process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com";
    const fromName = process.env.MSG91_FROM_NAME || "SDT Academy";
    const url = "https://control.msg91.com/api/v5/email/send";
    const body = {
        recipients: [
            {
                to: [{ email: email.trim() }],
                variables: variables,
            },
        ],
        from: { name: fromName, email: fromEmail },
        domain: domain,
        template_id: templateId,
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (!isMsg91EmailSuccess(data)) {
            console.warn(`[MSG91] send payment success email failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[Email] Sent payment success email confirmation to ${email}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send payment success email error: ${err.message}`);
    }
}
/**
 * Send refund request SMS confirmation to user.
 */
async function sendRefundRequestSMS(mobile, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_SMS_REFUND_REQUEST_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Refund Request SMS not configured. Add MSG91_SMS_REFUND_REQUEST_TEMPLATE in .env`);
        return;
    }
    const mobileWithCC = `91${mobile.trim()}`;
    const url = "https://control.msg91.com/api/v5/flow/";
    const body = {
        template_id: templateId,
        short_url: "0",
        recipients: [
            {
                mobiles: mobileWithCC,
                ...variables,
            },
        ],
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (data.type === "error" || data.hasError) {
            console.warn(`[MSG91] send refund request SMS failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[SMS] Sent refund request SMS confirmation to ${mobile}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send refund request SMS error: ${err.message}`);
    }
}
/**
 * Send refund request Email confirmation to user.
 */
async function sendRefundRequestEmail(email, variables) {
    const authKey = process.env.MSG91_AUTH_KEY;
    const templateId = process.env.MSG91_EMAIL_REFUND_REQUEST_TEMPLATE;
    if (!authKey || !templateId) {
        console.warn(`[MSG91] Refund Request Email not configured. Add MSG91_EMAIL_REFUND_REQUEST_TEMPLATE in .env`);
        return;
    }
    const domain = process.env.MSG91_DOMAIN || "sdtacademy.com";
    const fromEmail = process.env.MSG91_FROM_EMAIL || "director@sdtacademy.com";
    const fromName = process.env.MSG91_FROM_NAME || "SDT Academy";
    const url = "https://control.msg91.com/api/v5/email/send";
    const body = {
        recipients: [
            {
                to: [{ email: email.trim() }],
                variables: variables,
            },
        ],
        from: { name: fromName, email: fromEmail },
        domain: domain,
        template_id: templateId,
    };
    try {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                authkey: authKey,
                "Content-Type": "application/json",
            },
            body: JSON.stringify(body),
        });
        const data = (await response.json());
        if (!isMsg91EmailSuccess(data)) {
            console.warn(`[MSG91] send refund request email failed: ${data.message || JSON.stringify(data)}`);
        }
        else {
            console.log(`[Email] Sent refund request email confirmation to ${email}`);
        }
    }
    catch (err) {
        console.warn(`[MSG91] send refund request email error: ${err.message}`);
    }
}
//# sourceMappingURL=msg91.js.map