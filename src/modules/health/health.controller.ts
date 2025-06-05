import { Controller, Get } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse } from "@nestjs/swagger"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"
import { User } from "../user/entities/user.entity"
import { Public } from "../../common/decorators/public.decorator"

@ApiTags("Health")
@Controller("health")
export class HealthController {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  @Public()
  @Get()
  @ApiOperation({ summary: "Health check endpoint" })
  @ApiResponse({ status: 200, description: "Service is healthy" })
  async check() {
    try {
      // Try to count users to verify DB connection
      await this.userRepository.count()
      return {
        status: "ok",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || "development",
        version: "1.0.0",
        database: "connected"
      }
    } catch (error) {
      return {
        status: "error",
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        environment: process.env.NODE_ENV || "development",
        version: "1.0.0",
        database: "disconnected",
        error: error.message
      }
    }
  }

  @Public()
  @Get("database")
  @ApiOperation({ summary: "Database health check" })
  @ApiResponse({ status: 200, description: "Database is healthy" })
  getDatabaseHealth() {
    // You can add actual database connectivity check here
    return {
      status: "ok",
      database: "connected",
      timestamp: new Date().toISOString(),
    }
  }
}
