/** Response shapes of the Trading 212 public API (v0). */

export interface T212AccountInfo {
  id: number;
  currencyCode: string;
}

export interface T212AccountCash {
  /** Cash available to invest. */
  free: number;
  /** Total account value (cash + investments). */
  total: number;
  /** Unrealised profit/loss on open positions. */
  ppl: number;
  /** Realised profit/loss. */
  result: number;
  /** Cost basis of open positions. */
  invested: number;
  pieCash: number;
  blocked: number | null;
}

export interface T212Position {
  ticker: string;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  ppl: number;
  fxPpl: number | null;
  initialFillDate: string;
  frontend: string;
  maxBuy: number;
  maxSell: number;
  pieQuantity: number;
}
