import type { AccountData } from './AccountData';

export type DocumentType = 'CC' | 'TI';

export interface User {
  id: string;
  name: string;
  documentType: DocumentType;
  documentNumber: string;
  accountData: AccountData;
  isActive: boolean;
}
