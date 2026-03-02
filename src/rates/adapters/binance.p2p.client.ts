import axios from 'axios';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '../../config/config.service';

export type BinanceP2PResult = {
  price: number;
  fetchedAt: Date;
  meta?: Record<string, any>;
};

@Injectable()
export class BinanceP2PClient {
  private readonly logger = new Logger(BinanceP2PClient.name);

  constructor(private readonly config: ConfigService) {}

  async fetchAveragePrice(rows = 5, tradeType: 'BUY' | 'SELL' = 'BUY'): Promise<BinanceP2PResult> {
    const url = this.config.binanceP2pUrl;
    const payload = {
      page: 1,
      rows,
      payTypes: [],
      asset: 'USDT',
      fiat: 'VES',
      tradeType,
      transAmount: null,
      publisherType: null,
    };

    const res = await axios.post(url, payload, { timeout: 10000 });
    const data = res.data?.data;
    if (!Array.isArray(data) || data.length === 0) {
      throw new Error('Binance P2P returned no data');
    }

    const prices = data
      .map((item: any) => Number(item?.adv?.price))
      .filter((v: number) => Number.isFinite(v));

    if (prices.length === 0) {
      throw new Error('Binance P2P had no numeric prices');
    }

    const avg = prices.reduce((a: number, b: number) => a + b, 0) / prices.length;
    return {
      price: avg,
      fetchedAt: new Date(),
      meta: { tradeType, samples: prices.length },
    };
  }
}
