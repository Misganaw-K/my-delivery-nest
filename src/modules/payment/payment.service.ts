import { Injectable, BadRequestException, Inject } from "@nestjs/common"
import { ConfigService } from "@nestjs/config"
import Stripe from "stripe"
import { InjectRepository } from "@nestjs/typeorm"
import { Repository } from "typeorm"
import { Order } from "../order/entities/order.entity"

@Injectable()
export class PaymentService {
  private stripe: Stripe

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @Inject(ConfigService)
    private readonly configService: ConfigService
  ) {
    const stripeSecretKey = this.configService.get("STRIPE_SECRET_KEY")
    if (stripeSecretKey) {
      this.stripe = new Stripe(stripeSecretKey, {
        apiVersion: "2023-10-16",
      })
    }
  }

  async createPaymentIntent(amount: number, currency = "usd", metadata?: Record<string, string>) {
    if (!this.stripe) {
      throw new BadRequestException("Payment service not configured")
    }

    try {
      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: Math.round(amount * 100), // Convert to cents
        currency,
        metadata,
        automatic_payment_methods: {
          enabled: true,
        },
      })

      return {
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
      }
    } catch (error) {
      throw new BadRequestException(`Payment creation failed: ${error.message}`)
    }
  }

  async confirmPayment(paymentIntentId: string) {
    if (!this.stripe) {
      throw new BadRequestException("Payment service not configured")
    }

    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(paymentIntentId)
      return {
        id: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount,
        currency: paymentIntent.currency,
      }
    } catch (error) {
      throw new BadRequestException(`Payment confirmation failed: ${error.message}`)
    }
  }

  async refundPayment(paymentIntentId: string, amount?: number) {
    if (!this.stripe) {
      throw new BadRequestException("Payment service not configured")
    }

    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: paymentIntentId,
        amount: amount ? Math.round(amount * 100) : undefined,
      })

      return {
        id: refund.id,
        status: refund.status,
        amount: refund.amount,
        currency: refund.currency,
      }
    } catch (error) {
      throw new BadRequestException(`Refund failed: ${error.message}`)
    }
  }

  async handleWebhook(payload: string, signature: string) {
    if (!this.stripe) {
      throw new BadRequestException("Payment service not configured")
    }

    const webhookSecret = this.configService.get("STRIPE_WEBHOOK_SECRET")
    if (!webhookSecret) {
      throw new BadRequestException("Webhook secret not configured")
    }

    try {
      const event = this.stripe.webhooks.constructEvent(payload, signature, webhookSecret)
      return event
    } catch (error) {
      throw new BadRequestException(`Webhook verification failed: ${error.message}`)
    }
  }
}
