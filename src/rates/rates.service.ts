import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Rate, RateDocument } from './schemas/rate.schema';
import { GetHistoryDto } from './dto/history-query.dto';
import { ConvertDto } from './dto/convert-rate.dto';
import { ConfigService } from '../config/config.service';
import { BcvScraper } from './adapters/bcv.scraper';
import { BinanceP2PClient } from './adapters/binance.p2p.client';
import { Currency } from './schemas/rate.schema';

@Injectable()
export class RatesService {
  private readonly logger = new Logger(RatesService.name);
  private cache = new Map<string, { value: number; fetchedAt: Date; source: string }>();
  private cacheExpiresAt = 0;

  constructor(
    @InjectModel(Rate.name) private rateModel: Model<RateDocument>,
    private readonly config: ConfigService,
    private readonly bcvScraper: BcvScraper,
    private readonly binanceClient: BinanceP2PClient,
  ) {}

  async getLatest() {
    const now = Date.now();
    if (now < this.cacheExpiresAt && this.cache.size > 0) {
      return Array.from(this.cache.entries()).map(([currency, data]) => ({
        currency,
        ...data,
      }));
    }

    const docs = await this.rateModel.aggregate([
      { $sort: { fetchedAt: -1 } },
      {
        $group: {
          _id: '$currency',
          currency: { $first: '$currency' },
          value: { $first: '$value' },
          fetchedAt: { $first: '$fetchedAt' },
          source: { $first: '$source' },
          trend: { $first: '$trend' },
        },
      },
      { $project: { _id: 0 } },
    ]);

    if (!docs.length) {
      await this.refreshFromSources();
      return this.getLatest();
    }

    this.cache.clear();
    docs.forEach((d) =>
      this.cache.set(d.currency, { value: d.value, fetchedAt: d.fetchedAt, source: d.source }),
    );
    this.cacheExpiresAt = now + this.config.cacheTtlMs;

    return docs;
  }

  async getHistory(dto: GetHistoryDto) {
    const query: Record<string, any> = {};
    if (dto.currency) query.currency = dto.currency;
    if (dto.from || dto.to) query.fetchedAt = {};
    if (dto.from) query.fetchedAt.$gte = dto.from;
    if (dto.to) query.fetchedAt.$lte = dto.to;

    return this.rateModel
      .find(query)
      .sort({ fetchedAt: -1 })
      .limit(dto.limit ?? 50)
      .lean();
  }

  async convert(dto: ConvertDto) {
    const latest = await this.getLatest();
    const fromRate = latest.find((r) => r.currency === dto.from);
    const toRate = latest.find((r) => r.currency === dto.to);

    if (!fromRate || !toRate) return { amount: dto.amount, result: null };

    const usdBase = dto.amount / fromRate.value;
    const result = usdBase * toRate.value;
    return { amount: dto.amount, result, from: dto.from, to: dto.to };
  }

  // Placeholder for actual fetchers; to be implemented with adapters
  async refreshFromSources(): Promise<void> {
    const updates = await this.fetchAllSources();

    for (const item of updates) {
      const last = await this.rateModel.findOne({ currency: item.currency }).sort({ fetchedAt: -1 });
      const trend = this.computeTrend(item.value, last?.value ?? null);
      await this.rateModel.create({
        currency: item.currency,
        value: item.value,
        source: item.source,
        fetchedAt: item.fetchedAt,
        trend,
        meta: item.meta,
      });

      this.cache.set(item.currency, {
        value: item.value,
        fetchedAt: item.fetchedAt,
        source: item.source,
      });
    }

    this.cacheExpiresAt = Date.now() + this.config.cacheTtlMs;
  }

  private async fetchAllSources() {
    const results: {
      currency: Currency;
      value: number;
      fetchedAt: Date;
      source: string;
      meta?: Record<string, any>;
    }[] = [];

    try {
      const bcv = await this.bcvScraper.fetch();
      if (Number.isFinite(bcv.usd.value)) {
        results.push({
          currency: Currency.USD_BCV,
          value: bcv.usd.value,
          fetchedAt: bcv.usd.fetchedAt,
          source: 'BCV',
        });
      }
      if (Number.isFinite(bcv.eur.value)) {
        results.push({
          currency: Currency.EUR_BCV,
          value: bcv.eur.value,
          fetchedAt: bcv.eur.fetchedAt,
          source: 'BCV',
        });
      }
    } catch (error) {
      this.logger.error('Failed to fetch BCV rates', error as Error);
    }

    try {
      const p2p = await this.binanceClient.fetchAveragePrice();
      if (Number.isFinite(p2p.price)) {
        results.push({
          currency: Currency.USDT_P2P,
          value: p2p.price,
          fetchedAt: p2p.fetchedAt,
          source: 'Binance P2P',
          meta: p2p.meta,
        });
      }
    } catch (error) {
      this.logger.error('Failed to fetch Binance P2P rate', error as Error);
    }

    if (results.length === 0) {
      throw new Error('No rates fetched from sources');
    }

    return results;
  }

  private computeTrend(current: number, previous: number | null) {
    if (previous === null) return { delta: 0, direction: 'flat' as const };
    const delta = current - previous;
    const direction = Math.abs(delta) < 0.0001 ? 'flat' : delta > 0 ? 'up' : 'down';
    return { delta, direction };
  }
}
