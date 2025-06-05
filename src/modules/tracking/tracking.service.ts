import { Injectable } from "@nestjs/common"

interface ClientInfo {
  orderId: string
  userType: "customer" | "driver"
  socketId: string
}

interface DriverLocation {
  latitude: number
  longitude: number
  heading?: number
  timestamp: Date
}

@Injectable()
export class TrackingService {
  private clients: Map<string, ClientInfo> = new Map()
  private driverLocations: Map<string, DriverLocation> = new Map()

  addClient(socketId: string, clientInfo: ClientInfo) {
    this.clients.set(socketId, clientInfo)
  }

  removeClient(socketId: string) {
    this.clients.delete(socketId)
  }

  getClient(socketId: string): ClientInfo | undefined {
    return this.clients.get(socketId)
  }

  async updateDriverLocation(orderId: string, location: DriverLocation) {
    this.driverLocations.set(orderId, location)

    // Here you could also save to database for persistence
    // await this.deliveryRepository.update(
    //   { orderId },
    //   {
    //     currentLatitude: location.latitude,
    //     currentLongitude: location.longitude,
    //   }
    // );
  }

  async getDriverLocation(orderId: string): Promise<DriverLocation | undefined> {
    return this.driverLocations.get(orderId)
  }

  getActiveClientsForOrder(orderId: string): ClientInfo[] {
    return Array.from(this.clients.values()).filter((client) => client.orderId === orderId)
  }

  getActiveDrivers(): string[] {
    return Array.from(this.clients.values())
      .filter((client) => client.userType === "driver")
      .map((client) => client.orderId)
  }

  getActiveCustomers(): string[] {
    return Array.from(this.clients.values())
      .filter((client) => client.userType === "customer")
      .map((client) => client.orderId)
  }
}
