import { Injectable } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"

import { User } from "../user/entities/user.entity"
import { Order } from "../order/entities/order.entity"
import { Delivery } from "../delivery/entities/delivery.entity"
import { Vehicle } from "../vehicle/entities/vehicle.entity"
import { UserRole } from "../../common/enums/user-role.enum"
import { OrderStatus } from "../../common/enums/order-status.enum"
import { VehicleStatus } from "../../common/enums/vehicle-status.enum"

@Injectable()
export class StatisticsService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Delivery)
    private readonly deliveryRepository: Repository<Delivery>,
    @InjectRepository(Vehicle)
    private readonly vehicleRepository: Repository<Vehicle>,
  ) {}

  async getDashboardStats() {
    const [
      totalCustomers,
      totalDrivers,
      totalOrders,
      completedOrders,
      pendingOrders,
      totalRevenue,
      approvedVehicles,
      pendingVehicles,
    ] = await Promise.all([
      this.userRepository.count({ where: { role: UserRole.CUSTOMER, isActive: true } }),
      this.userRepository.count({ where: { role: UserRole.DRIVER, isActive: true } }),
      this.orderRepository.count(),
      this.orderRepository.count({ where: { status: OrderStatus.DELIVERED } }),
      this.orderRepository.count({ where: { status: OrderStatus.PENDING } }),
      this.getTotalRevenue(),
      this.vehicleRepository.count({ where: { status: VehicleStatus.APPROVED } }),
      this.vehicleRepository.count({ where: { status: VehicleStatus.PENDING } }),
    ])

    return {
      users: {
        totalCustomers,
        totalDrivers,
        total: totalCustomers + totalDrivers,
      },
      orders: {
        total: totalOrders,
        completed: completedOrders,
        pending: pendingOrders,
        completionRate: totalOrders > 0 ? (completedOrders / totalOrders) * 100 : 0,
      },
      revenue: {
        total: totalRevenue,
        averageOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
      },
      vehicles: {
        approved: approvedVehicles,
        pending: pendingVehicles,
        total: approvedVehicles + pendingVehicles,
      },
    }
  }

  async getOrderStatsByPeriod(period: "daily" | "weekly" | "monthly") {
    let dateFormat: string
    let groupBy: string

    switch (period) {
      case "daily":
        dateFormat = "YYYY-MM-DD"
        groupBy = "day"
        break
      case "weekly":
        dateFormat = "YYYY-WW"
        groupBy = "week"
        break
      case "monthly":
        dateFormat = "YYYY-MM"
        groupBy = "month"
        break
    }

    const stats = await this.orderRepository
      .createQueryBuilder("order")
      .select(`DATE_TRUNC('${groupBy}', order.createdAt)`, "period")
      .addSelect("COUNT(order.id)", "totalOrders")
      .addSelect("SUM(order.finalAmount)", "totalRevenue")
      .addSelect("COUNT(CASE WHEN order.status = :delivered THEN 1 END)", "completedOrders")
      .setParameter("delivered", OrderStatus.DELIVERED)
      .groupBy("period")
      .orderBy("period", "DESC")
      .limit(30)
      .getRawMany()

    return stats.map((stat) => ({
      period: stat.period,
      totalOrders: Number.parseInt(stat.totalOrders),
      completedOrders: Number.parseInt(stat.completedOrders),
      totalRevenue: Number.parseFloat(stat.totalRevenue) || 0,
    }))
  }

  async getTopDrivers(limit = 10) {
    const topDrivers = await this.deliveryRepository
      .createQueryBuilder("delivery")
      .select("delivery.driverId", "driverId")
      .addSelect("driver.fullName", "driverName")
      .addSelect("COUNT(delivery.id)", "totalDeliveries")
      .addSelect("SUM(delivery.driverEarnings)", "totalEarnings")
      .addSelect("AVG(delivery.driverEarnings)", "averageEarnings")
      .leftJoin("delivery.driver", "driver")
      .where("delivery.isCompleted = :isCompleted", { isCompleted: true })
      .groupBy("delivery.driverId, driver.fullName")
      .orderBy("totalDeliveries", "DESC")
      .limit(limit)
      .getRawMany()

    return topDrivers.map((driver) => ({
      driverId: driver.driverId,
      driverName: driver.driverName,
      totalDeliveries: Number.parseInt(driver.totalDeliveries),
      totalEarnings: Number.parseFloat(driver.totalEarnings),
      averageEarnings: Number.parseFloat(driver.averageEarnings),
    }))
  }

  async getTopCustomers(limit = 10) {
    const topCustomers = await this.orderRepository
      .createQueryBuilder("order")
      .select("order.customerId", "customerId")
      .addSelect("customer.fullName", "customerName")
      .addSelect("COUNT(order.id)", "totalOrders")
      .addSelect("SUM(order.finalAmount)", "totalSpent")
      .addSelect("AVG(order.finalAmount)", "averageOrderValue")
      .leftJoin("order.customer", "customer")
      .where("order.status = :status", { status: OrderStatus.DELIVERED })
      .groupBy("order.customerId, customer.fullName")
      .orderBy("totalSpent", "DESC")
      .limit(limit)
      .getRawMany()

    return topCustomers.map((customer) => ({
      customerId: customer.customerId,
      customerName: customer.customerName,
      totalOrders: Number.parseInt(customer.totalOrders),
      totalSpent: Number.parseFloat(customer.totalSpent),
      averageOrderValue: Number.parseFloat(customer.averageOrderValue),
    }))
  }

  async getRevenueByDeliveryType() {
    const revenueStats = await this.orderRepository
      .createQueryBuilder("order")
      .select("order.deliveryType", "deliveryType")
      .addSelect("COUNT(order.id)", "totalOrders")
      .addSelect("SUM(order.finalAmount)", "totalRevenue")
      .addSelect("AVG(order.finalAmount)", "averageOrderValue")
      .where("order.status = :status", { status: OrderStatus.DELIVERED })
      .groupBy("order.deliveryType")
      .getRawMany()

    return revenueStats.map((stat) => ({
      deliveryType: stat.deliveryType,
      totalOrders: Number.parseInt(stat.totalOrders),
      totalRevenue: Number.parseFloat(stat.totalRevenue),
      averageOrderValue: Number.parseFloat(stat.averageOrderValue),
    }))
  }

  private async getTotalRevenue(): Promise<number> {
    const result = await this.orderRepository
      .createQueryBuilder("order")
      .select("SUM(order.finalAmount)", "total")
      .where("order.status = :status", { status: OrderStatus.DELIVERED })
      .getRawOne()

    return Number.parseFloat(result.total) || 0
  }
}
