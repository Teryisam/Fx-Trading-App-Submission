import { Controller, Get, Post, Body, Headers, BadRequestException } from '@nestjs/common';
import { WalletService } from './wallet.service';
import { FundWalletDto } from './dto/fund-wallet.dto';
import { ConvertWalletDto } from './dto/convert-wallet.dto';

@Controller('wallet')
export class WalletController {
  constructor(private readonly walletService: WalletService) {}

  private parseUserId(headers: Record<string, string | string[]>): number {
    const idRaw = headers['x-user-id'] || headers['x-user-id'.toUpperCase()];
    const id = Array.isArray(idRaw) ? idRaw[0] : idRaw;
    if (!id) {
      throw new BadRequestException('x-user-id header is required');
    }
    const parsed = Number(id);
    if (!parsed || parsed <= 0) {
      throw new BadRequestException('x-user-id must be a positive number');
    }
    return parsed;
  }

  @Get()
  async getBalances(@Headers() headers: Record<string, string | string[]>) {
    const userId = this.parseUserId(headers);
    return this.walletService.getWalletBalances(userId);
  }

  @Post('fund')
  async fund(@Headers() headers: Record<string, string | string[]>, @Body() body: FundWalletDto) {
    const userId = this.parseUserId(headers);
    return this.walletService.fund(userId, body.currency, body.amount);
  }

  @Post('convert')
  async convert(@Headers() headers: Record<string, string | string[]>, @Body() body: ConvertWalletDto) {
    const userId = this.parseUserId(headers);
    return this.walletService.convert(userId, body.fromCurrency, body.toCurrency, body.amount);
  }

  @Post('trade')
  async trade(@Headers() headers: Record<string, string | string[]>, @Body() body: ConvertWalletDto) {
    const userId = this.parseUserId(headers);
    return this.walletService.convert(userId, body.fromCurrency, body.toCurrency, body.amount);
  }
}

