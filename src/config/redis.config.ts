import type { ConfigService } from "@nestjs/config"

export const getRedisConfig = (configService: ConfigService) => ({
  host: configService.get("REDIS_HOST", "localhost"),
  port: configService.get("REDIS_PORT", 6379),
  password: configService.get("REDIS_PASSWORD"),
  db: configService.get("REDIS_DB", 0),
  retryAttempts: 3,
  retryDelay: 1000,
  maxRetriesPerRequest: 3,
  lazyConnect: true,
  keepAlive: 30000,
  family: 4,
  keyPrefix: configService.get("REDIS_KEY_PREFIX", "delivery_app:"),
})
