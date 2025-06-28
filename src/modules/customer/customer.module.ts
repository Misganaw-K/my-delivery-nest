import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MulterModule } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Customer } from './entities/customer.entity';
import { CustomerService } from './customer.service';
import { CustomerController } from './customer.controller';
import { AuthModule } from '../auth/auth.module';
import { SharedModule } from '../shared/shared.module';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { SavedAddress } from './entities/saved-address.entity';
import { OrderModule } from '../order/order.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Customer, SavedAddress]),
    MulterModule.register({
      storage: diskStorage({
        destination: './uploads/profiles',
        filename: (req, file, cb) => {
          const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
          cb(null, `${uniqueSuffix}${extname(file.originalname)}`);
        },
      }),
    }),
    SharedModule,
    forwardRef(() => AuthModule),
    forwardRef(() => OrderModule),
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