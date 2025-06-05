import { NestFactory } from "@nestjs/core"
import { AppModule } from "../../app.module"
import { Logger } from "@nestjs/common"

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule)
  const logger = new Logger("Seeder")

  try {
    logger.log("Starting database seeding...")

    // Add any other seeders here
    // Example: await app.get(CustomerSeeder).seed()

    logger.log("Database seeding completed!")
  } catch (error) {
    logger.error("Error during database seeding:", error)
  } finally {
    await app.close()
  }
}

bootstrap()
