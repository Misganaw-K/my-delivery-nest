import { Module, forwardRef } from "@nestjs/common"
import { TypeOrmModule } from "@nestjs/typeorm"
import { ConfigModule } from "@nestjs/config"

import { UserController } from "./user.controller"
import { UserService } from "./user.service"
import { User } from "./entities/user.entity"
import { CustomerModule } from "../customer/customer.module"
import { DriverModule } from "../driver/driver.module"

@Module({
  imports: [
    TypeOrmModule.forFeature([User]),
    ConfigModule,
    forwardRef(() => CustomerModule),
    forwardRef(() => DriverModule),
  ],
  controllers: [UserController],
  providers: [UserService],
  exports: [UserService],
})
export class UserModule {}
