import { Injectable, Inject, HttpException, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import Redis from 'ioredis';
import { lastValueFrom } from 'rxjs';
import { AxiosResponse } from 'axios';

@Injectable()
export class FxService {
  private cache: Record<string, { timestamp: number; rates: Record<string, number>; base: string }> = {};
  private cacheTtlMs = 60 * 1000;

  constructor(
    private readonly httpService: HttpService,
    @Inject('REDIS_CLIENT') private readonly redisClient: Redis,
  ) {}

  async getRates(base = 'NGN'): Promise<Record<string, number>> {
    const key = base.toUpperCase();
    const redisKey = `fx:rates:${key}`;

    // check redis cache first
    try {
      const cached = await this.redisClient.get(redisKey);
      if (cached) {
        return JSON.parse(cached);
      }
    } catch (err) {
      // ignore Redis errors and continue
    }

    const entry = this.cache[key];
    const now = Date.now();
    if (entry && now - entry.timestamp < this.cacheTtlMs) {
      return entry.rates;
    }

    try {
      const url = `https://api.exchangerate.host/latest?base=${encodeURIComponent(key)}`;
      const response: AxiosResponse<any> = await lastValueFrom(this.httpService.get(url));
      if (!response.data || !response.data.rates) {
        throw new Error('Invalid FX response');
      }
      const rates = response.data.rates as Record<string, number>;
      this.cache[key] = { timestamp: now, rates, base: key };

      try {
        await this.redisClient.set(redisKey, JSON.stringify(rates), 'EX', 30);
      } catch (err) {
        // ignore
      }

      return rates;
    } catch (err) {
      if (entry) {
        return entry.rates; // fallback to stale cache
      }
      throw new HttpException('Unable to fetch FX rates', HttpStatus.SERVICE_UNAVAILABLE);
    }
  }

  async getRate(fromCurrency: string, toCurrency: string): Promise<number> {
    const from = fromCurrency.toUpperCase();
    const to = toCurrency.toUpperCase();
    const rates = await this.getRates(from);
    const rate = rates[to];
    if (!rate) {
      throw new HttpException(`FX rate not available for ${from} -> ${to}`, HttpStatus.BAD_REQUEST);
    }
    return rate;
  }
}

