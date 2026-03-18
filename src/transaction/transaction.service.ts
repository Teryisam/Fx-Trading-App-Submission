import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Transaction, TransactionType } from './entities/transaction.entity';
import { User } from '../user/entities/user.entity';

@Injectable()
export class TransactionService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepository: Repository<Transaction>,
  ) {}

  async record(params: {
    user: User;
    type: TransactionType;
    amount: number;
    fromCurrency?: string;
    toCurrency?: string;
    rate?: number;
    status?: string;
    reference?: string;
    idempotencyKey?: string;
  }): Promise<Transaction> {
    if (params.idempotencyKey) {
      const existing = await this.transactionRepository.findOne({ where: { idempotencyKey: params.idempotencyKey } });
      if (existing) {
        return existing;
      }
    }

    const ref = params.reference ?? `${params.type}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

    const tx = this.transactionRepository.create({
      user: params.user,
      type: params.type,
      fromCurrency: params.fromCurrency,
      toCurrency: params.toCurrency,
      amount: params.amount,
      rate: params.rate,
      status: params.status ?? 'SUCCESS',
      reference: ref,
      idempotencyKey: params.idempotencyKey,
    });

    return this.transactionRepository.save(tx);
  }

  async listForUser(userId: number) {
    return this.transactionRepository.find({
      where: { user: { id: userId } },
      order: { createdAt: 'DESC' },
    });
  }
}

