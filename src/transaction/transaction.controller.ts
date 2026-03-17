import { Controller, Get, Headers, BadRequestException } from '@nestjs/common';
import { TransactionService } from './transaction.service';

@Controller('transactions')
export class TransactionController {
  constructor(private readonly transactionService: TransactionService) {}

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
  async list(@Headers() headers: Record<string, string | string[]>) {
    const userId = this.parseUserId(headers);
    return this.transactionService.listForUser(userId);
  }
}

