import type { ConfigService } from "@nestjs/config"

export class MockServicesConfig {
  static isMockMode(configService: ConfigService, service: string): boolean {
    const isDevelopment = configService.get("NODE_ENV") === "development"
    const mockService = configService.get(`MOCK_${service.toUpperCase()}`, "false") === "true"

    return isDevelopment && mockService
  }

  static getMockCredentials() {
    return {
      twilio: {
        accountSid: "ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx",
        authToken: "mock_auth_token",
        phoneNumber: "+1234567890",
      },
      stripe: {
        secretKey: "sk_test_mock_key",
        publishableKey: "pk_test_mock_key",
        webhookSecret: "whsec_mock_secret",
      },
      firebase: {
        projectId: "mock-delivery-app",
        privateKey: "mock_private_key",
        clientEmail: "mock@serviceaccount.com",
      },
      aws: {
        accessKeyId: "MOCK_ACCESS_KEY",
        secretAccessKey: "MOCK_SECRET_KEY",
        region: "us-east-1",
        bucket: "mock-bucket",
      },
      smtp: {
        host: "smtp.mock.com",
        port: 587,
        user: "mock@example.com",
        password: "mock_password",
      },
    }
  }

  static logMockService(service: string, action: string, data?: any) {
    console.log(`🔧 [MOCK ${service.toUpperCase()}] ${action}`, data ? JSON.stringify(data, null, 2) : "")
  }
}
