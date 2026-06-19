"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheResponse = void 0;
const redisClient_1 = __importDefault(require("../config/redisClient"));
/**
 * Middleware to cache HTTP GET responses in Redis.
 * @param durationInSeconds TTL for the cache in seconds
 */
const cacheResponse = (durationInSeconds = 300) => {
    return async (req, res, next) => {
        // Only cache GET requests
        if (req.method !== "GET") {
            return next();
        }
        // Construct a unique cache key based on the URL and query parameters
        const cacheKey = `cache:${req.originalUrl}`;
        try {
            const cachedData = await redisClient_1.default.get(cacheKey);
            if (cachedData) {
                // Cache hit
                res.json(JSON.parse(cachedData));
                return;
            }
            // Cache miss: Intercept the res.json to capture the response data
            const originalJson = res.json.bind(res);
            res.json = (body) => {
                // Only cache successful responses
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    redisClient_1.default
                        .set(cacheKey, JSON.stringify(body), "EX", durationInSeconds)
                        .catch((err) => {
                        console.error("Redis Cache Set Error:", err);
                    });
                }
                return originalJson(body);
            };
            next();
        }
        catch (error) {
            console.error("Redis Cache Get Error:", error);
            // On Redis error, just proceed without caching to not break the API
            next();
        }
    };
};
exports.cacheResponse = cacheResponse;
//# sourceMappingURL=cacheMiddleware.js.map