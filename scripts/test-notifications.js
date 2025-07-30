#!/usr/bin/env node

/**
 * Notification System Test Script
 * 
 * This script helps test the notification system with various scenarios.
 * Run with: node scripts/test-notifications.js
 */

const axios = require('axios');

// Configuration
const BASE_URL = 'http://localhost:3000';
const JWT_TOKEN = process.env.JWT_TOKEN || 'your_jwt_token_here';
const FCM_TOKEN = process.env.FCM_TOKEN || 'your_fcm_token_here';

// Test scenarios
const testScenarios = {
  // Test FCM token update
  updateFcmToken: async () => {
    console.log('\n🔧 Testing FCM Token Update...');
    try {
      const response = await axios.post(`${BASE_URL}/notifications/fcm-token`, {
        fcmToken: FCM_TOKEN
      }, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ FCM token updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to update FCM token:', error.response?.data || error.message);
      return false;
    }
  },

  // Test push notification
  testPushNotification: async () => {
    console.log('\n📱 Testing Push Notification...');
    try {
      const response = await axios.post(`${BASE_URL}/notifications/test/push`, {
        title: 'Test Push Notification',
        message: 'This is a test push notification from the script',
        fcmToken: FCM_TOKEN
      }, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Push notification test successful:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Failed to send push notification:', error.response?.data || error.message);
      return false;
    }
  },

  // Test in-app notification
  testInAppNotification: async () => {
    console.log('\n📝 Testing In-App Notification...');
    try {
      const response = await axios.post(`${BASE_URL}/notifications/test/in-app`, {
        title: 'Test In-App Notification',
        message: 'This is a test in-app notification from the script',
        type: 'SYSTEM_ANNOUNCEMENT'
      }, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ In-app notification created:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Failed to create in-app notification:', error.response?.data || error.message);
      return false;
    }
  },

  // Test system announcement
  testSystemAnnouncement: async () => {
    console.log('\n📢 Testing System Announcement...');
    try {
      const response = await axios.post(`${BASE_URL}/notifications/test/system-announcement`, {
        title: 'System Maintenance Notice',
        message: 'The system will be down for maintenance from 2-4 AM tomorrow',
        targetRoles: ['CUSTOMER', 'DRIVER']
      }, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ System announcement sent:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Failed to send system announcement:', error.response?.data || error.message);
      return false;
    }
  },

  // Test new order notification
  testNewOrderNotification: async () => {
    console.log('\n📦 Testing New Order Notification...');
    try {
      const response = await axios.post(`${BASE_URL}/notifications/test/new-order`, {
        orderId: 'order-test-123',
        pickupAddress: '123 Test Street, Test City',
        amount: 29.99
      }, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ New order notification sent:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Failed to send new order notification:', error.response?.data || error.message);
      return false;
    }
  },

  // Get user notifications
  getUserNotifications: async () => {
    console.log('\n📋 Getting User Notifications...');
    try {
      const response = await axios.get(`${BASE_URL}/notifications?page=1&limit=5`, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`
        }
      });
      console.log('✅ User notifications retrieved:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Failed to get user notifications:', error.response?.data || error.message);
      return false;
    }
  },

  // Get unread count
  getUnreadCount: async () => {
    console.log('\n🔢 Getting Unread Count...');
    try {
      const response = await axios.get(`${BASE_URL}/notifications/unread-count`, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`
        }
      });
      console.log('✅ Unread count:', response.data);
      return true;
    } catch (error) {
      console.error('❌ Failed to get unread count:', error.response?.data || error.message);
      return false;
    }
  },

  // Update notification preferences
  updatePreferences: async () => {
    console.log('\n⚙️ Testing Notification Preferences Update...');
    try {
      const response = await axios.post(`${BASE_URL}/notifications/preferences`, {
        pushNotificationsEnabled: true,
        emailNotificationsEnabled: false,
        smsNotificationsEnabled: true
      }, {
        headers: {
          'Authorization': `Bearer ${JWT_TOKEN}`,
          'Content-Type': 'application/json'
        }
      });
      console.log('✅ Notification preferences updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to update preferences:', error.response?.data || error.message);
      return false;
    }
  }
};

// Main test runner
async function runTests() {
  console.log('🚀 Starting Notification System Tests...');
  console.log(`📍 Base URL: ${BASE_URL}`);
  console.log(`🔑 JWT Token: ${JWT_TOKEN ? 'Set' : 'Not set'}`);
  console.log(`📱 FCM Token: ${FCM_TOKEN ? 'Set' : 'Not set'}`);

  const results = {};
  let passed = 0;
  let total = 0;

  for (const [testName, testFunction] of Object.entries(testScenarios)) {
    total++;
    try {
      const result = await testFunction();
      results[testName] = result;
      if (result) passed++;
    } catch (error) {
      console.error(`❌ Test ${testName} failed with error:`, error.message);
      results[testName] = false;
    }
  }

  // Summary
  console.log('\n📊 Test Results Summary:');
  console.log('='.repeat(50));
  
  for (const [testName, result] of Object.entries(results)) {
    const status = result ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} ${testName}`);
  }
  
  console.log('='.repeat(50));
  console.log(`🎯 Overall: ${passed}/${total} tests passed`);
  
  if (passed === total) {
    console.log('🎉 All tests passed! Notification system is working correctly.');
  } else {
    console.log('⚠️ Some tests failed. Check the logs above for details.');
  }
}

// Handle command line arguments
const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
Notification System Test Script

Usage: node scripts/test-notifications.js [options]

Options:
  --help, -h     Show this help message
  --single       Run a single test (specify test name)
  
Environment Variables:
  JWT_TOKEN      Your JWT authentication token
  FCM_TOKEN      Your Firebase FCM token for testing
  
Examples:
  node scripts/test-notifications.js
  JWT_TOKEN=your_token FCM_TOKEN=your_fcm_token node scripts/test-notifications.js
  `);
  process.exit(0);
}

// Run specific test if requested
if (args.includes('--single')) {
  const testName = args[args.indexOf('--single') + 1];
  if (testScenarios[testName]) {
    console.log(`🧪 Running single test: ${testName}`);
    testScenarios[testName]().then(result => {
      console.log(`\n${result ? '✅ Test passed' : '❌ Test failed'}`);
      process.exit(result ? 0 : 1);
    });
  } else {
    console.error(`❌ Test '${testName}' not found. Available tests:`, Object.keys(testScenarios));
    process.exit(1);
  }
} else {
  // Run all tests
  runTests().catch(error => {
    console.error('💥 Test runner failed:', error);
    process.exit(1);
  });
} 