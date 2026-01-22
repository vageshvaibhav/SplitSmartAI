
export interface User {
  id: string;
  name: string;
  contact: string;
  avatar: string;
  balance: number;
}

export interface Expense {
  id: string;
  title: string;
  amount: number;
  date: number;
  paidBy: string;
  splitWith: string[];
  category: string;
  isSettlement: boolean;
}

export interface Debt {
  from: string;
  to: string;
  amount: number;
}

export interface Vault {
  id: string;
  name: string;
  members: User[];
  expenses: Expense[];
  currency: string;
  createdAt: number;
}

export interface GlobalState {
  vaults: Vault[];
  activeVaultId: string | null;
  globalActiveUserId: string; // The ID of 'Me' across groups (mapped by name usually)
}

/**
 * Added missing interface for RewardCategory used in constants.tsx
 */
export interface RewardCategory {
  id: string;
  name: string;
  value: number;
  icon: string;
  color: string;
}

/**
 * Added missing interface for RewardItem used in constants.tsx
 */
export interface RewardItem {
  id: string;
  name: string;
  description: string;
  cost: number;
  image: string;
}
