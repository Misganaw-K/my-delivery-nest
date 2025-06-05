import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UserService } from '../modules/user/user.service';
import { PasswordService } from '../modules/auth/services/password.service';
import { UserRole } from '../common/enums/user-role.enum';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userService = app.get(UserService);
  const passwordService = app.get(PasswordService);

  // Super admin credentials
  const superAdmin = {
    email: 'admin@shega.com',
    phoneNumber: '+251911111111',
    password: 'Admin123',  // Simpler password
    fullName: 'Super Admin',
    role: UserRole.ADMIN,
    isPhoneVerified: true,
    isEmailVerified: true,
    isActive: true,
  };

  try {
    // Check if super admin already exists
    const existingAdmin = await userService.findByEmailAndRole(superAdmin.email, UserRole.ADMIN);
    
    if (existingAdmin) {
      // Delete existing admin
      await userService.delete(existingAdmin.id);
      console.log('\n🗑️  Deleted existing admin user');
    }

    // Hash the password
    const hashedPassword = await passwordService.hashPassword(superAdmin.password);

    // Create super admin
    const createdAdmin = await userService.create({
      ...superAdmin,
      password: hashedPassword,
    });

    console.log('\n✅ Super admin created successfully:');
    console.log('📧 Email:', createdAdmin.email);
    console.log('📱 Phone:', createdAdmin.phoneNumber);
    console.log('👤 Name:', createdAdmin.fullName);
    console.log('🔑 Role: Admin');
    console.log('\n🔐 Login credentials:');
    console.log('Email:', superAdmin.email);
    console.log('Password:', superAdmin.password);
    console.log('\n⚠️  Please change the password after first login!\n');

  } catch (error) {
    console.error('\n❌ Error creating super admin:', error.message);
  } finally {
    await app.close();
  }
}

bootstrap(); 