import Redis from "ioredis";
import dotenv from "dotenv";

dotenv.config();

const REDIS_URI = process.env.REDIS_URI || "redis://127.0.0.1:6379";

const redisClient = new Redis(REDIS_URI, {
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

export default redisClient;
