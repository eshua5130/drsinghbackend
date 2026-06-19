import { Request, Response, NextFunction } from "express";
import redisClient from "../config/redisClient";

/**
 * Middleware to cache HTTP GET responses in Redis.
 * @param durationInSeconds TTL for the cache in seconds
 */
export const cacheResponse = (durationInSeconds: number = 300) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    // Only cache GET requests
    if (req.method !== "GET") {
      return next();
    }

    // Construct a unique cache key based on the URL and query parameters
    const cacheKey = `cache:${req.originalUrl}`;

    try {
      const cachedData = await redisClient.get(cacheKey);

      if (cachedData) {
        // Cache hit
        res.json(JSON.parse(cachedData));
        return;
      }

      // Cache miss: Intercept the res.json to capture the response data
      const originalJson = res.json.bind(res);

      res.json = (body: any) => {
        // Only cache successful responses
        if (res.statusCode >= 200 && res.statusCode < 300) {
          redisClient
            .set(cacheKey, JSON.stringify(body), "EX", durationInSeconds)
            .catch((err) => {
              console.error("Redis Cache Set Error:", err);
            });
        }
        return originalJson(body);
      };

      next();
    } catch (error) {
      console.error("Redis Cache Get Error:", error);
      // On Redis error, just proceed without caching to not break the API
      next();
    }
  };
};
