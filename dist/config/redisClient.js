"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const ioredis_1 = __importDefault(require("ioredis"));
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const REDIS_URI = process.env.REDIS_URI || "redis://127.0.0.1:6379";
const redisClient = new ioredis_1.default(REDIS_URI, {
    maxRetriesPerRequest: null,
    retryStrategy(times) {
        const delay = Math.min(times * 50, 2000);
        return delay;
    },
});
redisClient.on("connect", () => {
    console.log("Redis Connected successfully");
});
redisClient.on("error", (error) => {
    console.error("Redis Connection Error:", error);
});
exports.default = redisClient;
//# sourceMappingURL=redisClient.js.map