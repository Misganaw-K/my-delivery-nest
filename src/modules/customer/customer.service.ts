import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Customer } from './entities/customer.entity';
import { Order } from '../order/entities/order.entity';
import { CreateCustomerDto } from './dto/create-customer.dto';
import { UpdateCustomerDto } from './dto/update-customer.dto';
import { OrderStatus } from '../../common/enums/order-status.enum';
import { SavedAddress } from './entities/saved-address.entity';
import { CreateSavedAddressDto } from './dto/create-saved-address.dto';
import { UpdateSavedAddressDto } from './dto/update-saved-address.dto';

@Injectable()
export class CustomerService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
  ) {}

  async create(createCustomerDto: CreateCustomerDto) {
    const customer = this.customerRepository.create(createCustomerDto);
    return this.customerRepository.save(customer);
  }

  async findAll(page: number = 1, limit: number = 10) {
    const [customers, total] = await this.customerRepository.findAndCount({
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' },
    });

    return {
      data: customers,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByPhone(phoneNumber: string) {
    return this.customerRepository.findOne({ where: { phoneNumber } });
  }

  async findOne(id: string) {
    const customer = await this.customerRepository.findOne({ 
      where: { id },
      // relations: ['orders'],
    });

    if (!customer) {
      throw new NotFoundException('Customer not found');
    }

    return customer;
  }

  async update(id: string, updateCustomerDto: UpdateCustomerDto) {
    const customer = await this.findOne(id);
    Object.assign(customer, updateCustomerDto);
    return this.customerRepository.save(customer);
  }

  async remove(id: string) {
    const customer = await this.findOne(id);
    return this.customerRepository.remove(customer);
  }

  async getOrderHistory(customerId: string, page = 1, limit = 10) {
    const query = this.orderRepository
      .createQueryBuilder("order")
      .leftJoinAndSelect("order.deliveries", "delivery")
      .leftJoinAndSelect("delivery.driver", "driver")
      .where("order.customerId = :customerId", { customerId })
      .orderBy("order.createdAt", "DESC")
      .skip((page - 1) * limit)
      .take(limit);

    const [orders, total] = await query.getManyAndCount();

    // Calculate customer statistics
    const stats = await this.getCustomerStats(customerId);

    return {
      orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      stats,
    };
  }

  async getCustomerStats(customerId: string) {
    const [totalOrders, completedOrders, totalSpent, averageRating] = await Promise.all([
      this.orderRepository.count({ where: { customerId } }),
      this.orderRepository.count({ where: { customerId, status: OrderStatus.DELIVERED } }),
      this.orderRepository
        .createQueryBuilder("order")
        .select("SUM(order.finalAmount)", "total")
        .where("order.customerId = :customerId", { customerId })
        .andWhere("order.status = :status", { status: OrderStatus.DELIVERED })
        .getRawOne()
        .then((result) => Number.parseFloat(result.total) || 0),
      // You can add rating calculation here if you have a rating system
      0,
    ]);

    return {
      totalOrders,
      completedOrders,
      totalSpent,
      averageOrderValue: completedOrders > 0 ? totalSpent / completedOrders : 0,
      averageRating,
    };
  }

  async createSavedAddress(customerId: string, dto: CreateSavedAddressDto) {
    const address = this.customerRepository.manager.create(SavedAddress, {
      ...dto,
      customerId,
    });
    return this.customerRepository.manager.save(SavedAddress, address);
  }

  async getSavedAddresses(customerId: string) {
    return this.customerRepository.manager.find(SavedAddress, {
      where: { customerId },
      order: { label: 'ASC' },
    });
  }

  async updateSavedAddress(customerId: string, addressId: string, dto: UpdateSavedAddressDto) {
    const address = await this.customerRepository.manager.findOne(SavedAddress, {
      where: { id: addressId, customerId },
    });
    if (!address) throw new Error('Address not found');
    Object.assign(address, dto);
    return this.customerRepository.manager.save(SavedAddress, address);
  }

  async deleteSavedAddress(customerId: string, addressId: string) {
    const address = await this.customerRepository.manager.findOne(SavedAddress, {
      where: { id: addressId, customerId },
    });
    if (!address) throw new Error('Address not found');
    return this.customerRepository.manager.remove(SavedAddress, address);
  }
} 