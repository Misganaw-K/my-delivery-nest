export class DistanceCalculator {
  /**
   * Calculate distance between two points using Haversine formula
   * @param lat1 Latitude of first point
   * @param lon1 Longitude of first point
   * @param lat2 Latitude of second point
   * @param lon2 Longitude of second point
   * @returns Distance in kilometers
   */
  static calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371 // Earth's radius in kilometers
    const dLat = this.deg2rad(lat2 - lat1)
    const dLon = this.deg2rad(lon2 - lon1)

    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) * Math.cos(this.deg2rad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2)

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
    return R * c
  }

  /**
   * Calculate estimated delivery time based on distance and delivery type
   * @param distance Distance in kilometers
   * @param deliveryType Type of delivery (standard, express, scheduled)
   * @returns Estimated time in minutes
   */
  static calculateDeliveryTime(distance: number, deliveryType: string): number {
    const baseSpeed = 30 // km/h
    let multiplier = 1

    switch (deliveryType) {
      case "express":
        multiplier = 0.7 // Faster delivery
        break
      case "standard":
        multiplier = 1
        break
      case "scheduled":
        multiplier = 1.2 // More relaxed timing
        break
    }

    return Math.round((distance / baseSpeed) * 60 * multiplier)
  }

  /**
   * Calculate delivery cost based on distance and delivery type
   * @param distance Distance in kilometers
   * @param deliveryType Type of delivery
   * @returns Cost in currency units
   */
  static calculateDeliveryCost(distance: number, deliveryType: string): number {
    const baseCost = 5 // Base delivery cost
    const costPerKm = 2 // Cost per kilometer

    let multiplier = 1
    switch (deliveryType) {
      case "express":
        multiplier = 1.5 // 50% premium for express
        break
      case "standard":
        multiplier = 1
        break
      case "scheduled":
        multiplier = 0.9 // 10% discount for scheduled
        break
    }

    return Math.round((baseCost + distance * costPerKm) * multiplier * 100) / 100
  }

  private static deg2rad(deg: number): number {
    return deg * (Math.PI / 180)
  }
}
