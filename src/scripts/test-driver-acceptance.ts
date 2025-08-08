import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DataSource } from 'typeorm';
import { Order } from '../modules/order/entities/order.entity';
import { Delivery } from '../modules/delivery/entities/delivery.entity';
import { DeliveryService } from '../modules/delivery/delivery.service';
import { Driver } from '../modules/driver/entities/driver.entity';
import { TripType } from '../common/enums/trip-type.enum';
import { DriverStatus } from '../common/enums/driver-status.enum';

async function testDriverAcceptance() {
  console.log('🧪 Testing Driver Acceptance of Round Trip Order...\n');

  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  
  try {
    const dataSource = app.get(DataSource);
    const deliveryService = app.get(DeliveryService);
    
    // Find the existing round trip order
    const orderRepository = dataSource.getRepository(Order);
    const deliveryRepository = dataSource.getRepository(Delivery);
    const driverRepository = dataSource.getRepository(Driver);
    
    console.log('🔍 Step 1: Finding round trip order...');
    const roundTripOrder = await orderRepository.findOne({
      where: { tripType: TripType.ROUND_TRIP },
      order: { createdAt: 'DESC' }
    });
    
    if (!roundTripOrder) {
      console.log('❌ No round trip order found in database');
      return;
    }
    
    console.log(`✅ Found round trip order: ${roundTripOrder.id}`);
    console.log(`   Status: ${roundTripOrder.status}`);
    console.log(`   Trip Type: ${roundTripOrder.tripType}`);
    console.log(`   Pickup: ${roundTripOrder.pickupAddress}`);
    console.log(`   Delivery: ${roundTripOrder.deliveryAddress}`);
    
    // Check if there are already deliveries
    const existingDeliveries = await deliveryRepository.find({
      where: { orderId: roundTripOrder.id }
    });
    
    console.log(`   Existing deliveries: ${existingDeliveries.length}`);
    
    // Find an active driver or use a mock driver ID
    console.log('\n🔍 Step 2: Finding active driver...');
    let testDriver = await driverRepository.findOne({
      where: { isActive: true, approvalStatus: DriverStatus.APPROVED },
      relations: ['vehicles']
    });
    
    let testDriverId: string;
    if (!testDriver) {
      console.log('⚠️  No active approved driver found, using mock driver ID...');
      testDriverId = 'mock-driver-id-for-testing';
      console.log(`✅ Using mock driver ID: ${testDriverId}`);
    } else {
      testDriverId = testDriver.id;
      console.log(`✅ Found active driver: ${testDriverId}`);
    }
    
    // Test our round trip logic by calling the methods directly
    console.log('\n🧪 Step 3: Testing createDeliveryForDriverInitiatedOrder...');
    
    try {
      // Clean up any existing deliveries first
      if (existingDeliveries.length > 0) {
        console.log('🧹 Cleaning up existing deliveries...');
        await deliveryRepository.delete({ orderId: roundTripOrder.id });
      }
      
      const result = await deliveryService.createDeliveryForDriverInitiatedOrder(
        roundTripOrder, 
        testDriverId
      );
      
      console.log('✅ createDeliveryForDriverInitiatedOrder completed!');
      console.log('📋 Result structure:', Object.keys(result));
      
      if (result.deliveries) {
        console.log(`🎉 SUCCESS: Created ${result.deliveries.length} deliveries`);
        result.deliveries.forEach((delivery: any, index: number) => {
          console.log(`   Delivery ${index + 1}:`);
          console.log(`     ID: ${delivery.id}`);
          console.log(`     isReturnTrip: ${delivery.isReturnTrip}`);
          console.log(`     Pickup: (${delivery.pickupLatitude}, ${delivery.pickupLongitude})`);
          console.log(`     Dropoff: (${delivery.dropoffLatitude}, ${delivery.dropoffLongitude})`);
          console.log(`     Earnings: $${delivery.driverEarnings}`);
        });
      } else if (result.delivery) {
        console.log('❌ ISSUE: Only one delivery created instead of two');
        console.log(`   Delivery ID: ${result.delivery.id}`);
        console.log(`   isReturnTrip: ${result.delivery.isReturnTrip}`);
      }
      
    } catch (error) {
      console.log('❌ Error in createDeliveryForDriverInitiatedOrder:', error.message);
      console.log('Stack trace:', error.stack);
    }
    
    // Verify database state
    console.log('\n🔍 Step 4: Verifying database state...');
    const finalDeliveries = await deliveryRepository.find({
      where: { orderId: roundTripOrder.id },
      order: { isReturnTrip: 'ASC' }
    });
    
    console.log(`📊 Final delivery count: ${finalDeliveries.length}`);
    
    if (finalDeliveries.length === 2) {
      console.log('✅ SUCCESS: 2 deliveries created as expected!');
      const outbound = finalDeliveries.find(d => !d.isReturnTrip);
      const returnTrip = finalDeliveries.find(d => d.isReturnTrip);
      
      console.log('📋 Outbound Delivery:');
      console.log(`   ID: ${outbound?.id}`);
      console.log(`   isReturnTrip: ${outbound?.isReturnTrip}`);
      console.log(`   Pickup: (${outbound?.pickupLatitude}, ${outbound?.pickupLongitude})`);
      console.log(`   Dropoff: (${outbound?.dropoffLatitude}, ${outbound?.dropoffLongitude})`);
      
      console.log('📋 Return Delivery:');
      console.log(`   ID: ${returnTrip?.id}`);
      console.log(`   isReturnTrip: ${returnTrip?.isReturnTrip}`);
      console.log(`   Pickup: (${returnTrip?.pickupLatitude}, ${returnTrip?.pickupLongitude})`);
      console.log(`   Dropoff: (${returnTrip?.dropoffLatitude}, ${returnTrip?.dropoffLongitude})`);
      
      // Verify coordinates are swapped
      const coordinatesSwapped = 
        outbound?.pickupLatitude === returnTrip?.dropoffLatitude &&
        outbound?.pickupLongitude === returnTrip?.dropoffLongitude &&
        outbound?.dropoffLatitude === returnTrip?.pickupLatitude &&
        outbound?.dropoffLongitude === returnTrip?.pickupLongitude;
        
      console.log(`🔄 Coordinates swapped correctly: ${coordinatesSwapped ? '✅' : '❌'}`);
      
    } else if (finalDeliveries.length === 1) {
      console.log('❌ BUG STILL EXISTS: Only 1 delivery created');
      const delivery = finalDeliveries[0];
      console.log(`   ID: ${delivery.id}`);
      console.log(`   isReturnTrip: ${delivery.isReturnTrip}`);
      console.log(`   This suggests our fix is not working properly`);
    } else {
      console.log(`⚠️  Unexpected delivery count: ${finalDeliveries.length}`);
    }
    
    await app.close();
    
  } catch (error) {
    await app.close();
    console.error('💥 Test failed:', error.message);
    console.error('Stack trace:', error.stack);
    process.exit(1);
  }
}

if (require.main === module) {
  testDriverAcceptance();
}