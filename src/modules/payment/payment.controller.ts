import { Controller, Post, Body, Headers, RawBody, UseGuards, Inject } from "@nestjs/common"
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from "@nestjs/swagger"
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard"
import { RolesGuard } from "../../common/guards/roles.guard"
import { Roles } from "../../common/decorators/roles.decorator"
import { UserRole } from "../../common/enums/user-role.enum"
import { Public } from "../../common/decorators/public.decorator"
import { PaymentService } from "./payment.service"

@ApiTags("Payments")
@Controller("payments")
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class PaymentController {
  constructor(
    @Inject(PaymentService)
    private readonly paymentService: PaymentService
  ) {}

  @Post("create-intent")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Create payment intent" })
  @ApiResponse({ status: 201, description: "Payment intent created successfully" })
  async createPaymentIntent(
    @Body("amount") amount: number,
    @Body("currency") currency: string,
    @Body("metadata") metadata?: Record<string, string>,
  ) {
    return this.paymentService.createPaymentIntent(amount, currency, metadata)
  }

  @Post("confirm")
  @Roles(UserRole.CUSTOMER)
  @ApiOperation({ summary: "Confirm payment" })
  @ApiResponse({ status: 200, description: "Payment confirmed successfully" })
  async confirmPayment(@Body("paymentIntentId") paymentIntentId: string) {
    return this.paymentService.confirmPayment(paymentIntentId)
  }

  @Post("refund")
  @Roles(UserRole.ADMIN)
  @ApiOperation({ summary: "Refund payment (Admin only)" })
  @ApiResponse({ status: 200, description: "Payment refunded successfully" })
  async refundPayment(
    @Body("paymentIntentId") paymentIntentId: string,
    @Body("amount") amount?: number,
  ) {
    return this.paymentService.refundPayment(paymentIntentId, amount)
  }

  @Post("webhook")
  @Public()
  @ApiOperation({ summary: "Stripe webhook endpoint" })
  @ApiResponse({ status: 200, description: "Webhook processed successfully" })
  async handleWebhook(
    @RawBody() payload: string,
    @Headers("stripe-signature") signature: string,
  ) {
    const event = await this.paymentService.handleWebhook(payload, signature)

    // Handle different event types
    switch (event.type) {
      case "payment_intent.succeeded":
        // Handle successful payment
        console.log("Payment succeeded:", event.data.object)
        break
      case "payment_intent.payment_failed":
        // Handle failed payment
        console.log("Payment failed:", event.data.object)
        break
      default:
        console.log(`Unhandled event type: ${event.type}`)
    }

    return { received: true }
  }
}
