import { Injectable, BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UserService } from '../user/user.service';

@Injectable()
export class AuthService {
  constructor(private readonly userService: UserService) {}

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async register(email: string, password: string): Promise<{ email: string; otp: string }> {
    const otp = this.generateOtp();
    const passwordHash = await bcrypt.hash(password, 10);

    await this.userService.create(email, passwordHash, otp);

    // TODO: integrate real mail service (SMTP, SendGrid) for OTP delivery.
    return { email, otp };
  }

  async verify(email: string, otp: string): Promise<{ email: string; isVerified: true }> {
    const user = await this.userService.verify(email, otp);
    if (!user.isVerified) {
      throw new BadRequestException('Verification failed');
    }
    return { email: user.email, isVerified: true };
  }
}

