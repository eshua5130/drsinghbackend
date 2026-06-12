import * as dotenv from 'dotenv';
dotenv.config();

const authKey = process.env.MSG91_AUTH_KEY;
const templateId = process.env.MSG91_EMAIL_TEMPLATE_ID || "template_12_06_2026_10_06_4";
const email = "test@example.com";
const otp = "123456";

const run = async () => {
  const url = "https://control.msg91.com/api/v5/email/send";
  const body = {
    recipients: [
      {
        to: [{ email: email.trim() }],
        variables: { otp }
      }
    ],
    from: { name: "SDTech Support", email: "support@sdtech.com" },
    template_id: templateId,
    domain: "sdtech.com" // maybe domain is required? We will test it.
  };

  const response = await fetch(url, {
    method: "POST",
    headers: {
      authkey: authKey as string,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(body)
  });

  const data = await response.text();
  console.log("MSG91 Response:", data);
};

run().catch(console.error);
