import { Controller, Post, Body } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterUserDto } from './dto/register-user.dto';
import { VerifyUserDto } from './dto/verify-user.dto';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterUserDto) {
    const { email, otp } = await this.authService.register(dto.email, dto.password);
    // TODO: Email provider integration via SMTP/SendGrid etc.
    return {
      message: 'User registered. Check email for OTP (mocked response).',
      email,
      otp,
    };
  }

  @Post('verify')
  async verify(@Body() dto: VerifyUserDto) {
    return this.authService.verify(dto.email, dto.otp);
  }

  @Post('login')
  async login(@Body() dto: RegisterUserDto) {
    return this.authService.login(dto.email, dto.password);
  }
}

