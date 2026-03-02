import axios from 'axios';
import * as cheerio from 'cheerio';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '../../config/config.service';

export type BcvRates = {
  usd: { value: number; fetchedAt: Date };
  eur: { value: number; fetchedAt: Date };
};

@Injectable()
export class BcvScraper {
  private readonly logger = new Logger(BcvScraper.name);

  constructor(private readonly config: ConfigService) {}

  async fetch(): Promise<BcvRates> {
    const url = this.config.bcvUrl;
    const res = await axios.get(url, {
      timeout: 10000,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36',
        'Accept-Language': 'es-VE,es;q=0.9,en;q=0.8',
      },
    });
    const $ = cheerio.load(res.data);

    const parsed = this.parseDocument($);
    if (!parsed.usd || !parsed.eur) {
      throw new Error('BCV parsing failed');
    }
    return parsed;
  }

  private parseDocument($: cheerio.CheerioAPI): BcvRates {
    const text = $('body').text();

    const usd = this.findAfterSpan($, 'USD') ?? this.findFirstNumber(['USD', 'Dólar', 'Dolar'], $, text);
    const eur = this.findAfterSpan($, 'EUR') ?? this.findFirstNumber(['EUR', 'Euro'], $, text);

    const now = new Date();
    return {
      usd: { value: usd ?? NaN, fetchedAt: now },
      eur: { value: eur ?? NaN, fetchedAt: now },
    };
  }

  private findAfterSpan($: cheerio.CheerioAPI, code: string): number | null {
    // Busca un span con texto exacto del code y toma el siguiente número en el DOM cercano
    const span = $('span').filter((_, el) => $(el).text().trim().toUpperCase() === code.toUpperCase()).first();
    if (!span.length) return null;

    // Buscar en el texto del padre inmediato
    const parentText = span.parent().text();
    const num = this.extractAllNumbers(parentText).find((n) => Number.isFinite(n));
    if (num !== undefined) return num;

    // Buscar en el siguiente texto hermano
    const siblingText = span.next().text();
    const numSibling = this.extractAllNumbers(siblingText).find((n) => Number.isFinite(n));
    if (numSibling !== undefined) return numSibling;

    return null;
  }

  private findFirstNumber(keywords: string[], $: cheerio.CheerioAPI, fallbackText: string): number | null {
    const lowerKeywords = keywords.map((k) => k.toLowerCase());

    // Strategy 1: look for elements containing keyword and a number
    const numberRegex = /([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})|([0-9]+\.[0-9]{2,})/;
    let candidate: number | null = null;

    $('*').each((_, el) => {
      const t = $(el).text().trim();
      if (!t) return;
      const lower = t.toLowerCase();
      if (!lowerKeywords.some((k) => lower.includes(k))) return;
      const match = t.match(numberRegex);
      if (match && candidate === null) {
        candidate = this.toNumber(match[0]);
      }
    });

    if (candidate !== null) return candidate;

    // Strategy 2: fallback regex search on whole document text
    const idx = lowerKeywords
      .map((k) => fallbackText.toLowerCase().indexOf(k))
      .filter((i) => i >= 0)
      .sort((a, b) => a - b)[0];

    if (idx !== undefined) {
      const slice = fallbackText.slice(Math.max(0, idx - 20), idx + 80);
      const match = slice.match(numberRegex);
      if (match) return this.toNumber(match[0]);
    }

    this.logger.warn(`Could not parse number for keywords: ${keywords.join(', ')}`);
    return null;
  }

  private extractAllNumbers(text: string): number[] {
    const numberRegex = /([0-9]{1,3}(?:\.[0-9]{3})*,[0-9]{2})|([0-9]+\.[0-9]{2,})/g;
    return Array.from(text.matchAll(numberRegex))
      .map((m) => this.toNumber(m[0]))
      .filter((n) => Number.isFinite(n));
  }

  private toNumber(raw: string): number {
    const normalized = raw.replace(/\./g, '').replace(',', '.');
    return Number(normalized);
  }
}
