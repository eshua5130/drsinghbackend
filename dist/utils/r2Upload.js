"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadToR2 = uploadToR2;
exports.deleteFromR2 = deleteFromR2;
const client_s3_1 = require("@aws-sdk/client-s3");
const path_1 = __importDefault(require("path"));
const r2 = new client_s3_1.S3Client({
    region: "auto",
    endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
    credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID,
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
    },
});
const BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = process.env.R2_PUBLIC_URL;
function randomKey(folder, originalName) {
    const ext = path_1.default.extname(originalName) || "";
    const rand = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    return `${folder}/${rand}${ext}`;
}
async function uploadToR2(buffer, originalName, mimeType, folder = "uploads") {
    const key = randomKey(folder, originalName);
    await r2.send(new client_s3_1.PutObjectCommand({
        Bucket: BUCKET,
        Key: key,
        Body: buffer,
        ContentType: mimeType,
    }));
    return `${PUBLIC_URL}/${key}`;
}
async function deleteFromR2(publicUrl) {
    const key = publicUrl.replace(`${PUBLIC_URL}/`, "");
    await r2.send(new client_s3_1.DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
//# sourceMappingURL=r2Upload.js.map