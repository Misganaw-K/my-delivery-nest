import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { User } from '../modules/user/entities/user.entity';
import { UserRole } from '../common/enums/user-role.enum';
import { PasswordService } from '../modules/auth/services/password.service';

@Injectable()
export class DatabaseSeeder implements OnModuleInit {
  private readonly logger = new Logger(DatabaseSeeder.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly configService: ConfigService,
    private readonly passwordService: PasswordService,
  ) {}

  async onModuleInit() {
    this.logger.log('Starting database seeding...');
    try {
      await this.seedSuperAdmin();
      this.logger.log('Database seeding completed successfully');
    } catch (error) {
      this.logger.error('Database seeding failed:', error);
      // Throw the error to prevent the application from starting with an incomplete database
      throw error;
    }
  }

  private async seedSuperAdmin() {
    try {
      // Fixed admin credentials for consistency
      const adminCredentials = {
        email: 'admin@shega.com',
        password: 'Admin123',  // Simpler password
        fullName: 'Super Admin',
        phoneNumber: '+251911111111',
        role: UserRole.ADMIN,
        isEmailVerified: true,
        isPhoneVerified: true,
        isActive: true,
        address: 'System Generated'
      };

      this.logger.log(`Checking for existing super admin with email: ${adminCredentials.email}`);

      // Check if super admin already exists by email or phoneNumber
      const existingAdmin = await this.userRepository.findOne({
        where: [
          { email: adminCredentials.email },
          { phoneNumber: adminCredentials.phoneNumber }
        ]
      });

      // Hash the password
      const hashedPassword = await this.passwordService.hashPassword(adminCredentials.password);

      if (!existingAdmin) {
        this.logger.log('No existing super admin found. Creating new super admin...');

        // Create admin user
        const superAdmin = this.userRepository.create({
          ...adminCredentials,
          password: hashedPassword
        });

        // Save the admin user
        const savedAdmin = await this.userRepository.save(superAdmin);
        this.logger.log(`Super admin created successfully with ID: ${savedAdmin.id}`);
        this.logger.log('Admin login credentials:');
        this.logger.log(`Email: ${adminCredentials.email}`);
        this.logger.log(`Password: ${adminCredentials.password}`);
      } else {
        this.logger.log(`Super admin exists with ID: ${existingAdmin.id}. Updating password...`);
        
        // Update the admin's password
        existingAdmin.password = hashedPassword;
        await this.userRepository.save(existingAdmin);
        
        this.logger.log('Admin password updated. New login credentials:');
        this.logger.log(`Email: ${adminCredentials.email}`);
        this.logger.log(`Password: ${adminCredentials.password}`);
      }
    } catch (error) {
      this.logger.error('Error in seedSuperAdmin:', error);
      throw error;
    }
  }
} 