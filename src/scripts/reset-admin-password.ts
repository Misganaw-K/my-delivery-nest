import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UserService } from '../modules/user/user.service';
import { PasswordService } from '../modules/auth/services/password.service';
import { UserRole } from '../common/enums/user-role.enum';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);

  const userService = app.get(UserService);
  const passwordService = app.get(PasswordService);

  const adminEmail = 'admin@shega.com';
  const newPassword = 'Password123'; // Simpler password for testing

  try {
    // Find admin user
    const admin = await userService.findByEmailAndRole(adminEmail, UserRole.ADMIN);
    
    if (!admin) {
      console.error('\n❌ Admin user not found');
      process.exit(1);
    }

    // Hash the new password
    const hashedPassword = await passwordService.hashPassword(newPassword);

    // Update admin's password
    await userService.update(admin.id, {
      password: hashedPassword
    });

    console.log('\n✅ Admin password reset successfully:');
    console.log('📧 Email:', adminEmail);
    console.log('🔑 New password:', newPassword);
    console.log('\n⚠️  Please change this password after logging in!\n');

  } catch (error) {
    console.error('\n❌ Error resetting admin password:', error.message);
  } finally {
    await app.close();
  }
}

bootstrap(); 