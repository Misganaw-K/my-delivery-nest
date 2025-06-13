import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SettingService } from './setting.service';
import { SettingController } from './setting.controller';
import { DeliverySetting } from './entities/delivery-setting.entity';

@Module({
  imports: [TypeOrmModule.forFeature([DeliverySetting])],
  providers: [SettingService],
  controllers: [SettingController],
  exports: [SettingService],
})
export class SettingModule {} 