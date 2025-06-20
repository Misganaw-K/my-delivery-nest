import {
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

interface DriverLocationPayload {
  driverId: string;
  latitude: number;
  longitude: number;
  isAvailable: boolean;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class DriverLocationGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  // In-memory map of driverId to location
  private driverLocations: Map<string, DriverLocationPayload> = new Map();

  async handleConnection(client: Socket) {
    // Optionally authenticate here
    // You can extract JWT from client.handshake.headers.authorization
  }

  async handleDisconnect(client: Socket) {
    // Optionally remove driver from map
    // You can use client.data.driverId if set during join
  }

  @SubscribeMessage('driver:location')
  handleDriverLocation(
    @MessageBody() data: DriverLocationPayload,
    @ConnectedSocket() client: Socket,
  ) {
    // Save/update driver's location
    this.driverLocations.set(data.driverId, data);
    client.data.driverId = data.driverId;

    // Broadcast to all customers (or filter by area)
    this.server.emit('drivers:live', Array.from(this.driverLocations.values()));
  }

  // (Optional) Customer can subscribe to live updates
  @SubscribeMessage('customer:subscribeDrivers')
  handleCustomerSubscribe(
    @MessageBody() payload: { latitude: number; longitude: number; radius: number },
    @ConnectedSocket() client: Socket,
  ) {
    // Filter drivers by radius and send only those
    const { latitude, longitude, radius } = payload;
    const drivers = Array.from(this.driverLocations.values()).filter(driver => {
      const dist = this.calculateDistance(latitude, longitude, driver.latitude, driver.longitude);
      return dist <= radius;
    });
    client.emit('drivers:live', drivers);
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // km
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }
} 