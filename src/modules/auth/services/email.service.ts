import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
// import * as nodemailer from 'nodemailer' // Uncomment when you have SMTP credentials

@Injectable()
export class EmailService {
  // private transporter: nodemailer.Transporter // Uncomment when you have SMTP credentials

  constructor(private readonly configService: ConfigService) {
    // Initialize email transporter when you have SMTP credentials
    // this.transporter = nodemailer.createTransporter({
    //   host: this.configService.get('SMTP_HOST'),
    //   port: this.configService.get('SMTP_PORT'),
    //   secure: false,
    //   auth: {
    //     user: this.configService.get('SMTP_USER'),
    //     pass: this.configService.get('SMTP_PASSWORD'),
    //   },
    // })
  }

  async sendPasswordResetEmail(email: string, resetToken: string): Promise<void> {
    // In development, just log the email
    console.log(`Password reset email would be sent to ${email} with token ${resetToken}`);
  }

  async sendWelcomeEmail(email: string, name: string): Promise<void> {
    // In development, just log the email
    console.log(`Welcome email would be sent to ${email} for ${name}`);
  }
}
