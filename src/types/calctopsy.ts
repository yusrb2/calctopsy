export type Lang = 'id' | 'en';

export type TabId = 'calc' | 'split' | 'sheets';

export type CurrencyCode = 'IDR' | 'USD' | 'SGD' | 'JPY' | 'EUR' | 'MYR';

export type CurrencyRates = Record<Exclude<CurrencyCode, 'IDR'>, number>;

export interface NotebookSheet {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  createdAt: number;
}

export interface SplitPerson {
  id: string;
  name: string;
  paid: boolean;
}

export interface SplitItem {
  id: string;
  name: string;
  price: number;
  assignedTo: string[]; // empty means split equally among all friends
}

export interface SplitBillState {
  id: 'main';
  title: string;
  people: SplitPerson[];
  items: SplitItem[];
  taxPercent: number;
  servicePercent: number;
  deliveryFee: number;
  discountAmount: number;
  updatedAt: number;
}

export interface AppSettings {
  id: 'main';
  language: Lang;
  hapticsEnabled: boolean;
  walletomyUrl: string;
}

export interface CalctopsyDataset {
  settings: AppSettings;
  sheets: NotebookSheet[];
  activeSheetId: string;
  splitBill: SplitBillState;
  rates: CurrencyRates;
}

export type WalletomyCategory =
  | 'food'
  | 'transport'
  | 'bills'
  | 'fun'
  | 'shopping'
  | 'other';

export interface WalletomyBridgePayload {
  v: 1;
  protocol: 'yusrb2-bridge-v1';
  source: 'calctopsy';
  type: 'expense' | 'income';
  amount: number;
  note: string;
  category: WalletomyCategory;
}

export interface BridgeDraftTarget {
  amount: number;
  note: string;
  type: 'expense' | 'income';
  category: WalletomyCategory;
}
