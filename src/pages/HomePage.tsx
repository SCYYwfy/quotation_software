import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Input,
  Button,
  Dropdown,
  Modal,
  message,
  Tabs,
  Empty,
  Spin,
} from 'antd';
import {
  SearchOutlined,
  CloseOutlined,
  PlusOutlined,
  ImportOutlined,
  FileTextOutlined,
  DeleteOutlined,
  FolderOpenOutlined,
  EditOutlined,
} from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { FileRecord, FileType } from '../types';
import {
  getAllFiles,
  searchFiles,
  createFile,
  deleteFile,
  renameFile,
  formatDate,
} from '../utils/storage';

function HomePage() {
  const navigate = useNavigate();
  const [files, setFiles] = useState<FileRecord[]>([]);
  const [filteredFiles, setFilteredFiles] = useState<FileRecord[]>([]);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [activeTab, setActiveTab] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [contextMenu, setContextMenu] = useState<{
    visible: boolean;
    x: number;
    y: number;
    fileId: string | null;
  }>({
    visible: false,
    x: 0,
    y: 0,
    fileId: null,
  });

  // 重命名相关状态
  const [renameModalVisible, setRenameModalVisible] = useState(false);
  const [renameFileId, setRenameFileId] = useState<string | null>(null);
  const [newFileName, setNewFileName] = useState('');

  // 加载文件列表
  const loadFiles = useCallback(() => {
    setLoading(true);
    const allFiles = getAllFiles();
    setFiles(allFiles);
    setFilteredFiles(allFiles);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadFiles();
  }, [loadFiles]);

  // 搜索过滤
  useEffect(() => {
    if (!searchKeyword.trim()) {
      setFilteredFiles(files);
      return;
    }

    const filtered = searchFiles(searchKeyword);
    if (activeTab === 'all') {
      setFilteredFiles(filtered);
    } else {
      setFilteredFiles(filtered.filter(f => f.type === activeTab));
    }
  }, [searchKeyword, files, activeTab]);

  // 新建文件
  const handleCreateFile = (type: FileType) => {
    const typeName = type === 'settlement' ? '结算清单' : '单价表';
    const fileName = `${typeName}_${new Date().getTime()}`;
    const newFile = createFile(fileName, type);
    message.success(`已创建${typeName}`);
    navigate(`/work/${newFile.id}`);
  };

  // 导入文件（模拟）
  const handleImportFile = (type: FileType) => {
    const typeName = type === 'settlement' ? '结算清单' : '单价表';
    const fileName = `导入的${typeName}_${new Date().getTime()}`;
    const newFile = createFile(fileName, type);
    message.success(`已导入${typeName}`);
    navigate(`/work/${newFile.id}`);
  };

  // 双击打开文件
  const handleDoubleClick = (fileId: string) => {
    navigate(`/work/${fileId}`);
  };

  // 右键菜单
  const handleContextMenu = (e: React.MouseEvent, fileId: string) => {
    e.preventDefault();
    setContextMenu({
      visible: true,
      x: e.clientX,
      y: e.clientY,
      fileId,
    });
  };

  // 关闭右键菜单
  const closeContextMenu = () => {
    setContextMenu({ ...contextMenu, visible: false });
  };

  // 删除文件
  const handleDeleteFile = () => {
    if (!contextMenu.fileId) return;

    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个文件吗？此操作不可恢复。',
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: () => {
        deleteFile(contextMenu.fileId!);
        message.success('文件已删除');
        loadFiles();
        closeContextMenu();
      },
    });
  };

  // 打开文件位置（模拟）
  const handleOpenLocation = () => {
    message.info('文件位置：本地存储');
    closeContextMenu();
  };

  // 打开重命名弹窗
  const handleOpenRename = () => {
    if (!contextMenu.fileId) return;
    const targetFile = files.find(f => f.id === contextMenu.fileId);
    if (!targetFile) return;

    setRenameFileId(contextMenu.fileId);
    setNewFileName(targetFile.name);
    setRenameModalVisible(true);
    closeContextMenu();
  };

  // 确认重命名
  const handleConfirmRename = () => {
    if (!renameFileId || !newFileName.trim()) {
      message.warning('文件名不能为空');
      return;
    }

    const updated = renameFile(renameFileId, newFileName.trim());
    if (updated) {
      setRenameModalVisible(false);
      setRenameFileId(null);
      setNewFileName('');
      message.success('重命名成功');
      loadFiles();
    }
  };

  // 新建文件下拉菜单
  const createMenuItems: MenuProps['items'] = [
    {
      key: 'settlement',
      label: '结算清单',
      icon: <FileTextOutlined />,
      onClick: () => handleCreateFile('settlement'),
    },
    {
      key: 'unitPrice',
      label: '单价表',
      icon: <FileTextOutlined />,
      onClick: () => handleCreateFile('unitPrice'),
    },
  ];

  // 导入文件下拉菜单
  const importMenuItems: MenuProps['items'] = [
    {
      key: 'settlement',
      label: '结算清单',
      icon: <ImportOutlined />,
      onClick: () => handleImportFile('settlement'),
    },
    {
      key: 'unitPrice',
      label: '单价表',
      icon: <ImportOutlined />,
      onClick: () => handleImportFile('unitPrice'),
    },
  ];

  // 按类型分组文件
  const settlementFiles = filteredFiles.filter(f => f.type === 'settlement');
  const unitPriceFiles = filteredFiles.filter(f => f.type === 'unitPrice');

  // 渲染文件列表
  const renderFileList = (fileList: FileRecord[]) => {
    if (fileList.length === 0) {
      return <Empty description="暂无文件" />;
    }

    return (
      <div className="space-y-2">
        {fileList.map(file => (
          <div
            key={file.id}
            className="p-4 bg-white rounded-lg border border-gray-200 hover:border-blue-400 hover:shadow-md transition-all cursor-pointer"
            onDoubleClick={() => handleDoubleClick(file.id)}
            onContextMenu={(e) => handleContextMenu(e, file.id)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <FileTextOutlined className="text-2xl text-blue-500" />
                <div>
                  <div className="font-medium text-gray-800">
                    {file.name}
                    {file.type === 'settlement' ? '_结算清单.xlsx' : '_单价表.xlsx'}
                  </div>
                  <div className="text-sm text-gray-500 mt-1">
                    最近编辑：{formatDate(file.updatedAt)}
                  </div>
                </div>
              </div>
              <div className="text-xs text-gray-400">
                {file.type === 'settlement' ? '结算清单' : '单价表'}
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50">
      {/* 顶部搜索栏 */}
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center gap-4">
          <Input
            placeholder="搜索文件..."
            prefix={<SearchOutlined className="text-gray-400" />}
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            className="flex-1"
            size="large"
            allowClear
          />
          <Button
            icon={<CloseOutlined />}
            size="large"
            onClick={() => navigate('/')}
          >
            关闭
          </Button>
        </div>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧菜单栏 */}
        <div className="w-64 bg-white border-r border-gray-200 p-4">
          <div className="space-y-2">
            <Dropdown menu={{ items: createMenuItems }} trigger={['click']}>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                block
                size="large"
              >
                新建文件
              </Button>
            </Dropdown>
            <Dropdown menu={{ items: importMenuItems }} trigger={['click']}>
              <Button
                icon={<ImportOutlined />}
                block
                size="large"
              >
                导入文件
              </Button>
            </Dropdown>
          </div>
        </div>

        {/* 右侧历史记录 */}
        <div className="flex-1 p-6 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Spin size="large" />
            </div>
          ) : (
            <Tabs
              activeKey={activeTab}
              onChange={setActiveTab}
              className="h-full"
              items={[
                {
                  key: 'all',
                  label: '全部',
                  children: (
                    <div className="space-y-6">
                      {settlementFiles.length > 0 && (
                        <div>
                          <h3 className="text-lg font-semibold mb-3 text-gray-700">
                            结算清单
                          </h3>
                          {renderFileList(settlementFiles)}
                        </div>
                      )}
                      {unitPriceFiles.length > 0 && (
                        <div>
                          <h3 className="text-lg font-semibold mb-3 text-gray-700">
                            单价表
                          </h3>
                          {renderFileList(unitPriceFiles)}
                        </div>
                      )}
                      {settlementFiles.length === 0 && unitPriceFiles.length === 0 && (
                        <Empty description="暂无文件" />
                      )}
                    </div>
                  ),
                },
                {
                  key: 'settlement',
                  label: '结算清单',
                  children: renderFileList(settlementFiles),
                },
                {
                  key: 'unitPrice',
                  label: '单价表',
                  children: renderFileList(unitPriceFiles),
                },
              ]}
            />
          )}
        </div>
      </div>

      {/* 右键菜单 */}
      {contextMenu.visible && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={closeContextMenu}
          />
          <div
            className="context-menu z-50"
            style={{
              left: contextMenu.x,
              top: contextMenu.y,
            }}
          >
            <div
              className="context-menu-item flex items-center gap-2"
              onClick={handleOpenLocation}
            >
              <FolderOpenOutlined />
              <span>打开文件所在文件夹</span>
            </div>
            <div
              className="context-menu-item flex items-center gap-2"
              onClick={handleOpenRename}
            >
              <EditOutlined />
              <span>重命名</span>
            </div>
            <div
              className="context-menu-item flex items-center gap-2 text-red-500"
              onClick={handleDeleteFile}
            >
              <DeleteOutlined />
              <span>删除</span>
            </div>
          </div>
        </>
      )}

      {/* 重命名弹窗 */}
      <Modal
        title="重命名文件"
        open={renameModalVisible}
        onOk={handleConfirmRename}
        onCancel={() => {
          setRenameModalVisible(false);
          setRenameFileId(null);
          setNewFileName('');
        }}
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
    </div>
  );
}

export default HomePage;
