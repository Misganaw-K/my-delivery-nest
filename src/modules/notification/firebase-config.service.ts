import { Injectable, OnModuleInit, Logger } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import * as admin from "firebase-admin"

@Injectable()
export class FirebaseConfigService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseConfigService.name)
  private firebaseApp: admin.app.App

  constructor(private readonly configService: ConfigService) {}

  async onModuleInit() {
    await this.initializeFirebase()
  }

  private async initializeFirebase() {
    try {
      // Check if Firebase is already initialized
      if (admin.apps.length > 0) {
        this.firebaseApp = admin.apps[0]
        this.logger.log("Firebase already initialized")
        return
      }

    
      const projectId = this.configService.get<string>("FIREBASE_PROJECT_ID")
      const privateKey = this.configService.get<string>("FIREBASE_PRIVATE_KEY")
      const clientEmail = this.configService.get<string>("FIREBASE_CLIENT_EMAIL")

      if (!projectId || !privateKey || !clientEmail) {
        this.logger.warn("Firebase configuration not found. Push notifications will be disabled.")
        return
      }

      // Initialize Firebase Admin SDK
      this.firebaseApp = admin.initializeApp({
        credential: admin.credential.cert({
          projectId,
          privateKey: privateKey.replace(/\\n/g, "\n"),
          clientEmail,
        }),
      })

      this.logger.log("Firebase Admin SDK initialized successfully")
    } catch (error) {
      this.logger.error("Failed to initialize Firebase Admin SDK:", error)
    }
  }

  getFirebaseApp(): admin.app.App | null {
    return this.firebaseApp || null
  }

  getMessaging(): admin.messaging.Messaging | null {
    return this.firebaseApp?.messaging() || null
  }

  isFirebaseAvailable(): boolean {
    return !!this.firebaseApp
  }
} 