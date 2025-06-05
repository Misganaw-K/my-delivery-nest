import { Module } from "@nestjs/common"
import { CacheModule as NestCacheModule } from "@nestjs/cache-manager"
import { ConfigModule, ConfigService } from "@nestjs/config"
import { redisStore } from "cache-manager-redis-store"
import { getRedisConfig } from "../../config/redis.config"

@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        const redisConfig = getRedisConfig(configService)

        return {
          store: redisStore as any,
          ...redisConfig,
          ttl: 300, // 5 minutes default TTL
        }
      },
      inject: [ConfigService],
      isGlobal: true,
    }),
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
