import { plainToClass } from "class-transformer"
import { IsEnum, IsNumber, IsString, validateSync, IsOptional } from "class-validator"

enum Environment {
  Development = "development",
  Production = "production",
  Test = "test",
}

class EnvironmentVariables {
  // Required variables
  // @IsString()
  // DB_HOST: string

  // @IsNumber()
  // DB_PORT: number

  // @IsString()
  // DB_USERNAME: string

  // @IsString()
  // DB_PASSWORD: string

  // @IsString()
  // DB_NAME: string

  @IsString()
  DATABASE_URL: string

  @IsString()
  JWT_SECRET: string

  @IsEnum(Environment)
  NODE_ENV: Environment

  @IsNumber()
  PORT: number

  // Optional variables
  @IsString()
  @IsOptional()
  TWILIO_ACCOUNT_SID?: string

  @IsString()
  @IsOptional()
  TWILIO_AUTH_TOKEN?: string

  @IsString()
  @IsOptional()
  TWILIO_PHONE_NUMBER?: string

  @IsString()
  @IsOptional()
  API_URL?: string

  @IsString()
  @IsOptional()
  CORS_ORIGINS?: string
}

export function validate(config: Record<string, unknown>) {
  const validatedConfig = plainToClass(EnvironmentVariables, {
    ...config,
    PORT: config.PORT ? Number.parseInt(config.PORT as string, 10) : undefined,
    DB_PORT: config.DB_PORT ? Number.parseInt(config.DB_PORT as string, 10) : undefined,
  })

  const errors = validateSync(validatedConfig, { skipMissingProperties: false })

  if (errors.length > 0) {
    console.error("Environment validation errors:")
    errors.forEach((error) => {
      console.error(`- ${error.property}: ${Object.values(error.constraints).join(", ")}`)
    })
    throw new Error("Environment validation failed")
  }

  return validatedConfig
}
