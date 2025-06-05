import { Injectable, NotFoundException, ConflictException } from "@nestjs/common"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"

import { User } from "./entities/user.entity"
import { PasswordService } from "../auth/services/password.service"
import type { UpdateUserDto } from "./dto/update-user.dto"
import type { UserFilterDto } from "./dto/user-filter.dto"
import type { UserRole } from "../../common/enums/user-role.enum"

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly passwordService: PasswordService,
  ) {}

  // Profile management
  async getUserProfile(userId: string): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException("User not found")
    }

    return this.sanitizeUser(user)
  }

  async updateUserProfile(userId: string, updateUserDto: UpdateUserDto): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException("User not found")
    }

    Object.assign(user, updateUserDto)
    const updatedUser = await this.userRepository.save(user)

    return this.sanitizeUser(updatedUser)
  }

  // User management (Admin)
  async getAllUsers(filterDto: UserFilterDto) {
    const { role, status, search, page = 1, limit = 10, sortBy = "createdAt", sortOrder = "DESC" } = filterDto

    const query = this.userRepository
      .createQueryBuilder("user")
      .select([
        "user.id",
        "user.phoneNumber",
        "user.email",
        "user.fullName",
        "user.role",
        "user.isPhoneVerified",
        "user.isEmailVerified",
        "user.isActive",
        "user.profileImage",
        "user.address",
        "user.createdAt",
        "user.updatedAt",
      ])

    // Apply filters
    if (role) {
      query.andWhere("user.role = :role", { role })
    }

    if (status !== undefined) {
      query.andWhere("user.isActive = :status", { status })
    }

    if (search) {
      query.andWhere("(user.fullName ILIKE :search OR user.email ILIKE :search OR user.phoneNumber ILIKE :search)", {
        search: `%${search}%`,
      })
    }

    // Apply sorting
    query.orderBy(`user.${sortBy}`, sortOrder)

    // Apply pagination
    query.skip((page - 1) * limit).take(limit)

    const [users, total] = await query.getManyAndCount()

    return {
      users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    }
  }

  async getUserById(userId: string): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException("User not found")
    }

    return this.sanitizeUser(user)
  }

  async toggleUserStatus(userId: string): Promise<Omit<User, 'password'>> {
    const user = await this.userRepository.findOne({
      where: { id: userId },
    })

    if (!user) {
      throw new NotFoundException("User not found")
    }

    user.isActive = !user.isActive
    const updatedUser = await this.userRepository.save(user)

    return this.sanitizeUser(updatedUser)
  }

  // Utility methods
  async updateFcmToken(userId: string, fcmToken: string): Promise<void> {
    await this.userRepository.update(userId, { fcmToken })
  }

  async getUsersByRole(role: UserRole): Promise<User[]> {
    const users = await this.userRepository
      .createQueryBuilder("user")
      .select([
        "user.id",
        "user.phoneNumber",
        "user.email",
        "user.fullName",
        "user.role",
        "user.isPhoneVerified",
        "user.isEmailVerified",
        "user.isActive",
        "user.profileImage",
        "user.address",
        "user.createdAt",
      ])
      .where("user.role = :role", { role })
      .andWhere("user.isActive = :isActive", { isActive: true })
      .orderBy("user.createdAt", "DESC")
      .getMany()

    return users
  }

  private sanitizeUser(user: User): Omit<User, 'password'> {
    const { password, ...sanitized } = user
    return sanitized
  }

  async findByEmailAndRole(email: string, role: UserRole) {
    return this.userRepository.findOne({ 
      where: { 
        email,
        role
      } 
    });
  }

  async findByPhoneAndRole(phoneNumber: string, role: UserRole) {
    return this.userRepository.findOne({ 
      where: { 
        phoneNumber,
        role
      } 
    });
  }

  async create(data: Partial<User>): Promise<User> {
    const existingUser = await this.userRepository.findOne({
      where: [
        { email: data.email },
        { phoneNumber: data.phoneNumber }
      ]
    });

    if (existingUser) {
      throw new ConflictException('User with this email or phone number already exists');
    }

    // Hash password if provided
    if (data.password) {
      data.password = await this.passwordService.hashPassword(data.password);
    }

    const user = this.userRepository.create(data);
    return this.userRepository.save(user);
  }

  async update(id: string, data: Partial<User>): Promise<User> {
    const user = await this.findById(id);

    // Check for duplicate email/phone if being updated
    if (data.email && data.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: data.email }
      });
      if (existingUser) {
        throw new ConflictException('Email already exists');
      }
    }

    if (data.phoneNumber && data.phoneNumber !== user.phoneNumber) {
      const existingUser = await this.userRepository.findOne({
        where: { phoneNumber: data.phoneNumber }
      });
      if (existingUser) {
        throw new ConflictException('Phone number already exists');
      }
    }

    // Hash password if being updated
    if (data.password) {
      data.password = await this.passwordService.hashPassword(data.password);
    }

    Object.assign(user, data);
    return this.userRepository.save(user);
  }

  async findById(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
    });

    if (!user) {
      throw new NotFoundException("User not found");
    }

    return user;
  }

  async findByRole(role: UserRole, page: number = 1, limit: number = 10) {
    const [users, total] = await this.userRepository.findAndCount({
      where: { role },
      skip: (page - 1) * limit,
      take: limit,
      order: { createdAt: 'DESC' }
    });

    return {
      data: users,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async changePassword(id: string, currentPassword: string, newPassword: string): Promise<User> {
    const user = await this.findById(id);
    
    const isPasswordValid = await this.passwordService.comparePassword(currentPassword, user.password);
    if (!isPasswordValid) {
      throw new ConflictException('Current password is incorrect');
    }

    user.password = await this.passwordService.hashPassword(newPassword);
    return this.userRepository.save(user);
  }

  async delete(id: string): Promise<void> {
    const user = await this.findById(id);
    await this.userRepository.remove(user);
  }
}
