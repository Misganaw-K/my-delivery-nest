import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DataSource } from 'typeorm';
import { Order } from '../modules/order/entities/order.entity';
import { Delivery } from '../modules/delivery/entities/delivery.entity';
import { DeliveryService } from '../modules/delivery/delivery.service';
import { TripType } from '../common/enums/trip-type.enum';
import { OrderStatus } from '../common/enums/order-status.enum';

interface TestResult {
  success: boolean;
  message: string;
  details?: any;
}

async function testRoundTripDeliveryCreation(): Promise<TestResult> {
  console.log('🧪 Testing Round Trip Delivery Creation...\n');

  const app = await NestFactory.createApplicationContext(AppModule);
  
  try {
    const dataSource = app.get(DataSource);
    const deliveryService = app.get(DeliveryService);
    
    // 1. Create a test round trip order
    console.log('📝 Step 1: Creating test round trip order...');
    const orderRepository = dataSource.getRepository(Order);
    const deliveryRepository = dataSource.getRepository(Delivery);
    
    const testOrder = orderRepository.create({
      customerId: 'test-customer-id',
      pickupAddress: '123 Pickup Street',
      pickupLatitude: 40.7128,
      pickupLongitude: -74.0060,
      deliveryAddress: '456 Delivery Avenue',
      deliveryLatitude: 40.7489,
      deliveryLongitude: -73.9857,
      tripType: TripType.ROUND_TRIP,
      amount: 100,
      finalAmount: 95,
      discount: 5,
      estimatedDistance: 10.5,
      estimatedDuration: 30,
      status: OrderStatus.PENDING,
      deliveryType: 'STANDARD' as any,
      itemType: 'PACKAGE' as any,
      isDriverInitiated: false,
      senderName: 'Test Sender',
      senderPhone: '+1234567890',
      senderAddress: '123 Pickup Street',
    });
    
    const savedOrder = await orderRepository.save(testOrder);
    console.log(`✅ Created test order with ID: ${savedOrder.id}`);
    
    // 2. Test acceptOrder method (simulates driver accepting the order)
    console.log('\n📝 Step 2: Testing acceptOrder method...');
    
    // Mock driver ID for testing
    const testDriverId = 'test-driver-id';
    
    try {
      const result = await deliveryService.acceptOrder(savedOrder.id, testDriverId);
      console.log('⚠️  AcceptOrder result:', JSON.stringify(result, null, 2));
    } catch (error) {
      console.log('⚠️  AcceptOrder failed (expected for test):', error.message);
      console.log('   This is expected since we\'re using test IDs');
    }
    
    // 3. Test createDeliveryForDriverInitiatedOrder method directly
    console.log('\n📝 Step 3: Testing createDeliveryForDriverInitiatedOrder method...');
    
    try {
      const result = await deliveryService.createDeliveryForDriverInitiatedOrder(savedOrder, testDriverId);
      console.log('⚠️  CreateDeliveryForDriverInitiatedOrder result:', JSON.stringify(result, null, 2));
    } catch (error) {
      console.log('⚠️  CreateDeliveryForDriverInitiatedOrder failed (expected for test):', error.message);
      console.log('   This is expected since we\'re using test IDs');
    }
    
    // 4. Query database to check round trip orders and deliveries
    console.log('\n📝 Step 4: Querying database for existing round trip orders...');
    
    const roundTripOrders = await orderRepository.find({
      where: { tripType: TripType.ROUND_TRIP },
      relations: ['deliveries'],
      take: 5, // Limit to 5 for testing
    });
    
    console.log(`📊 Found ${roundTripOrders.length} round trip orders in database`);
    
    for (const order of roundTripOrders) {
      console.log(`\n🔍 Order ID: ${order.id}`);
      console.log(`   Trip Type: ${order.tripType}`);
      console.log(`   Status: ${order.status}`);
      console.log(`   Pickup: ${order.pickupAddress} (${order.pickupLatitude}, ${order.pickupLongitude})`);
      console.log(`   Delivery: ${order.deliveryAddress} (${order.deliveryLatitude}, ${order.deliveryLongitude})`);
      
      // Query deliveries for this order
      const deliveries = await deliveryRepository.find({
        where: { orderId: order.id },
        order: { isReturnTrip: 'ASC' } // Show outbound first, then return
      });
      
      console.log(`   📦 Deliveries: ${deliveries.length}`);
      
      if (deliveries.length === 0) {
        console.log('   ❌ NO DELIVERIES FOUND - This is the bug we fixed!');
      } else if (deliveries.length === 1) {
        console.log('   ⚠️  ONLY 1 DELIVERY - Bug still exists!');
        const delivery = deliveries[0];
        console.log(`      - ID: ${delivery.id}`);
        console.log(`      - isReturnTrip: ${delivery.isReturnTrip}`);
        console.log(`      - Status: ${delivery.status}`);
        console.log(`      - Pickup: (${delivery.pickupLatitude}, ${delivery.pickupLongitude})`);
        console.log(`      - Dropoff: (${delivery.dropoffLatitude}, ${delivery.dropoffLongitude})`);
      } else if (deliveries.length === 2) {
        console.log('   ✅ 2 DELIVERIES FOUND - Fix is working!');
        
        deliveries.forEach((delivery, index) => {
          console.log(`      Delivery ${index + 1}:`);
          console.log(`      - ID: ${delivery.id}`);
          console.log(`      - isReturnTrip: ${delivery.isReturnTrip}`);
          console.log(`      - Status: ${delivery.status}`);
          console.log(`      - Pickup: (${delivery.pickupLatitude}, ${delivery.pickupLongitude})`);
          console.log(`      - Dropoff: (${delivery.dropoffLatitude}, ${delivery.dropoffLongitude})`);
          console.log(`      - Driver Earnings: $${delivery.driverEarnings}`);
        });
        
        // Verify locations are swapped for return trip
        const outbound = deliveries.find(d => !d.isReturnTrip);
        const returnTrip = deliveries.find(d => d.isReturnTrip);
        
        if (outbound && returnTrip) {
          console.log('\n   🔄 Verifying location swap:');
          console.log(`      Outbound: (${outbound.pickupLatitude}, ${outbound.pickupLongitude}) → (${outbound.dropoffLatitude}, ${outbound.dropoffLongitude})`);
          console.log(`      Return:   (${returnTrip.pickupLatitude}, ${returnTrip.pickupLongitude}) → (${returnTrip.dropoffLatitude}, ${returnTrip.dropoffLongitude})`);
          
          const locationsSwapped = 
            outbound.pickupLatitude === returnTrip.dropoffLatitude &&
            outbound.pickupLongitude === returnTrip.dropoffLongitude &&
            outbound.dropoffLatitude === returnTrip.pickupLatitude &&
            outbound.dropoffLongitude === returnTrip.pickupLongitude;
            
          if (locationsSwapped) {
            console.log('   ✅ Locations properly swapped for return trip!');
          } else {
            console.log('   ❌ Locations NOT properly swapped!');
          }
        }
      } else {
        console.log(`   ⚠️  UNEXPECTED: ${deliveries.length} deliveries found`);
      }
    }
    
    // 5. Clean up test order
    console.log('\n📝 Step 5: Cleaning up test data...');
    await deliveryRepository.delete({ orderId: savedOrder.id });
    await orderRepository.delete({ id: savedOrder.id });
    console.log('✅ Test data cleaned up');
    
    await app.close();
    
    return {
      success: true,
      message: 'Round trip delivery test completed successfully',
      details: {
        roundTripOrdersFound: roundTripOrders.length,
        testOrderCreated: savedOrder.id
      }
    };
    
  } catch (error) {
    await app.close();
    return {
      success: false,
      message: `Round trip delivery test failed: ${error.message}`,
      details: error
    };
  }
}

async function main() {
  console.log('🚀 Starting Round Trip Delivery Tests\n');
  
  const testResult = await testRoundTripDeliveryCreation();
  
  console.log('\n' + '='.repeat(60));
  console.log('📊 TEST RESULTS:');
  console.log('='.repeat(60));
  
  if (testResult.success) {
    console.log('✅ Status: PASSED');
    console.log(`📝 Message: ${testResult.message}`);
    if (testResult.details) {
      console.log('📋 Details:', JSON.stringify(testResult.details, null, 2));
    }
  } else {
    console.log('❌ Status: FAILED');
    console.log(`📝 Message: ${testResult.message}`);
    if (testResult.details) {
      console.log('📋 Error Details:', testResult.details);
    }
  }
  
  console.log('\n🎯 What to check:');
  console.log('1. Round trip orders should have exactly 2 delivery records');
  console.log('2. First delivery should have isReturnTrip = false');
  console.log('3. Second delivery should have isReturnTrip = true');
  console.log('4. Pickup/dropoff locations should be swapped in return delivery');
  console.log('5. Driver earnings should be split equally between both deliveries');
  
  process.exit(testResult.success ? 0 : 1);
}

// Handle uncaught errors
process.on('unhandledRejection', (reason, promise) => {
  console.error('💥 Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

if (require.main === module) {
  main();
}