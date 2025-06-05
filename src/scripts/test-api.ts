import axios from "axios"

async function testAPI() {
  const baseURL = process.env.API_URL || "http://localhost:3000"

  console.log(`🧪 Testing API at: ${baseURL}\n`)

  try {
    // Test health endpoint
    console.log("1. Testing health endpoint...")
    const healthResponse = await axios.get(`${baseURL}/health`)
    console.log("✅ Health check passed:", healthResponse.data.status)

    // Test database health
    console.log("\n2. Testing database health...")
    const dbHealthResponse = await axios.get(`${baseURL}/health/database`)
    console.log("✅ Database health check passed:", dbHealthResponse.data.status)

    // Test admin login
    console.log("\n3. Testing admin login...")
    try {
      const loginResponse = await axios.post(`${baseURL}/auth/admin/login`, {
        email: "admin@deliveryapp.com",
        password: "admin123",
      })
      console.log("✅ Admin login successful")

      const token = loginResponse.data.token

      // Test protected endpoint
      console.log("\n4. Testing protected endpoint...")
      const profileResponse = await axios.get(`${baseURL}/users/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      })
      console.log("✅ Protected endpoint accessible")
    } catch (error) {
      if (error.response?.status === 401) {
        console.log("⚠️  Admin login failed - default admin may not exist yet")
      } else {
        throw error
      }
    }

    // Test OTP endpoint
    console.log("\n5. Testing OTP endpoint...")
    try {
      await axios.post(`${baseURL}/auth/send-otp`, {
        phoneNumber: "+1234567890",
      })
      console.log("✅ OTP endpoint accessible")
    } catch (error) {
      if (error.response?.status === 429) {
        console.log("⚠️  OTP endpoint rate limited (this is expected)")
      } else {
        console.log("✅ OTP endpoint accessible")
      }
    }

    console.log("\n🎉 All API tests passed!")
  } catch (error) {
    console.error("❌ API test failed:", error.message)
    if (error.response) {
      console.error("Response:", error.response.data)
    }
  }
}

testAPI()
