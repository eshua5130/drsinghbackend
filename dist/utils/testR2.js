"use strict";
/**
 * Script to verify Cloudflare R2 uploads with the .env credentials.
 *
 * Usage:
 *   npx ts-node src/utils/testR2.ts
 */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const r2Upload_1 = require("./r2Upload");
async function run() {
    console.log("R2 configuration:");
    console.log(`- Account ID:  ${process.env.R2_ACCOUNT_ID}`);
    console.log(`- Access Key:  ${process.env.R2_ACCESS_KEY_ID}`);
    console.log(`- Bucket Name: ${process.env.R2_BUCKET_NAME}`);
    console.log(`- Public URL:  ${process.env.R2_PUBLIC_URL}`);
    if (!process.env.R2_ACCOUNT_ID || !process.env.R2_ACCESS_KEY_ID || !process.env.R2_SECRET_ACCESS_KEY || !process.env.R2_BUCKET_NAME) {
        console.error("\n❌ Error: Missing one or more R2 credentials in .env file");
        process.exit(1);
    }
    const sampleBuffer = Buffer.from("Cloudflare R2 verification file - SDTech registration upload testing content.");
    const originalName = "test-r2-verification.txt";
    const mimeType = "text/plain";
    const folder = "test-connection";
    console.log("\nUploading test file to Cloudflare R2...");
    const publicUrl = await (0, r2Upload_1.uploadToR2)(sampleBuffer, originalName, mimeType, folder);
    console.log("\n✔ Connection verified successfully!");
    console.log(`✔ File URL: ${publicUrl}\n`);
}
run().catch((err) => {
    console.error("\n❌ Connection error:", err);
    process.exit(1);
});
//# sourceMappingURL=testR2.js.map