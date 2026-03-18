import { Injectable, BadRequestException, NotFoundException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Wallet } from './entities/wallet.entity';
import { WalletBalance } from './entities/wallet-balance.entity';
import { UserService } from '../user/user.service';
import { TransactionService } from '../transaction/transaction.service';
import { TransactionType } from '../transaction/entities/transaction.entity';
import { FxService } from '../fx/fx.service';

@Injectable()
export class WalletService {
  private supportedCurrencies = ['NGN', 'USD', 'EUR', 'GBP'];

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(WalletBalance)
    private readonly balanceRepo: Repository<WalletBalance>,
    private readonly userService: UserService,
    private readonly transactionService: TransactionService,
    private readonly fxService: FxService,
  ) {}

  private ensureCurrency(currency: string): string {
    const upper = currency.toUpperCase();
    if (!this.supportedCurrencies.includes(upper)) {
      throw new BadRequestException(`Currency ${currency} not supported`);
    }
    return upper;
  }

  private async getUser(userId: number) {
    const user = await this.userService.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (!user.isVerified) {
      throw new UnauthorizedException('User not verified');
    }
    return user;
  }

  async getWalletBalances(userId: number) {
    await this.getUser(userId);
    const wallet = await this.walletRepo.findOne({ where: { user: { id: userId } }, relations: ['balances'] });
    if (!wallet) {
      return { userId, balances: [] };
    }
    return {
      userId,
      balances: wallet.balances.map((b) => ({ currency: b.currency, balance: Number(b.balance) })),
    };
  }

  async fund(userId: number, currency: string, amount: number, idempotencyKey?: string) {
    const user = await this.getUser(userId);
    const upperCurrency = this.ensureCurrency(currency);

    return this.dataSource.transaction(async (manager) => {
      let wallet = await manager.findOne(Wallet, { where: { user: { id: userId } }, relations: ['balances', 'user'] });
      if (!wallet) {
        wallet = manager.create(Wallet, { user: { id: userId } as any });
        wallet = await manager.save(wallet);
      }

      let balance = wallet.balances?.find((b) => b.currency === upperCurrency);
      if (!balance) {
        balance = manager.create(WalletBalance, { wallet, currency: upperCurrency, balance: 0 });
        balance = await manager.save(balance);
      }

      balance.balance = Number((Number(balance.balance) + amount).toFixed(2));
      await manager.save(balance);

      await this.transactionService.record({
        user,
        type: TransactionType.FUND,
        amount,
        toCurrency: upperCurrency,
        status: 'SUCCESS',
        idempotencyKey,
      });

      return { currency: upperCurrency, balance: Number(balance.balance) };
    });
  }

  async convert(userId: number, fromCurrency: string, toCurrency: string, amount: number, idempotencyKey?: string) {
    const user = await this.getUser(userId);
    const from = this.ensureCurrency(fromCurrency);
    const to = this.ensureCurrency(toCurrency);

    if (from === to) {
      throw new BadRequestException('fromCurrency and toCurrency must differ');
    }

    const rate = await this.fxService.getRate(from, to);

    return this.dataSource.transaction(async (manager) => {
      let wallet = await manager.findOne(Wallet, { where: { user: { id: userId } }, relations: ['balances', 'user'] });
      if (!wallet) {
        throw new NotFoundException('Wallet not found');
      }

      const fromBal = wallet.balances.find((b) => b.currency === from);
      if (!fromBal || Number(fromBal.balance) < amount) {
        throw new BadRequestException('Insufficient balance');
      }

      const convertedAmount = Number((amount * rate).toFixed(2));

      let toBal = wallet.balances.find((b) => b.currency === to);
      if (!toBal) {
        toBal = manager.create(WalletBalance, { wallet, currency: to, balance: 0 });
      }

      fromBal.balance = Number((Number(fromBal.balance) - amount).toFixed(2));
      toBal.balance = Number((Number(toBal.balance) + convertedAmount).toFixed(2));

      await manager.save(fromBal);
      await manager.save(toBal);

      await this.transactionService.record({
        user,
        type: TransactionType.CONVERT,
        amount,
        fromCurrency: from,
        toCurrency: to,
        rate,
        status: 'SUCCESS',
        idempotencyKey,
      });

      return {
        fromCurrency: from,
        toCurrency: to,
        fromAmount: amount,
        toAmount: convertedAmount,
        rate,
      };
    });
  }

  async trade(userId: number, fromCurrency: string, toCurrency: string, amount: number, idempotencyKey?: string) {
    const result = await this.convert(userId, fromCurrency, toCurrency, amount, idempotencyKey);
    const user = await this.getUser(userId);

    await this.transactionService.record({
      user,
      type: TransactionType.TRADE,
      amount,
      fromCurrency: fromCurrency.toUpperCase(),
      toCurrency: toCurrency.toUpperCase(),
      rate: result.rate,
      status: 'SUCCESS',
      idempotencyKey,
    });

    return {
      ...result,
      type: 'TRADE',
    };
  }
}

