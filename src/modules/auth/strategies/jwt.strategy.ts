import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Driver } from '../../driver/entities/driver.entity';
import { Customer } from '../../customer/entities/customer.entity';
import { User } from '../../user/entities/user.entity';
import { UserRole } from '../../../common/enums/user-role.enum';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET'),
    });
  }

  async validate(payload: any) {
    console.log('🔍 JWT Strategy validating payload:', {
      sub: payload.sub,
      role: payload.role,
      phone: payload.phone,
      email: payload.email
    });

    // Validate user exists and is active based on role
    let user;
    
    if (payload.role === 'driver') {
      user = await this.driverRepository.findOne({
        where: { id: payload.sub, isActive: true }
      });
      
      if (!user) {
        console.error('❌ JWT Strategy: Driver not found or inactive:', payload.sub);
        throw new UnauthorizedException('Driver not found or inactive');
      }
      
      console.log('✅ JWT Strategy: Driver validated:', {
        id: user.id,
        phone: user.phoneNumber,
        isActive: user.isActive,
        isOnline: user.isOnline,
        approvalStatus: user.approvalStatus
      });
      
    } else if (payload.role === 'customer') {
      user = await this.customerRepository.findOne({
        where: { id: payload.sub, isActive: true }
      });
      
      if (!user) {
        console.error('❌ JWT Strategy: Customer not found or inactive:', payload.sub);
        throw new UnauthorizedException('Customer not found or inactive');
      }
      
    } else if (payload.role === 'admin') {
      user = await this.userRepository.findOne({
        where: { id: payload.sub, isActive: true, role: UserRole.ADMIN }
      });
      
      if (!user) {
        console.error('❌ JWT Strategy: Admin not found or inactive:', payload.sub);
        throw new UnauthorizedException('Admin not found or inactive');
      }
    } else {
      console.error('❌ JWT Strategy: Invalid role:', payload.role);
      throw new UnauthorizedException('Invalid user role');
    }

    return {
      id: payload.sub,
      email: payload.email,
      phone: payload.phone,
      role: payload.role,
    };
  }
}
