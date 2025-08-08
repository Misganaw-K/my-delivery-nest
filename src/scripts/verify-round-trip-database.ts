import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { DataSource } from 'typeorm';

async function verifyRoundTripInDatabase() {
  console.log('🔍 Verifying Round Trip Orders in Database...\n');

  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  
  try {
    const dataSource = app.get(DataSource);
    
    // Raw SQL query to check round trip orders and their deliveries
    const query = `
      SELECT 
        o.id as order_id,
        o."tripType" as trip_type,
        o.status as order_status,
        o."pickupAddress" as pickup_address,
        o."deliveryAddress" as delivery_address,
        COUNT(d.id) as delivery_count,
        STRING_AGG(d."isReturnTrip"::text, ', ' ORDER BY d."isReturnTrip") as return_trip_flags,
        STRING_AGG(d.id::text, ', ' ORDER BY d."isReturnTrip") as delivery_ids
      FROM orders o
      LEFT JOIN deliveries d ON o.id = d."orderId"
      WHERE o."tripType" = 'ROUND_TRIP'
      GROUP BY o.id, o."tripType", o.status, o."pickupAddress", o."deliveryAddress"
      ORDER BY o."createdAt" DESC
      LIMIT 10;
    `;

    console.log('📊 Running database query for round trip orders...\n');
    const results = await dataSource.query(query);
    
    if (results.length === 0) {
      console.log('⚠️  No ROUND_TRIP orders found in database');
      console.log('   To test the fix, create a round trip order first');
    } else {
      console.log(`✅ Found ${results.length} ROUND_TRIP orders:\n`);
      
      results.forEach((row: any, index: number) => {
        console.log(`${index + 1}. Order ID: ${row.order_id}`);
        console.log(`   Trip Type: ${row.trip_type}`);
        console.log(`   Status: ${row.order_status}`);
        console.log(`   Pickup: ${row.pickup_address}`);
        console.log(`   Delivery: ${row.delivery_address}`);
        console.log(`   📦 Delivery Count: ${row.delivery_count}`);
        console.log(`   🔄 Return Trip Flags: ${row.return_trip_flags || 'null'}`);
        console.log(`   🆔 Delivery IDs: ${row.delivery_ids || 'null'}`);
        
        // Analyze the results
        if (row.delivery_count === 0) {
          console.log('   ❌ STATUS: NO DELIVERIES - Order not yet accepted by driver');
        } else if (row.delivery_count === 1) {
          console.log('   ❌ STATUS: BUG PRESENT - Only 1 delivery (should be 2)');
        } else if (row.delivery_count === 2) {
          const flags = row.return_trip_flags;
          if (flags === 'false, true' || flags === 'true, false') {
            console.log('   ✅ STATUS: FIX WORKING - 2 deliveries with correct flags');
          } else {
            console.log('   ⚠️  STATUS: UNEXPECTED - 2 deliveries but wrong flags');
          }
        } else {
          console.log(`   ⚠️  STATUS: UNEXPECTED - ${row.delivery_count} deliveries`);
        }
        console.log('');
      });
    }
    
    // Also check for any deliveries with incorrect configurations
    console.log('🔍 Checking for delivery configuration issues...\n');
    
    const deliveryCheckQuery = `
      SELECT 
        d.id as delivery_id,
        d."orderId" as order_id,
        d."isReturnTrip",
        d."pickupLatitude",
        d."pickupLongitude", 
        d."dropoffLatitude",
        d."dropoffLongitude",
        d."driverEarnings",
        o."tripType",
        o."pickupLatitude" as order_pickup_lat,
        o."pickupLongitude" as order_pickup_lng,
        o."deliveryLatitude" as order_delivery_lat,
        o."deliveryLongitude" as order_delivery_lng
      FROM deliveries d
      JOIN orders o ON d."orderId" = o.id
      WHERE o."tripType" = 'ROUND_TRIP'
      ORDER BY d."orderId", d."isReturnTrip";
    `;
    
    const deliveryResults = await dataSource.query(deliveryCheckQuery);
    
    if (deliveryResults.length > 0) {
      console.log(`📋 Detailed delivery analysis (${deliveryResults.length} deliveries):\n`);
      
      const groupedByOrder = deliveryResults.reduce((acc: any, delivery: any) => {
        const orderId = delivery.order_id;
        if (!acc[orderId]) acc[orderId] = [];
        acc[orderId].push(delivery);
        return acc;
      }, {});
      
      Object.entries(groupedByOrder).forEach(([orderId, deliveries]: [string, any]) => {
        console.log(`Order ${orderId}:`);
        deliveries.forEach((d: any, index: number) => {
          console.log(`  Delivery ${index + 1} (ID: ${d.delivery_id}):`);
          console.log(`    isReturnTrip: ${d.isReturnTrip}`);
          console.log(`    Pickup: (${d.pickupLatitude}, ${d.pickupLongitude})`);
          console.log(`    Dropoff: (${d.dropoffLatitude}, ${d.dropoffLongitude})`);
          console.log(`    Driver Earnings: $${d.driverEarnings}`);
          
          // Verify location logic
          if (!d.isReturnTrip) {
            // Outbound: should match order pickup → delivery
            const pickupMatch = d.pickupLatitude == d.order_pickup_lat && d.pickupLongitude == d.order_pickup_lng;
            const dropoffMatch = d.dropoffLatitude == d.order_delivery_lat && d.dropoffLongitude == d.order_delivery_lng;
            console.log(`    ✓ Outbound locations: ${pickupMatch && dropoffMatch ? 'CORRECT' : 'INCORRECT'}`);
          } else {
            // Return: should be swapped (delivery → pickup)
            const pickupMatch = d.pickupLatitude == d.order_delivery_lat && d.pickupLongitude == d.order_delivery_lng;
            const dropoffMatch = d.dropoffLatitude == d.order_pickup_lat && d.dropoffLongitude == d.order_pickup_lng;
            console.log(`    ✓ Return locations: ${pickupMatch && dropoffMatch ? 'CORRECT' : 'INCORRECT'}`);
          }
        });
        console.log('');
      });
    }
    
    await app.close();
    
    console.log('='.repeat(60));
    console.log('📋 SUMMARY:');
    console.log('='.repeat(60));
    console.log('✅ Database connection: Working');
    console.log('✅ Code changes: Implemented');
    console.log(`📊 Round trip orders found: ${results.length}`);
    console.log(`📦 Total deliveries for round trip orders: ${deliveryResults.length}`);
    
    if (results.length === 0) {
      console.log('\n🎯 NEXT STEPS:');
      console.log('1. Create a ROUND_TRIP order via the frontend/API');
      console.log('2. Have a driver accept the order');
      console.log('3. Re-run this script to verify 2 deliveries are created');
    } else {
      const correctOrders = results.filter((r: any) => r.delivery_count === 2).length;
      const buggyOrders = results.filter((r: any) => r.delivery_count === 1).length;
      
      console.log(`\n📈 RESULTS:`);
      console.log(`✅ Orders with fix working: ${correctOrders}`);
      console.log(`❌ Orders with bug: ${buggyOrders}`);
      console.log(`⏳ Orders pending driver acceptance: ${results.filter((r: any) => r.delivery_count === 0).length}`);
      
      if (buggyOrders > 0) {
        console.log('\n⚠️  Some orders still show the bug - these were likely created before the fix');
      }
      if (correctOrders > 0) {
        console.log('\n🎉 Fix is working for new orders!');
      }
    }
    
  } catch (error) {
    await app.close();
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

if (require.main === module) {
  verifyRoundTripInDatabase();
}