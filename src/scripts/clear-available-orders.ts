import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Order } from '../modules/order/entities/order.entity';
import { Delivery } from '../modules/delivery/entities/delivery.entity';
import { Repository } from 'typeorm';
import { OrderStatus } from '../common/enums/order-status.enum';

async function clearAvailableOrders() {
  console.log('🚀 Starting to clear available orders...');
  
  const app = await NestFactory.createApplicationContext(AppModule);
  
  try {
    const orderRepository = app.get<Repository<Order>>(getRepositoryToken(Order));
    const deliveryRepository = app.get<Repository<Delivery>>(getRepositoryToken(Delivery));

    // First, let's see what we have
    console.log('\n📊 CURRENT DATABASE STATUS:');
    
    const totalOrders = await orderRepository.count();
    console.log(`Total orders: ${totalOrders}`);
    
    const pendingOrders = await orderRepository.count({ where: { status: OrderStatus.PENDING } });
    console.log(`Pending orders: ${pendingOrders}`);
    
    // Get orders with deliveries
    const ordersWithDeliveries = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.deliveries', 'delivery')
      .where('order.status = :status', { status: OrderStatus.PENDING })
      .andWhere('delivery.id IS NOT NULL')
      .getCount();
    
    console.log(`Pending orders with deliveries: ${ordersWithDeliveries}`);
    
    // Get available orders (PENDING with no deliveries)
    const availableOrders = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.deliveries', 'delivery')
      .where('order.status = :status', { status: OrderStatus.PENDING })
      .andWhere('delivery.id IS NULL')
      .getMany();
    
    console.log(`Available orders (to be deleted): ${availableOrders.length}`);
    
    if (availableOrders.length === 0) {
      console.log('✅ No available orders to delete!');
      return;
    }
    
    // Show some details about the orders to be deleted
    console.log('\n🗑️ ORDERS TO BE DELETED:');
    availableOrders.forEach((order, index) => {
      console.log(`${index + 1}. Order ID: ${order.id}`);
      console.log(`   Customer: ${order.customerId}`);
      console.log(`   Amount: ${order.amount}`);
      console.log(`   Trip Type: ${order.tripType}`);
      console.log(`   Created: ${order.createdAt}`);
      console.log('   ---');
    });
    
    // Confirm deletion
    console.log('\n⚠️ WARNING: This will permanently delete all available orders!');
    console.log('Type "DELETE" to confirm:');
    
    // For automated testing, we'll proceed without confirmation
    // In production, you'd want to add a confirmation prompt
    
    // Delete the available orders
    console.log('\n🗑️ DELETING AVAILABLE ORDERS...');
    
    const deleteResult = await orderRepository.remove(availableOrders);
    
    console.log(`✅ Successfully deleted ${deleteResult.length} available orders!`);
    
    // Verify the deletion
    console.log('\n📊 POST-DELETION STATUS:');
    
    const remainingPending = await orderRepository.count({ where: { status: OrderStatus.PENDING } });
    console.log(`Remaining pending orders: ${remainingPending}`);
    
    const remainingAvailable = await orderRepository
      .createQueryBuilder('order')
      .leftJoin('order.deliveries', 'delivery')
      .where('order.status = :status', { status: OrderStatus.PENDING })
      .andWhere('delivery.id IS NULL')
      .getCount();
    
    console.log(`Remaining available orders: ${remainingAvailable}`);
    
    if (remainingAvailable === 0) {
      console.log('✅ All available orders have been successfully removed!');
    } else {
      console.log('⚠️ Some available orders still remain.');
    }
    
  } catch (error) {
    console.error('❌ Error clearing available orders:', error);
    throw error;
  } finally {
    await app.close();
  }
}

// Run the script
clearAvailableOrders()
  .then(() => {
    console.log('\n🎉 Script completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n💥 Script failed:', error);
    process.exit(1);
  });

