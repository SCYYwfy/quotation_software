import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Button,
  Table,
  Input,
  InputNumber,
  Modal,
  message,
  Tooltip,
  Collapse,
  Tag,
  Select,
  Checkbox,
} from 'antd';
import {
  ArrowLeftOutlined,
  CloseOutlined,
  PlusOutlined,
  DeleteOutlined,
  EditOutlined,
  SaveOutlined,
  ImportOutlined,
} from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { FileRecord, UnitPriceItem, SettlementItem } from '../types';
import {
  getFileById,
  updateUnitPriceList,
  updateSettlementList,
  updateFile,
  getAllFiles,
} from '../utils/storage';
import { v4 as uuidv4 } from 'uuid';

function WorkPage() {
  const { fileId } = useParams<{ fileId: string }>();
  const navigate = useNavigate();
  const [file, setFile] = useState<FileRecord | null>(null);
  const [unitPriceList, setUnitPriceList] = useState<UnitPriceItem[]>([]);
  const [settlementList, setSettlementList] = useState<SettlementItem[]>([]);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [materialModalVisible, setMaterialModalVisible] = useState(false);
  const [currentEditIndex, setCurrentEditIndex] = useState<number | null>(null);

  // 重命名相关状态
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  // 导入单价表相关状态
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [selectedSourceFileId, setSelectedSourceFileId] = useState<string | null>(null);
  const [selectedImportItems, setSelectedImportItems] = useState<string[]>([]);

  // 加载文件数据
  useEffect(() => {
    if (!fileId) return;

    const fileData = getFileById(fileId);
    if (!fileData) {
      message.error('文件不存在');
      navigate('/');
      return;
    }

    setFile(fileData);
    setUnitPriceList(fileData.unitPriceList);
    setSettlementList(fileData.settlementList);
  }, [fileId, navigate]);

  // 计算总金额
  const totalAmount = useMemo(() => {
    return settlementList.reduce((sum, item) => sum + item.price, 0);
  }, [settlementList]);

  // 获取可导入的单价表文件列表（排除当前文件）
  const availableUnitPriceFiles = useMemo(() => {
    return getAllFiles().filter(
      f => f.id !== fileId && f.unitPriceList.length > 0
    );
  }, [fileId, file]);

  // 当前选中源文件的单价表项
  const sourceFileItems = useMemo(() => {
    if (!selectedSourceFileId) return [];
    const sourceFile = getFileById(selectedSourceFileId);
    return sourceFile?.unitPriceList || [];
  }, [selectedSourceFileId]);

  // 添加单价表项
  const handleAddUnitPrice = () => {
    const newItem: UnitPriceItem = {
      id: uuidv4(),
      index: unitPriceList.length + 1,
      material: '',
      specification: '',
      unitPrice: 0,
    };
    setUnitPriceList([...unitPriceList, newItem]);
    setHasUnsavedChanges(true);
  };

  // 更新单价表项
  const handleUpdateUnitPrice = (id: string, field: keyof UnitPriceItem, value: string | number) => {
    setUnitPriceList(prev =>
      prev.map(item =>
        item.id === id ? { ...item, [field]: value } : item
      )
    );
    setHasUnsavedChanges(true);
  };

  // 删除单价表项
  const handleDeleteUnitPrice = (id: string) => {
    setUnitPriceList(prev => prev.filter(item => item.id !== id));
    setHasUnsavedChanges(true);
  };

  // 打开导入单价表弹窗
  const handleOpenImportModal = () => {
    setSelectedSourceFileId(null);
    setSelectedImportItems([]);
    setImportModalVisible(true);
  };

  // 确认导入单价表
  const handleConfirmImport = () => {
    if (!selectedSourceFileId || selectedImportItems.length === 0) {
      message.warning('请选择要导入的材料');
      return;
    }

    const itemsToImport = sourceFileItems.filter(item =>
      selectedImportItems.includes(item.id)
    );

    const newItems: UnitPriceItem[] = itemsToImport.map(item => ({
      ...item,
      id: uuidv4(),
      index: unitPriceList.length + 1,
    }));

    setUnitPriceList(prev => [...prev, ...newItems]);
    setHasUnsavedChanges(true);
    setImportModalVisible(false);
    message.success(`已导入 ${newItems.length} 条材料`);
  };

  // 打开重命名弹窗
  const handleOpenRename = () => {
    if (!file) return;
    setNewFileName(file.name);
    setRenameModalVisible(true);
  };

  // 确认重命名
  const handleConfirmRename = () => {
    if (!fileId || !newFileName.trim()) {
      message.warning('文件名不能为空');
      return;
    }

    const updated = updateFile(fileId, { name: newFileName.trim() });
    if (updated) {
      setFile(updated);
      setRenameModalVisible(false);
      message.success('重命名成功');
    }
  };

  // 添加结算清单项
  const handleAddSettlement = () => {
    const newItem: SettlementItem = {
      id: uuidv4(),
      index: settlementList.length + 1,
      date: new Date().toISOString().split('T')[0],
      content: '',
      material: '',
      specification: '',
      unitPrice: 0,
      quantity: 0,
      price: 0,
      handler: '',
      remark: '',
    };
    setSettlementList([...settlementList, newItem]);
    setHasUnsavedChanges(true);
  };

  // 更新结算清单项
  const handleUpdateSettlement = (id: string, field: keyof SettlementItem, value: string | number) => {
    setSettlementList(prev => {
      const updated = prev.map(item => {
        if (item.id === id) {
          const newItem = { ...item, [field]: value };
          if (field === 'unitPrice' || field === 'quantity') {
            newItem.price = newItem.unitPrice * newItem.quantity;
          }
          return newItem;
        }
        return item;
      });
      return updated;
    });
    setHasUnsavedChanges(true);
  };

  // 删除结算清单项
  const handleDeleteSettlement = (id: string) => {
    setSettlementList(prev => prev.filter(item => item.id !== id));
    setHasUnsavedChanges(true);
  };

  // 打开材料选择弹窗
  const handleOpenMaterialModal = (index: number) => {
    setCurrentEditIndex(index);
    setMaterialModalVisible(true);
  };

  // 选择材料
  const handleSelectMaterial = (unitPriceItem: UnitPriceItem) => {
    if (currentEditIndex === null) return;

    const itemId = settlementList[currentEditIndex].id;
    handleUpdateSettlement(itemId, 'material', unitPriceItem.material);
    handleUpdateSettlement(itemId, 'specification', unitPriceItem.specification);
    handleUpdateSettlement(itemId, 'unitPrice', unitPriceItem.unitPrice);

    setMaterialModalVisible(false);
    setCurrentEditIndex(null);
  };

  // 保存数据
  const handleSave = () => {
    if (!fileId) return;

    updateUnitPriceList(fileId, unitPriceList);
    updateSettlementList(fileId, settlementList);
    setHasUnsavedChanges(false);
    message.success('保存成功');
  };

  // 返回主页
  const handleBack = () => {
    if (hasUnsavedChanges) {
      Modal.confirm({
        title: '未保存的更改',
        content: '有未保存的更改，是否保存后离开？',
        okText: '保存并离开',
        cancelText: '不保存',
        onOk: () => {
          handleSave();
          navigate('/');
        },
        onCancel: () => {
          navigate('/');
        },
      });
    } else {
      navigate('/');
    }
  };

  // 关闭按钮
  const handleClose = () => {
    if (hasUnsavedChanges) {
      Modal.confirm({
        title: '未保存的更改',
        content: '有未保存的更改，是否保存？',
        okText: '保存',
        cancelText: '不保存',
        onOk: () => {
          handleSave();
          navigate('/');
        },
        onCancel: () => {
          navigate('/');
        },
      });
    } else {
      navigate('/');
    }
  };

  // 单价表列定义
  const unitPriceColumns: ColumnsType<UnitPriceItem> = [
    {
      title: '序号',
      dataIndex: 'index',
      width: 60,
      render: (_: unknown, __: unknown, index: number) => index + 1,
    },
    {
      title: '材料',
      dataIndex: 'material',
      width: 150,
      render: (text: string, record: UnitPriceItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateUnitPrice(record.id, 'material', e.target.value)}
          placeholder="输入材料名称"
        />
      ),
    },
    {
      title: '规格尺寸',
      dataIndex: 'specification',
      width: 150,
      render: (text: string, record: UnitPriceItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateUnitPrice(record.id, 'specification', e.target.value)}
          placeholder="输入规格"
        />
      ),
    },
    {
      title: '单价',
      dataIndex: 'unitPrice',
      width: 120,
      render: (value: number, record: UnitPriceItem) => (
        <InputNumber
          value={value}
          onChange={(val) => handleUpdateUnitPrice(record.id, 'unitPrice', val || 0)}
          min={0}
          precision={0}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '操作',
      width: 80,
      render: (_: unknown, record: UnitPriceItem) => (
        <Button
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteUnitPrice(record.id)}
        />
      ),
    },
  ];

  // 结算清单列定义
  const settlementColumns: ColumnsType<SettlementItem> = [
    {
      title: '序号',
      dataIndex: 'index',
      width: 60,
      fixed: 'left',
      render: (_: unknown, __: unknown, index: number) => index + 1,
    },
    {
      title: '日期',
      dataIndex: 'date',
      width: 120,
      render: (text: string, record: SettlementItem) => (
        <Input
          type="date"
          value={text}
          onChange={(e) => handleUpdateSettlement(record.id, 'date', e.target.value)}
        />
      ),
    },
    {
      title: '内容',
      dataIndex: 'content',
      width: 150,
      render: (text: string, record: SettlementItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateSettlement(record.id, 'content', e.target.value)}
          placeholder="输入内容"
        />
      ),
    },
    {
      title: '材料',
      dataIndex: 'material',
      width: 180,
      render: (text: string, record: SettlementItem, index: number) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateSettlement(record.id, 'material', e.target.value)}
          placeholder="输入或选择材料"
          suffix={
            <Tooltip title="从单价表选择">
              <EditOutlined
                className="text-blue-400 cursor-pointer hover:text-blue-600"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenMaterialModal(index);
                }}
              />
            </Tooltip>
          }
        />
      ),
    },
    {
      title: '规格尺寸',
      dataIndex: 'specification',
      width: 120,
      render: (text: string, record: SettlementItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateSettlement(record.id, 'specification', e.target.value)}
          placeholder="输入规格"
        />
      ),
    },
    {
      title: '单价',
      dataIndex: 'unitPrice',
      width: 100,
      render: (value: number, record: SettlementItem) => (
        <InputNumber
          value={value}
          onChange={(val) => handleUpdateSettlement(record.id, 'unitPrice', val || 0)}
          min={0}
          precision={0}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '数量',
      dataIndex: 'quantity',
      width: 100,
      render: (value: number, record: SettlementItem) => (
        <InputNumber
          value={value}
          onChange={(val) => handleUpdateSettlement(record.id, 'quantity', val || 0)}
          min={0}
          precision={0}
          style={{ width: '100%' }}
        />
      ),
    },
    {
      title: '价格',
      dataIndex: 'price',
      width: 120,
      render: (value: number) => (
        <span className="font-semibold text-blue-600">
          ¥{Math.round(value)}
        </span>
      ),
    },
    {
      title: '经办人',
      dataIndex: 'handler',
      width: 120,
      render: (text: string, record: SettlementItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateSettlement(record.id, 'handler', e.target.value)}
          placeholder="输入经办人"
        />
      ),
    },
    {
      title: '备注',
      dataIndex: 'remark',
      width: 150,
      render: (text: string, record: SettlementItem) => (
        <Input
          value={text}
          onChange={(e) => handleUpdateSettlement(record.id, 'remark', e.target.value)}
          placeholder="输入备注"
        />
      ),
    },
    {
      title: '操作',
      width: 80,
      fixed: 'right',
      render: (_: unknown, record: SettlementItem) => (
        <Button
          type="link"
          danger
          icon={<DeleteOutlined />}
          onClick={() => handleDeleteSettlement(record.id)}
        />
      ),
    },
  ];

  // 导入弹窗表格列
  const importColumns: ColumnsType<UnitPriceItem> = [
    {
      title: '',
      width: 40,
      render: (_: unknown, record: UnitPriceItem) => (
        <Checkbox
          checked={selectedImportItems.includes(record.id)}
          onChange={(e) => {
            if (e.target.checked) {
              setSelectedImportItems(prev => [...prev, record.id]);
            } else {
              setSelectedImportItems(prev => prev.filter(id => id !== record.id));
            }
          }}
        />
      ),
    },
    {
      title: '序号',
      width: 60,
      render: (_: unknown, __: unknown, index: number) => index + 1,
    },
    {
      title: '材料',
      dataIndex: 'material',
    },
    {
      title: '规格尺寸',
      dataIndex: 'specification',
    },
    {
      title: '单价',
      dataIndex: 'unitPrice',
      render: (value: number) => `¥${Math.round(value)}`,
    },
  ];

  if (!file) {
    return <div className="flex items-center justify-center h-screen">加载中...</div>;
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* 顶部栏 */}
      <div className="bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button
            icon={<ArrowLeftOutlined />}
            onClick={handleBack}
          >
            返回
          </Button>
          <Tooltip title="点击重命名">
            <div
              className="text-lg font-semibold cursor-pointer hover:text-blue-500 transition-colors flex items-center gap-1"
              onClick={handleOpenRename}
            >
              {file.name}
              {file.type === 'settlement' ? '_结算清单' : '_单价表'}
              <EditOutlined className="text-sm text-gray-400" />
            </div>
          </Tooltip>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-lg font-semibold">
            总计：<span className="text-blue-600">¥{Math.round(totalAmount)}</span>
          </div>
          <Button
            type="primary"
            icon={<SaveOutlined />}
            onClick={handleSave}
            disabled={!hasUnsavedChanges}
          >
            保存
          </Button>
          <Button
            icon={<CloseOutlined />}
            onClick={handleClose}
          >
            关闭
          </Button>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧单价表面板 */}
        <div className="w-96 bg-white border-r border-gray-200 flex flex-col">
          <Collapse
            defaultActiveKey={['1']}
            className="h-full"
            items={[
              {
                key: '1',
                label: '单价表',
                children: (
                  <div className="h-full flex flex-col">
                    <div className="mb-3 flex gap-2">
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={handleAddUnitPrice}
                        className="flex-1"
                      >
                        添加材料
                      </Button>
                      <Button
                        icon={<ImportOutlined />}
                        onClick={handleOpenImportModal}
                      >
                        导入
                      </Button>
                    </div>
                    <div className="flex-1 overflow-auto">
                      <Table
                        columns={unitPriceColumns}
                        dataSource={unitPriceList}
                        rowKey="id"
                        pagination={false}
                        size="small"
                        scroll={{ y: 'calc(100vh - 300px)' }}
                      />
                    </div>
                  </div>
                ),
              },
            ]}
          />
        </div>

        {/* 右侧结算清单表格 */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="p-4 bg-white border-b border-gray-200">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-semibold">结算清单</h3>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={handleAddSettlement}
              >
                添加记录
              </Button>
            </div>
          </div>
          <div className="flex-1 overflow-auto p-4">
            <Table
              columns={settlementColumns}
              dataSource={settlementList}
              rowKey="id"
              pagination={false}
              size="small"
              scroll={{ x: 1400, y: 'calc(100vh - 280px)' }}
              summary={() => (
                <Table.Summary fixed>
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={7}>
                      <strong>总计</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1}>
                      <strong className="text-blue-600 text-lg">
                        ¥{Math.round(totalAmount)}
                      </strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} colSpan={3} />
                  </Table.Summary.Row>
                </Table.Summary>
              )}
            />
          </div>
        </div>
      </div>

      {/* 底部标签栏 */}
      <div className="bg-white border-t border-gray-200 px-6 py-2 flex gap-2">
        <Tag
          color={file.type === 'unitPrice' ? 'blue' : 'default'}
          className="cursor-pointer"
        >
          单价表
        </Tag>
        <Tag
          color={file.type === 'settlement' ? 'blue' : 'default'}
          className="cursor-pointer"
        >
          结算清单
        </Tag>
      </div>

      {/* 材料选择弹窗 */}
      <Modal
        title="选择材料"
        open={materialModalVisible}
        onCancel={() => {
          setMaterialModalVisible(false);
          setCurrentEditIndex(null);
        }}
        footer={null}
        width={800}
      >
        <Table
          columns={[
            {
              title: '序号',
              width: 60,
              render: (_: unknown, __: unknown, index: number) => index + 1,
            },
            {
              title: '材料',
              dataIndex: 'material',
            },
            {
              title: '规格尺寸',
              dataIndex: 'specification',
            },
            {
              title: '单价',
              dataIndex: 'unitPrice',
              render: (value: number) => `¥${value.toFixed(2)}`,
            },
            {
              title: '操作',
              width: 100,
              render: (_: unknown, record: UnitPriceItem) => (
                <Button
                  type="primary"
                  size="small"
                  onClick={() => handleSelectMaterial(record)}
                >
                  选择
                </Button>
              ),
            },
          ]}
          dataSource={unitPriceList}
          rowKey="id"
          pagination={false}
          size="small"
        />
      </Modal>

      {/* 重命名弹窗 */}
      <Modal
        title="重命名文件"
        open={renameModalVisible}
        onOk={handleConfirmRename}
        onCancel={() => setRenameModalVisible(false)}
        okText="确认"
        cancelText="取消"
      >
        <div className="py-2">
          <label className="block text-sm text-gray-600 mb-2">文件名</label>
          <Input
            value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            placeholder="输入新文件名"
            onPressEnter={handleConfirmRename}
            autoFocus
          />
        </div>
      </Modal>

      {/* 导入单价表弹窗 */}
      <Modal
        title="从已有单价表导入"
        open={importModalVisible}
        onOk={handleConfirmImport}
        onCancel={() => setImportModalVisible(false)}
        okText={`导入${selectedImportItems.length > 0 ? ` (${selectedImportItems.length})` : ''}`}
        cancelText="取消"
        width={700}
        okButtonProps={{ disabled: selectedImportItems.length === 0 }}
      >
        <div className="mb-4">
          <label className="block text-sm text-gray-600 mb-2">选择源文件</label>
          <Select
            placeholder="请选择要导入的单价表文件"
            value={selectedSourceFileId}
            onChange={(val: string) => {
              setSelectedSourceFileId(val);
              setSelectedImportItems([]);
            }}
            className="w-full"
            options={availableUnitPriceFiles.map(f => ({
              label: `${f.name} (${f.unitPriceList.length} 条材料)`,
              value: f.id,
            }))}
          />
        </div>
        {selectedSourceFileId && (
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">选择要导入的材料</span>
              <Button
                type="link"
                size="small"
                onClick={() => {
                  if (selectedImportItems.length === sourceFileItems.length) {
                    setSelectedImportItems([]);
                  } else {
                    setSelectedImportItems(sourceFileItems.map(item => item.id));
                  }
                }}
              >
                {selectedImportItems.length === sourceFileItems.length ? '取消全选' : '全选'}
              </Button>
            </div>
            <Table
              columns={importColumns}
              dataSource={sourceFileItems}
              rowKey="id"
              pagination={false}
              size="small"
              scroll={{ y: 300 }}
            />
          </div>
        )}
        {availableUnitPriceFiles.length === 0 && (
          <div className="text-center text-gray-400 py-8">
            暂无可导入的单价表文件
          </div>
        )}
      </Modal>
    </div>
  );
}

export default WorkPage;
