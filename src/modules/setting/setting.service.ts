import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DeliverySetting } from './entities/delivery-setting.entity';
import { CreateSettingDto } from './dto/create-setting.dto';
import { UpdateSettingDto } from './dto/update-setting.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';

@Injectable()
export class SettingService {
  constructor(
    @InjectRepository(DeliverySetting)
    private readonly deliverySettingRepository: Repository<DeliverySetting>,
  ) {}

  async getOrCreateSettings(): Promise<DeliverySetting> {
    let settings = await this.deliverySettingRepository.findOne({ where: {} });
    if (!settings) {
      settings = this.deliverySettingRepository.create({
        baseFee: 0,
        perKilometerRate: 0,
        extendedDistanceRate: 0,
        serviceFee: 0,
        priorityDeliveryPercentage: 0,
        heavyPackageFee: 0,
      });
      await this.deliverySettingRepository.save(settings);
    }
    return settings;
  }

  async updateSettings(updateSettingDto: UpdateSettingDto): Promise<DeliverySetting> {
    const settings = await this.getOrCreateSettings();
    Object.assign(settings, updateSettingDto);
    return this.deliverySettingRepository.save(settings);
  }

  async findAllPaginated(paginationDto: PaginationDto): Promise<{ data: DeliverySetting[]; total: number }> {
    const { limit, skip } = paginationDto;
    const [data, total] = await this.deliverySettingRepository.findAndCount({
      skip: skip,
      take: limit,
    });
    return { data, total };
  }

  async getSettings(): Promise<DeliverySetting> {
    return this.getOrCreateSettings();
  }
} 