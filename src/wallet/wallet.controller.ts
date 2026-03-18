import { Controller, Get, Post, Body, UseGuards, Request, Headers } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { WalletService } from './wallet.service';
import { FundWalletDto } from './dto/fund-wallet.dto';
import { ConvertWalletDto } from './dto/convert-wallet.dto';

@Controller('wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  @Get()
  async getBalances(@Request() req: any) {
    return this.walletService.getWalletBalances(req.user.userId);
  }

  @Post('fund')
  async fund(@Request() req: any, @Body() body: FundWalletDto, @Headers() headers: any) {
    const idempotencyKey = headers['idempotency-key'] || headers['Idempotency-Key'];
    return this.walletService.fund(req.user.userId, body.currency, body.amount, idempotencyKey);
  }

  @Post('convert')
  async convert(@Request() req: any, @Body() body: ConvertWalletDto, @Headers() headers: any) {
    const idempotencyKey = headers['idempotency-key'] || headers['Idempotency-Key'];
    return this.walletService.convert(req.user.userId, body.fromCurrency, body.toCurrency, body.amount, idempotencyKey);
  }

  @Post('trade')
  async trade(@Request() req: any, @Body() body: ConvertWalletDto, @Headers() headers: any) {
    const idempotencyKey = headers['idempotency-key'] || headers['Idempotency-Key'];
    return this.walletService.trade(req.user.userId, body.fromCurrency, body.toCurrency, body.amount, idempotencyKey);
  }
}


