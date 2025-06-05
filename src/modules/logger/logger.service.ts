import { Injectable, type LoggerService as NestLoggerService, Inject } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import * as winston from "winston"
import * as DailyRotateFile from "winston-daily-rotate-file"

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: winston.Logger

  constructor(
    @Inject(ConfigService)
    private readonly configService: ConfigService
  ) {
    this.logger = winston.createLogger({
      level: this.configService.get("LOG_LEVEL", "info"),
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      defaultMeta: { service: "delivery-app" },
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(winston.format.colorize(), winston.format.simple()),
        }),
        new DailyRotateFile({
          filename: "logs/application-%DATE%.log",
          datePattern: "YYYY-MM-DD",
          zippedArchive: true,
          maxSize: "20m",
          maxFiles: "14d",
        }),
        new DailyRotateFile({
          filename: "logs/error-%DATE%.log",
          datePattern: "YYYY-MM-DD",
          zippedArchive: true,
          maxSize: "20m",
          maxFiles: "30d",
          level: "error",
        }),
      ],
    })
  }

  log(message: string, context?: string) {
    this.logger.info(message, { context })
  }

  error(message: string, trace?: string, context?: string) {
    this.logger.error(message, { trace, context })
  }

  warn(message: string, context?: string) {
    this.logger.warn(message, { context })
  }

  debug(message: string, context?: string) {
    this.logger.debug(message, { context })
  }

  verbose(message: string, context?: string) {
    this.logger.verbose(message, { context })
  }
}
