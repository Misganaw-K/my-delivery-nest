import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Customer } from './entities/customer.entity';
import { Order } from '../order/entities/order.entity';
import { CustomerService } from './customer.service';
import { CustomerController } from './customer.controller';
import { AuthModule } from '../auth/auth.module';
import { SharedModule } from '../shared/shared.module';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Customer, Order]),
    SharedModule,
    forwardRef(() => AuthModule),
  ],
  controllers: [CustomerController],
  providers: [
    CustomerService,
    {
      provide: JwtAuthGuard,
      useClass: JwtAuthGuard
    },
    {
      provide: RolesGuard,
      useClass: RolesGuard
    }
  ],
  exports: [CustomerService],
})
export class CustomerModule {} 