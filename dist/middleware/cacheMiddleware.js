"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cacheResponse = void 0;
const memoryCache = new Map();
// Cleanup expired cache entries periodically
setInterval(() => {
    const now = Date.now();
    for (const [key, value] of memoryCache.entries()) {
        if (value.expiry < now) {
            memoryCache.delete(key);
        }
    }
}, 60000).unref(); // Run every minute
/**
 * Middleware to cache HTTP GET responses in memory.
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
            const cached = memoryCache.get(cacheKey);
            const now = Date.now();
            if (cached && cached.expiry > now) {
                // Cache hit
                res.json(cached.data);
                return;
            }
            else if (cached) {
                // Expired
                memoryCache.delete(cacheKey);
            }
            // Cache miss: Intercept the res.json to capture the response data
            const originalJson = res.json.bind(res);
            res.json = (body) => {
                // Only cache successful responses
                if (res.statusCode >= 200 && res.statusCode < 300) {
                    memoryCache.set(cacheKey, {
                        data: body,
                        expiry: Date.now() + durationInSeconds * 1000,
                    });
                }
                return originalJson(body);
            };
            next();
        }
        catch (error) {
            console.error("Cache Get Error:", error);
            next();
        }
    };
};
exports.cacheResponse = cacheResponse;
//# sourceMappingURL=cacheMiddleware.js.map