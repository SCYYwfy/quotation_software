// 单价表项
export interface UnitPriceItem {
  id: string;
  index: number;
  material: string;
  specification: string;
  unitPrice: number;
}

// 结算清单项
export interface SettlementItem {
  id: string;
  index: number;
  date: string;
  content: string;
  material: string;
  specification: string;
  unitPrice: number;
  quantity: number;
  price: number;
  handler: string;
  remark: string;
}

// 文件类型
export type FileType = 'settlement' | 'unitPrice';

// 文件记录
export interface FileRecord {
  id: string;
  name: string;
  type: FileType;
  createdAt: string;
  updatedAt: string;
  unitPriceList: UnitPriceItem[];
  settlementList: SettlementItem[];
}

// 应用状态
export interface AppState {
  files: FileRecord[];
  currentFileId: string | null;
}
