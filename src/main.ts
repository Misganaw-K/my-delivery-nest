import { NestFactory } from "@nestjs/core"
import { ValidationPipe, Logger, BadRequestException } from "@nestjs/common"
import { AppModule } from "./app.module"
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger"
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor"
import { HttpExceptionFilter } from "./common/filters/http-exception.filter"
import { ConfigService } from "@nestjs/config"
import * as compression from "compression"
import * as helmet from "helmet"
import * as fs from "fs"
import * as path from "path"
import { NestExpressApplication } from "@nestjs/platform-express"
import { ensureSuperAdmin } from "./scripts/create-super-admin"

async function bootstrap() {
  await ensureSuperAdmin();
  const logger = new Logger("Bootstrap")
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    rawBody: true, // Required for Stripe webhooks
  })
  
  const configService = app.get(ConfigService)

  // Create uploads directory and subdirectories if they don't exist
  const uploadsDir = path.join(process.cwd(), "uploads")
  const profilesDir = path.join(uploadsDir, "profiles")
  if (!fs.existsSync(uploadsDir)) {
    fs.mkdirSync(uploadsDir, { recursive: true })
    logger.log("Created uploads directory")
  }
  if (!fs.existsSync(profilesDir)) {
    fs.mkdirSync(profilesDir, { recursive: true })
    logger.log("Created profiles directory")
  }

  // Serve static files
  app.useStaticAssets(path.join(process.cwd(), 'uploads'), {
    prefix: '/uploads',
  })

  // Create logs directory if it doesn't exist
  const logsDir = path.join(process.cwd(), "logs")
  if (!fs.existsSync(logsDir)) {
    fs.mkdirSync(logsDir, { recursive: true })
    logger.log("Created logs directory")
  }

  // Security middleware
  app.use(
    helmet.default({
      crossOriginEmbedderPolicy: false,
      contentSecurityPolicy: {
        directives: {
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
    })
  )
  
  // Compression
  app.use(compression())

  // Global pipes, interceptors, and filters
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => {
        const result = errors.map((error) => ({
          property: error.property,
          constraints: error.constraints,
        }));
        return new BadRequestException(result);
      },
    })
  )
  
  app.useGlobalInterceptors(new LoggingInterceptor())
  app.useGlobalFilters(new HttpExceptionFilter())

  // CORS configuration
  const corsOrigins = configService.get("CORS_ORIGINS")?.split(",") || [
    "http://localhost:5000",
    "http://localhost:3001",
    /flutter/i, // Allow any origin containing 'flutter' (for Flutter web)
    /web/i      // Allow any origin containing 'web' (for web clients)
  ]

  app.enableCors({
    origin: (origin, callback) => {
      // Allow requests with no origin (like mobile apps or curl)
      if (!origin) return callback(null, true);
      // Allow if origin matches any of the allowed origins or regex
      if (
        corsOrigins.some((allowed) =>
          typeof allowed === 'string' ? allowed === origin : allowed.test(origin)
        )
      ) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'), false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "stripe-signature"],
  })

  // API prefix
  app.setGlobalPrefix("api/v1", {
    exclude: ["/health", "/uploads/*"],
  })

  // Swagger documentation
  const config = new DocumentBuilder()
    .setTitle("Delivery App API")
    .setDescription(`
      Comprehensive delivery app backend API with the following features:
      
      🔐 **Authentication**
      - Phone-based OTP authentication for customers and drivers
      - Email/password authentication for admins
      - JWT token-based authorization
      - Password reset functionality
      
      📱 **Core Features**
      - Order management and tracking
      - Real-time delivery tracking with WebSockets
      - Vehicle registration and approval
      - File upload for documents and images
      - Push notifications
      - Payment processing with Stripe
      
      📊 **Analytics & Reporting**
      - Comprehensive statistics and analytics
      - User history and performance metrics
      - Revenue tracking and reporting
      
      🛠️ **Additional Features**
      - Redis caching for performance
      - Rate limiting and security
      - Comprehensive logging
      - Health monitoring

      🔑 **Authorization**
      For protected endpoints, use Bearer token authentication.
      1. Get your token from /api/auth/customer/verify-otp
      2. Click the "Authorize" button at the top
      3. Enter your token with format: Bearer your_token_here
    `)
    .setVersion("1.0.0")
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        name: 'Authorization',
        description: 'Enter your bearer token in the format: Bearer <token>',
        in: 'header'
      },
      'access-token', // This name here should match the one used in @ApiBearerAuth() decorator
    )
    .addTag("Authentication", "User authentication and authorization")
    .addTag("Users", "User management and profiles")
    .addTag("Orders", "Order creation and management")
    .addTag("Delivery", "Delivery tracking and management")
    .addTag("Vehicles", "Vehicle registration and approval")
    .addTag("Statistics", "Analytics and reporting")
    .addTag("File Upload", "File and image upload")
    .addTag("Payment", "Payment processing")
    .addTag("Health", "Health monitoring")
    .addTag("Settings", "Manage application settings")
    .build()

  const document = SwaggerModule.createDocument(app, config)
  SwaggerModule.setup("api/docs", app, document, {
    customSiteTitle: "Delivery App API Documentation",
    customfavIcon: "/favicon.ico",
    customCss: ".topbar-wrapper .link { display: none; }"
  })

  await app.listen(4000)
}

bootstrap()
