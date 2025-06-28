# Order Management System - CURL Examples

## Customer-Initiated Orders

### 1. ONE_WAY Trip (Customer)
```bash
curl -X POST http://localhost:3000/api/v1/orders/add \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=DOCUMENT" \
  -F "isOrderForOthers=true" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "itemSize=SMALL" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=10" \
  -F "itemLength=15" \
  -F "itemHeight=5" \
  -F "itemWeight=0.5" \
  -F "itemWeightUnit=KG"
```

### 2. ROUND_TRIP (Customer)
```bash
curl -X POST http://localhost:3000/api/v1/orders/add \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=TELEBIRR" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=EXPRESS" \
  -F "tripType=ROUND_TRIP" \
  -F "itemType=PACKAGE" \
  -F "isOrderForOthers=true" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "scheduledDateTime=2024-01-15T10:00:00Z" \
  -F "itemSize=MEDIUM" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=20" \
  -F "itemLength=30" \
  -F "itemHeight=15" \
  -F "itemWeight=2.5" \
  -F "itemWeightUnit=KG"
```

### 3. MULTI_DESTINATION (Customer)
```bash
curl -X POST http://localhost:3000/api/v1/orders/add \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=MULTI_DESTINATION" \
  -F "itemType=PACKAGE" \
  -F "isOrderForOthers=true" \
  -F "destinations=[{\"recipientName\":\"Jane Smith\",\"recipientPhone\":\"+251922345678\",\"address\":\"Adama, Ethiopia\",\"latitude\":8.5375,\"longitude\":39.2703,\"items\":[{\"itemName\":\"Package 1\",\"itemCode\":\"PKG001\",\"itemSize\":\"MEDIUM\",\"itemSizeUnit\":\"CM\",\"itemWidth\":20,\"itemLength\":30,\"itemHeight\":15,\"itemWeight\":2.5,\"itemWeightUnit\":\"KG\"}]},{\"recipientName\":\"Bob Johnson\",\"recipientPhone\":\"+251933456789\",\"address\":\"Hawassa, Ethiopia\",\"latitude\":7.0500,\"longitude\":38.4700,\"items\":[{\"itemName\":\"Package 2\",\"itemCode\":\"PKG002\",\"itemSize\":\"SMALL\",\"itemSizeUnit\":\"CM\",\"itemWidth\":15,\"itemLength\":20,\"itemHeight\":10,\"itemWeight\":1.0,\"itemWeightUnit\":\"KG\"}]}]" \
  -F "itemSize=LARGE" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=30" \
  -F "itemLength=40" \
  -F "itemHeight=25" \
  -F "itemWeight=5.0" \
  -F "itemWeightUnit=KG"
```

### 4. With Item Photos (Customer)
```bash
curl -X POST http://localhost:3000/api/v1/orders/add \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=PACKAGE" \
  -F "isOrderForOthers=true" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "items[0][name]=Package 1" \
  -F "items[0][description]=Fragile electronics" \
  -F "items[0][itemSize]=MEDIUM" \
  -F "items[0][itemSizeUnit]=CM" \
  -F "items[0][itemWidth]=20" \
  -F "items[0][itemLength]=30" \
  -F "items[0][itemHeight]=15" \
  -F "items[0][itemWeight]=2.5" \
  -F "items[0][itemWeightUnit]=KG" \
  -F "itemPhotos[0]=@/path/to/package1.jpg" \
  -F "itemPhotos[0]=@/path/to/package1_side.jpg"
```

---

## Driver-Initiated Orders

### 1. ONE_WAY Trip (Driver)
```bash
curl -X POST http://localhost:3000/api/v1/orders/driver-initiated/add \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=123 Customer Home, City A" \
  -F "pickupLatitude=34.0522" \
  -F "pickupLongitude=-118.2437" \
  -F "deliveryAddress=456 Destination St, City B" \
  -F "deliveryLatitude=34.0000" \
  -F "deliveryLongitude=-118.5000" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=PACKAGE" \
  -F "packageDetails=Small box with books" \
  -F "isOrderForOthers=true" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=123 Customer Home, City A" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=456 Destination St, City B" \
  -F "items[0][name]=Packed Books" \
  -F "items[0][description]=A box of assorted novels" \
  -F "itemPhotos[0]=@/path/to/package.jpg"
```

### 2. ROUND_TRIP (Driver) - Working Example
```bash
curl -X POST http://localhost:3000/api/v1/orders/driver-initiated/add \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "itemType=PACKAGE" \
  -F "tripType=ROUND_TRIP" \
  -F "paymentType=TELEBIRR" \
  -F "isOrderForOthers=true" \
  -F "pickupAddress=123 Customer Home, City A" \
  -F "pickupLatitude=34.0522" \
  -F "pickupLongitude=-118.2437" \
  -F "deliveryAddress=456 Destination St, City B" \
  -F "deliveryLatitude=34.0000" \
  -F "deliveryLongitude=-118.5000" \
  -F "deliveryType=EXPRESS" \
  -F "packageDetails=Electronics package for round trip delivery" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=123 Customer Home, City A" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=456 Destination St, City B" \
  -F "scheduledDateTime=2024-01-15T10:00:00Z" \
  -F "items[0][name]=Electronics Package" \
  -F "items[0][description]=Fragile electronics items for delivery and return" \
  -F "itemPhotos[0]=@/path/to/electronics.jpg"
```

### 3. MULTI_DESTINATION (Driver) - Working Example
```bash
curl -X POST http://localhost:3000/api/v1/orders/driver-initiated/add \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "itemType=PACKAGE" \
  -F "tripType=MULTI_DESTINATION" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "isOrderForOthers=true" \
  -F "pickupAddress=123 Customer Home, City A" \
  -F "pickupLatitude=34.0522" \
  -F "pickupLongitude=-118.2437" \
  -F "deliveryAddress=456 Destination St, City B" \
  -F "deliveryLatitude=34.0000" \
  -F "deliveryLongitude=-118.5000" \
  -F "deliveryType=STANDARD" \
  -F "packageDetails=Multiple packages for different recipients" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=123 Customer Home, City A" \
  -F "destinations=[{\"address\":\"789 First Stop, City C\",\"latitude\":33.9000,\"longitude\":-118.4000,\"recipientFullName\":\"Jane Smith\",\"recipientPhoneNumber\":\"+251922345678\",\"status\":\"PENDING\",\"items\":[{\"name\":\"Package 1\",\"description\":\"First package for Jane\"}]},{\"address\":\"321 Second Stop, City D\",\"latitude\":33.8000,\"longitude\":-118.3000,\"recipientFullName\":\"Bob Johnson\",\"recipientPhoneNumber\":\"+251933456789\",\"status\":\"PENDING\",\"items\":[{\"name\":\"Package 2\",\"description\":\"Second package for Bob\"}]}]" \
  -F "items[0][name]=Package 1" \
  -F "items[0][description]=First package for Jane" \
  -F "items[1][name]=Package 2" \
  -F "items[1][description]=Second package for Bob" \
  -F "itemPhotos[0]=@/path/to/package1.jpg" \
  -F "itemPhotos[1]=@/path/to/package2.jpg"
```

### 4. MULTI_DESTINATION with Destination Photos (Driver)
```bash
curl -X POST http://localhost:3000/api/v1/orders/driver-initiated/add \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "itemType=PACKAGE" \
  -F "tripType=MULTI_DESTINATION" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "isOrderForOthers=true" \
  -F "pickupAddress=123 Customer Home, City A" \
  -F "pickupLatitude=34.0522" \
  -F "pickupLongitude=-118.2437" \
  -F "deliveryAddress=456 Destination St, City B" \
  -F "deliveryLatitude=34.0000" \
  -F "deliveryLongitude=-118.5000" \
  -F "deliveryType=STANDARD" \
  -F "packageDetails=Multiple packages with photos" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=123 Customer Home, City A" \
  -F "destinations=[{\"address\":\"789 First Stop, City C\",\"latitude\":33.9000,\"longitude\":-118.4000,\"recipientFullName\":\"Jane Smith\",\"recipientPhoneNumber\":\"+251922345678\",\"status\":\"PENDING\",\"items\":[{\"name\":\"Package 1\",\"description\":\"First package for Jane\"}]},{\"address\":\"321 Second Stop, City D\",\"latitude\":33.8000,\"longitude\":-118.3000,\"recipientFullName\":\"Bob Johnson\",\"recipientPhoneNumber\":\"+251933456789\",\"status\":\"PENDING\",\"items\":[{\"name\":\"Package 2\",\"description\":\"Second package for Bob\"}]}]" \
  -F "items[0][name]=Package 1" \
  -F "items[0][description]=First package for Jane" \
  -F "items[1][name]=Package 2" \
  -F "items[1][description]=Second package for Bob" \
  -F "itemPhotos[0]=@/path/to/package1.jpg" \
  -F "itemPhotos[1]=@/path/to/package2.jpg" \
  -F "destinationItemPhotos[0][0]=@/path/to/dest1_item1.jpg" \
  -F "destinationItemPhotos[0][1]=@/path/to/dest1_item2.jpg" \
  -F "destinationItemPhotos[1][0]=@/path/to/dest2_item1.jpg"
```

### 5. With Existing Customer ID (Driver)
```bash
curl -X POST http://localhost:3000/api/v1/orders/driver-initiated/add \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "customerId=EXISTING_CUSTOMER_ID" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=DOCUMENT" \
  -F "packageDetails=Important documents" \
  -F "isOrderForOthers=true" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=Addis Ababa, Ethiopia" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "items[0][name]=Documents" \
  -F "items[0][description]=Important business documents" \
  -F "itemPhotos[0]=@/path/to/documents.jpg"
```

### 5. Simple ONE_WAY (Driver) - Working Example
```bash
curl -X POST http://localhost:3000/api/v1/orders/driver-initiated/add \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "itemType=PACKAGE" \
  -F "tripType=ONE_WAY" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "isOrderForOthers=true" \
  -F "pickupAddress=123 Customer Home, City A" \
  -F "pickupLatitude=34.0522" \
  -F "pickupLongitude=-118.2437" \
  -F "deliveryAddress=456 Destination St, City B" \
  -F "deliveryLatitude=34.0000" \
  -F "deliveryLongitude=-118.5000" \
  -F "deliveryType=STANDARD" \
  -F "packageDetails=Small box with books" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=123 Customer Home, City A" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=456 Destination St, City B" \
  -F "items[0][name]=Packed Books" \
  -F "items[0][description]=A box of assorted novels" \
  -F "itemPhotos[0]=@/path/to/package.jpg"
```

---

## Self Orders (Customer)

### 1. ONE_WAY Self Order
```bash
curl -X POST http://localhost:3000/api/v1/orders/self \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=DOCUMENT" \
  -F "itemSize=SMALL" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=10" \
  -F "itemLength=15" \
  -F "itemHeight=5" \
  -F "itemWeight=0.5" \
  -F "itemWeightUnit=KG" \
  -F "itemImage=@/path/to/document.jpg"
```

### 2. ROUND_TRIP Self Order
```bash
curl -X POST http://localhost:3000/api/v1/orders/self \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=TELEBIRR" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=EXPRESS" \
  -F "tripType=ROUND_TRIP" \
  -F "itemType=PACKAGE" \
  -F "scheduledDateTime=2024-01-15T10:00:00Z" \
  -F "itemSize=MEDIUM" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=20" \
  -F "itemLength=30" \
  -F "itemHeight=15" \
  -F "itemWeight=2.5" \
  -F "itemWeightUnit=KG" \
  -F "itemImage=@/path/to/package.jpg"
```

### 3. MULTI_DESTINATION Self Order
```bash
curl -X POST http://localhost:3000/api/v1/orders/self \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=MULTI_DESTINATION" \
  -F "itemType=PACKAGE" \
  -F "destinations=[{\"recipientName\":\"Jane Smith\",\"recipientPhone\":\"+251922345678\",\"address\":\"Adama, Ethiopia\",\"latitude\":8.5375,\"longitude\":39.2703,\"items\":[{\"itemName\":\"Package 1\",\"itemCode\":\"PKG001\",\"itemSize\":\"MEDIUM\",\"itemSizeUnit\":\"CM\",\"itemWidth\":20,\"itemLength\":30,\"itemHeight\":15,\"itemWeight\":2.5,\"itemWeightUnit\":\"KG\"}]},{\"recipientName\":\"Bob Johnson\",\"recipientPhone\":\"+251933456789\",\"address\":\"Hawassa, Ethiopia\",\"latitude\":7.0500,\"longitude\":38.4700,\"items\":[{\"itemName\":\"Package 2\",\"itemCode\":\"PKG002\",\"itemSize\":\"SMALL\",\"itemSizeUnit\":\"CM\",\"itemWidth\":15,\"itemLength\":20,\"itemHeight\":10,\"itemWeight\":1.0,\"itemWeightUnit\":\"KG\"}]}]" \
  -F "itemSize=LARGE" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=30" \
  -F "itemLength=40" \
  -F "itemHeight=25" \
  -F "itemWeight=5.0" \
  -F "itemWeightUnit=KG" \
  -F "itemImage=@/path/to/package.jpg"
```

---

## Call Center Orders (Admin)

### 1. ONE_WAY Trip (Call Center)
```bash
curl -X POST http://localhost:3000/api/v1/orders/call-center/add \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=DOCUMENT" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=Addis Ababa, Ethiopia" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "itemSize=SMALL" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=10" \
  -F "itemLength=15" \
  -F "itemHeight=5" \
  -F "itemWeight=0.5" \
  -F "itemWeightUnit=KG"
```

### 2. ROUND_TRIP (Call Center)
```bash
curl -X POST http://localhost:3000/api/v1/orders/call-center/add \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=TELEBIRR" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=EXPRESS" \
  -F "tripType=ROUND_TRIP" \
  -F "itemType=PACKAGE" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=Addis Ababa, Ethiopia" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "scheduledDateTime=2024-01-15T10:00:00Z" \
  -F "itemSize=MEDIUM" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=20" \
  -F "itemLength=30" \
  -F "itemHeight=15" \
  -F "itemWeight=2.5" \
  -F "itemWeightUnit=KG"
```

### 3. MULTI_DESTINATION (Call Center)
```bash
curl -X POST http://localhost:3000/api/v1/orders/call-center/add \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=MULTI_DESTINATION" \
  -F "itemType=PACKAGE" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=Addis Ababa, Ethiopia" \
  -F "destinations=[{\"recipientName\":\"Jane Smith\",\"recipientPhone\":\"+251922345678\",\"address\":\"Adama, Ethiopia\",\"latitude\":8.5375,\"longitude\":39.2703,\"items\":[{\"itemName\":\"Package 1\",\"itemCode\":\"PKG001\",\"itemSize\":\"MEDIUM\",\"itemSizeUnit\":\"CM\",\"itemWidth\":20,\"itemLength\":30,\"itemHeight\":15,\"itemWeight\":2.5,\"itemWeightUnit\":\"KG\"}]},{\"recipientName\":\"Bob Johnson\",\"recipientPhone\":\"+251933456789\",\"address\":\"Hawassa, Ethiopia\",\"latitude\":7.0500,\"longitude\":38.4700,\"items\":[{\"itemName\":\"Package 2\",\"itemCode\":\"PKG002\",\"itemSize\":\"SMALL\",\"itemSizeUnit\":\"CM\",\"itemWidth\":15,\"itemLength\":20,\"itemHeight\":10,\"itemWeight\":1.0,\"itemWeightUnit\":\"KG\"}]}]" \
  -F "itemSize=LARGE" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=30" \
  -F "itemLength=40" \
  -F "itemHeight=25" \
  -F "itemWeight=5.0" \
  -F "itemWeightUnit=KG"
```

### 4. SCHEDULED Delivery (Call Center)
```bash
curl -X POST http://localhost:3000/api/v1/orders/call-center/add \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "paymentType=TELEBIRR" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=SCHEDULED" \
  -F "tripType=ONE_WAY" \
  -F "itemType=FRAGILE" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=Addis Ababa, Ethiopia" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "scheduledDateTime=2024-01-15T14:00:00Z" \
  -F "itemSize=MEDIUM" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=25" \
  -F "itemLength=35" \
  -F "itemHeight=20" \
  -F "itemWeight=3.0" \
  -F "itemWeightUnit=KG"
```

### 5. With Customer ID (Call Center)
```bash
curl -X POST http://localhost:3000/api/v1/orders/call-center/add \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -H "Content-Type: multipart/form-data" \
  -F "customerId=EXISTING_CUSTOMER_ID" \
  -F "paymentType=CASH_ON_DELIVERY" \
  -F "pickupAddress=Addis Ababa, Ethiopia" \
  -F "pickupLatitude=9.145" \
  -F "pickupLongitude=40.4897" \
  -F "deliveryAddress=Adama, Ethiopia" \
  -F "deliveryLatitude=8.5375" \
  -F "deliveryLongitude=39.2703" \
  -F "deliveryType=STANDARD" \
  -F "tripType=ONE_WAY" \
  -F "itemType=DOCUMENT" \
  -F "senderName=John Doe" \
  -F "senderPhone=+251911234567" \
  -F "senderAddress=Addis Ababa, Ethiopia" \
  -F "receiverName=Jane Smith" \
  -F "receiverPhone=+251922345678" \
  -F "receiverAddress=Adama, Ethiopia" \
  -F "itemSize=SMALL" \
  -F "itemSizeUnit=CM" \
  -F "itemWidth=10" \
  -F "itemLength=15" \
  -F "itemHeight=5" \
  -F "itemWeight=0.5" \
  -F "itemWeightUnit=KG"
```

---

## Other Order Operations

### Cancel Order
```bash
curl -X PUT http://localhost:3000/api/v1/orders/ORDER_ID/cancel \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "cancellationReason": "Changed my mind"
  }'
```

### Update Payment Type
```bash
curl -X PUT http://localhost:3000/api/v1/orders/ORDER_ID/payment-type \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "paymentType": "TELEBIRR",
    "paymentReference": "TXN123456",
    "transactionId": "TXN789012",
    "paymentNotes": "Paid via Telebirr app"
  }'
```

### Rate Delivery
```bash
curl -X POST http://localhost:3000/api/v1/orders/ORDER_ID/rate \
  -H "Authorization: Bearer YOUR_CUSTOMER_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "rating": 5,
    "feedback": "Excellent service, driver was very professional"
  }'
```

### Accept Order (Driver)
```bash
curl -X PUT http://localhost:3000/api/v1/orders/ORDER_ID/accept \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN"
```

### Complete Order (Driver)
```bash
curl -X PUT http://localhost:3000/api/v1/orders/ORDER_ID/complete \
  -H "Authorization: Bearer YOUR_DRIVER_JWT_TOKEN"
```

---

## Notes

### Required Fields by Order Type:
- **Customer Orders**: `isOrderForOthers`, `receiverName`, `receiverPhone`, `receiverAddress` (if `isOrderForOthers=true`)
- **Driver Orders**: `senderName`, `senderPhone`, `senderAddress`, `receiverName`, `receiverPhone`, `receiverAddress`
- **Self Orders**: No sender/receiver info needed (uses logged-in customer)
- **Call Center Orders**: `senderName`, `senderPhone`, `senderAddress`, `receiverName`, `receiverPhone`, `receiverAddress`

### Payment Types:
- `CASH_ON_DELIVERY`
- `TELEBIRR`
- `BANK_TRANSFER`
- `CREDIT_CARD`

### Delivery Types:
- `STANDARD`
- `EXPRESS`
- `SCHEDULED`

### Trip Types:
- `ONE_WAY`
- `ROUND_TRIP`
- `MULTI_DESTINATION`

### Item Types:
- `DOCUMENT`
- `PACKAGE`
- `FRAGILE`
- `FOOD`
- `ELECTRONICS`

### Item Sizes:
- `SMALL`
- `MEDIUM`
- `LARGE`
- `EXTRA_LARGE`

### Size Units:
- `CM` (centimeters)
- `INCH` (inches)

### Weight Units:
- `KG` (kilograms)
- `LB` (pounds)

### Response Format:
```json
{
  "id": "order-id",
  "status": "PENDING",
  "amount": 150.00,
  "finalAmount": 135.00,
  "discount": 15.00,
  "estimatedDistance": 8.5,
  "estimatedDuration": 26,
  "createdAt": "2024-01-15T10:00:00Z"
}
``` 