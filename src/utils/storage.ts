import { v4 as uuidv4 } from 'uuid';
import type { FileRecord, FileType, UnitPriceItem, SettlementItem } from '../types';

const STORAGE_KEY = 'quotation_management_files';

// 获取所有文件
export const getAllFiles = (): FileRecord[] => {
  const data = localStorage.getItem(STORAGE_KEY);
  return data ? JSON.parse(data) : [];
};

// 保存所有文件
export const saveAllFiles = (files: FileRecord[]): void => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(files));
};

// 获取单个文件
export const getFileById = (id: string): FileRecord | null => {
  const files = getAllFiles();
  return files.find(f => f.id === id) || null;
};

// 创建新文件
export const createFile = (name: string, type: FileType): FileRecord => {
  const now = new Date().toISOString();
  const newFile: FileRecord = {
    id: uuidv4(),
    name,
    type,
    createdAt: now,
    updatedAt: now,
    unitPriceList: [],
    settlementList: [],
  };
  
  const files = getAllFiles();
  files.unshift(newFile);
  saveAllFiles(files);
  
  return newFile;
};

// 更新文件
export const updateFile = (id: string, updates: Partial<FileRecord>): FileRecord | null => {
  const files = getAllFiles();
  const index = files.findIndex(f => f.id === id);
  
  if (index === -1) return null;
  
  files[index] = {
    ...files[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };
  
  saveAllFiles(files);
  return files[index];
};

// 删除文件
export const deleteFile = (id: string): boolean => {
  const files = getAllFiles();
  const filtered = files.filter(f => f.id !== id);
  
  if (filtered.length === files.length) return false;
  
  saveAllFiles(filtered);
  return true;
};

// 更新单价表
export const updateUnitPriceList = (fileId: string, items: UnitPriceItem[]): void => {
  updateFile(fileId, { unitPriceList: items });
};

// 更新结算清单
export const updateSettlementList = (fileId: string, items: SettlementItem[]): void => {
  updateFile(fileId, { settlementList: items });
};

// 按类型过滤文件
export const getFilesByType = (type: FileType): FileRecord[] => {
  return getAllFiles().filter(f => f.type === type);
};

// 搜索文件
export const searchFiles = (keyword: string): FileRecord[] => {
  const files = getAllFiles();
  if (!keyword.trim()) return files;
  
  const lowerKeyword = keyword.toLowerCase();
  return files.filter(f => f.name.toLowerCase().includes(lowerKeyword));
};

// 重命名文件
export const renameFile = (id: string, newName: string): FileRecord | null => {
  return updateFile(id, { name: newName });
};

// 格式化日期
export const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return `${date.getFullYear()}.${date.getMonth() + 1}.${date.getDate()}`;
};
