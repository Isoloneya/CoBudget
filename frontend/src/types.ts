export type Money = string | number;
export type EntryType = 'income' | 'expense';
export type Role = 'owner' | 'member';
export interface Budget { id: string; name: string; description: string | null; role: Role; created_at: string }
export interface Category { id: string; budget_id: string; name: string; type: EntryType; limit_amount: Money | null; is_archived: boolean }
export interface CategorySummary { id: string; name: string; type: EntryType; limit_amount: Money | null; spent: Money; status: 'ok' | 'warning' | 'over' | null }
export interface Summary { budget_id: string; income_total: Money; expense_total: Money; balance: Money; categories: CategorySummary[] }
export interface Transaction { id: string; budget_id: string; category_id: string; user_id: string; amount: Money; type: EntryType; txn_date: string; comment: string | null }
export interface TransactionPage { items: Transaction[]; total: number; page: number; page_size: number }
export interface Member { user_id: string; email: string; role: Role; joined_at: string }
export interface Invite { token: string; expires_at: string }
export interface InvitePreview { budget_id: string; budget_name: string; expires_at: string }
