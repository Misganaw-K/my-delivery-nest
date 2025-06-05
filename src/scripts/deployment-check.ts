import { NestFactory } from "@nestjs/core"
import { AppModule } from "../app.module"
import { DataSource } from "typeorm"
import { ConfigService } from "@nestjs/config"

async function deploymentCheck() {
  console.log("🔍 Running deployment health check...\n")

  try {
    // Create application context
    const app = await NestFactory.createApplicationContext(AppModule)
    const configService = app.get(ConfigService)

    // Check environment variables
    console.log("📋 Environment Variables Check:")
    const requiredEnvVars = [
      "DB_HOST",
      "DB_PORT",
      "DB_USERNAME",
      "DB_PASSWORD",
      "DB_NAME",
      "JWT_SECRET",
      "NODE_ENV",
      "PORT",
    ]

    const optionalEnvVars = ["TWILIO_ACCOUNT_SID", "TWILIO_AUTH_TOKEN", "TWILIO_PHONE_NUMBER"]

    let allRequired = true
    for (const envVar of requiredEnvVars) {
      const value = configService.get(envVar)
      if (value) {
        console.log(`✅ ${envVar}: Set`)
      } else {
        console.log(`❌ ${envVar}: Missing`)
        allRequired = false
      }
    }

    console.log("\n📋 Optional Environment Variables:")
    for (const envVar of optionalEnvVars) {
      const value = configService.get(envVar)
      if (value) {
        console.log(`✅ ${envVar}: Set`)
      } else {
        console.log(`⚠️  ${envVar}: Not set (SMS will be logged to console)`)
      }
    }

    // Check database connection
    console.log("\n🗄️  Database Connection Check:")
    try {
      const dataSource = new DataSource({
        type: "postgres",
        host: configService.get("DB_HOST"),
        port: configService.get("DB_PORT"),
        username: configService.get("DB_USERNAME"),
        password: configService.get("DB_PASSWORD"),
        database: configService.get("DB_NAME"),
        entities: [],
        synchronize: false,
      })

      await dataSource.initialize()
      console.log("✅ Database connection successful")

      // Check if tables exist
      const queryRunner = dataSource.createQueryRunner()
      const tables = await queryRunner.getTables()

      const expectedTables = ["users", "orders", "deliveries", "vehicles", "otp_verifications", "promo_codes"]
      const existingTables = tables.map((table) => table.name)

      console.log("\n📊 Database Tables Check:")
      for (const table of expectedTables) {
        if (existingTables.includes(table)) {
          console.log(`✅ Table '${table}': Exists`)
        } else {
          console.log(`❌ Table '${table}': Missing`)
        }
      }

      await dataSource.destroy()
    } catch (error) {
      console.log(`❌ Database connection failed: ${error.message}`)
      allRequired = false
    }

    // Final status
    console.log("\n🎯 Deployment Status:")
    if (allRequired) {
      console.log("✅ All checks passed! Ready for deployment 🚀")
    } else {
      console.log("❌ Some checks failed. Please fix the issues above before deploying.")
    }

    await app.close()
  } catch (error) {
    console.error("❌ Deployment check failed:", error.message)
    process.exit(1)
  }
}

deploymentCheck()
