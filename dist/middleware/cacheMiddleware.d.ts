import { Request, Response, NextFunction } from "express";
/**
 * Middleware to cache HTTP GET responses in Redis.
 * @param durationInSeconds TTL for the cache in seconds
 */
export declare const cacheResponse: (durationInSeconds?: number) => (req: Request, res: Response, next: NextFunction) => Promise<void>;
//# sourceMappingURL=cacheMiddleware.d.ts.map