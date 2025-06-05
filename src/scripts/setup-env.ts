import { writeFileSync } from "fs"
import { join } from "path"
import { config } from "dotenv"

config() // Load existing env vars

const envPath = join(process.cwd(), ".env")

console.log("🚀 Setting up environment variables...")

console.log("\n📋 Required credentials:")
console.log("   - Database connection details")
console.log("   - JWT secret key")
console.log("   - SMTP server credentials")

const envContent = `# Application
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_NAME=delivery_db

# JWT
JWT_SECRET=${process.env.JWT_SECRET || "your-jwt-secret-key"}

# Email (SMTP)
SMTP_HOST=${process.env.SMTP_HOST || "smtp.example.com"}
SMTP_PORT=${process.env.SMTP_PORT || "587"}
SMTP_USER=${process.env.SMTP_USER || "your-smtp-username"}
SMTP_PASS=${process.env.SMTP_PASS || "your-smtp-password"}
SMTP_FROM=${process.env.SMTP_FROM || "noreply@example.com"}

# File Upload
UPLOAD_DIR=uploads
MAX_FILE_SIZE=5242880 # 5MB

# Rate Limiting
THROTTLE_TTL=60
THROTTLE_LIMIT=100

# Cache
CACHE_TTL=3600

# Logging
LOG_LEVEL=debug
`

try {
  writeFileSync(envPath, envContent)
  console.log("\n✅ Environment file created successfully!")
  console.log(`📝 Please update the values in ${envPath} with your actual configuration.`)
} catch (error) {
  console.error("\n❌ Error creating environment file:", error)
  process.exit(1)
}
