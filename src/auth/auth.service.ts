import { Injectable, BadRequestException, UnauthorizedException, InternalServerErrorException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import * as nodemailer from 'nodemailer';
import { UserService } from '../user/user.service';
import { UserRole } from '../user/entities/user.entity';

@Injectable()
export class AuthService {
  private transporter;

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
  ) {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_SMTP_HOST || 'smtp.ethereal.email',
      port: Number(process.env.EMAIL_SMTP_PORT || 587),
      auth: {
        user: process.env.EMAIL_SMTP_USER || '',
        pass: process.env.EMAIL_SMTP_PASS || '',
      },
    });
  }

  private generateOtp(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  async register(email: string, password: string): Promise<{ email: string; otp: string }> {
    const otp = this.generateOtp();
    const passwordHash = await bcrypt.hash(password, 10);

    await this.userService.create(email, passwordHash, otp);

    try {
      await this.transporter.sendMail({
        from: process.env.EMAIL_FROM || 'no-reply@example.com',
        to: email,
        subject: 'Your FX App Verification OTP',
        text: `Your OTP code is: ${otp}`,
      });
    } catch (err) {
      throw new InternalServerErrorException('Unable to send email');
    }

    return { email, otp };
  }

  async verify(email: string, otp: string): Promise<{ email: string; token: string }> {
    const user = await this.userService.verify(email, otp);
    if (!user.isVerified) {
      throw new BadRequestException('Verification failed');
    }
    const payload = { email: user.email, sub: user.id, role: user.role };
    const token = this.jwtService.sign(payload);
    return { email: user.email, token };
  }

  async login(email: string, password: string): Promise<{ token: string }> {
    const user = await this.userService.findByEmail(email);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new UnauthorizedException('Invalid credentials');
    }
    if (!user.isVerified) {
      throw new UnauthorizedException('User is not verified');
    }

    const payload = { email: user.email, sub: user.id, role: user.role };
    return { token: this.jwtService.sign(payload) };
  }
}

