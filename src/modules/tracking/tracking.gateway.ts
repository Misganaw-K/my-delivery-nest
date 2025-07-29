import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  type OnGatewayConnection,
  type OnGatewayDisconnect,
} from "@nestjs/websockets"
import type { Server, Socket } from "socket.io"
import { UseGuards } from "@nestjs/common"

import { TrackingService } from "./tracking.service"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"

@WebSocketGateway({
  cors: {
    origin: ["http://localhost:5000", "http://localhost:3001"],
    credentials: true,
  },
})
@UseGuards(JwtAuthGuard)
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server

  constructor(private readonly trackingService: TrackingService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`)
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`)
    this.trackingService.removeClient(client.id)
  }

  @SubscribeMessage("join-order-tracking")
  async handleJoinOrderTracking(data: { orderId: string; userType: "customer" | "driver" }, client: Socket) {
    const { orderId, userType } = data

    // Join the order room
    client.join(`order-${orderId}`)

    // Store client information
    this.trackingService.addClient(client.id, {
      orderId,
      userType,
      socketId: client.id,
    })

    client.emit("joined-order-tracking", { orderId, userType })
  }

  @SubscribeMessage("leave-order-tracking")
  async handleLeaveOrderTracking(data: { orderId: string }, client: Socket) {
    const { orderId } = data

    // Leave the order room
    client.leave(`order-${orderId}`)

    // Remove client information
    this.trackingService.removeClient(client.id)

    client.emit("left-order-tracking", { orderId })
  }

  @SubscribeMessage("driver-location-update")
  async handleDriverLocationUpdate(
    data: { orderId: string; latitude: number; longitude: number; heading?: number },
    client: Socket,
  ) {
    const { orderId, latitude, longitude, heading } = data

    // Update driver location in service
    await this.trackingService.updateDriverLocation(orderId, {
      latitude,
      longitude,
      heading,
      timestamp: new Date(),
    })

    // Broadcast location to all clients tracking this order
    this.server.to(`order-${orderId}`).emit("driver-location-updated", {
      orderId,
      latitude,
      longitude,
      heading,
      timestamp: new Date(),
    })
  }

  @SubscribeMessage("request-driver-location")
  async handleRequestDriverLocation(data: { orderId: string }, client: Socket) {
    const { orderId } = data

    // Get current driver location
    const location = await this.trackingService.getDriverLocation(orderId)

    if (location) {
      client.emit("driver-location-updated", {
        orderId,
        ...location,
      })
    }
  }

  // Method to send notifications to specific order participants
  async sendOrderNotification(orderId: string, notification: any) {
    this.server.to(`order-${orderId}`).emit("order-notification", notification)
  }

  // Method to send driver-specific notifications
  async sendDriverNotification(driverId: string, notification: any) {
    this.server.to(`driver-${driverId}`).emit("driver-notification", notification)
  }

  // Method to send customer-specific notifications
  async sendCustomerNotification(customerId: string, notification: any) {
    this.server.to(`customer-${customerId}`).emit("customer-notification", notification)
  }
}
