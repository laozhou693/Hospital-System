import React, { useState, useEffect } from 'react'
import { Table, Tag, Button, Modal, Form, Input, Select, Space, message, Card, Row, Col, Statistic, Tabs, Avatar } from 'antd'
import { CheckOutlined, CloseOutlined, EyeOutlined, UserOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined, FilterOutlined, AuditOutlined } from '@ant-design/icons'
import api from '../../lib/api'
import { logAudit } from '../../lib/audit'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const { TextArea } = Input
const { Option } = Select

interface User {
  id: string
  name: string
  phone: string
  role: 'patient' | 'doctor' | 'pharmacist' | 'admin'
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  updated_at: string
  rejection_reason?: string
  approval_notes?: string
  specialization?: string
  license_number?: string
  department?: string
  age?: number
  gender?: string
}

const UserReview: React.FC = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [activeTab, setActiveTab] = useState<'all' | User['status']>('pending')
  const [form] = Form.useForm()
  const [searchText, setSearchText] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'doctor' | 'pharmacist'>('all')
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([])
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)
  const [total, setTotal] = useState(0)

  const fetchUsers = async () => {
    setLoading(true)
    try {
      const params: any = {
        page,
        pageSize,
      }
      if (activeTab !== 'all') params.status = activeTab
      if (roleFilter !== 'all') params.role = roleFilter
      const res = await api.get('/api/admin/reviews/items', { params })
      const items = Array.isArray(res.data?.items) ? res.data.items : []
      setTotal(Number(res.data?.total || items.length || 0))
      const mapped: User[] = items.map((u: any): User => ({
        id: String(u.id),
        name: String(u.name || '未命名'),
        phone: String(u.phone || ''),
        role: (u.role || 'doctor') as User['role'],
        status: (u.status || 'pending') as User['status'],
        created_at: String(u.submittedAt || ''),
        updated_at: String(u.updatedAt || u.submittedAt || ''),
        specialization: u.payload?.specialization,
        license_number: u.payload?.license_number,
        department: u.payload?.department,
      }))
      const filtered = mapped.filter((u) => (
        (searchText ? (u.name?.toLowerCase().includes(searchText.toLowerCase()) || u.phone?.includes(searchText)) : true)
      ))
      setUsers(filtered)
    } catch (error) {
      setUsers([])
      setTotal(0)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [activeTab, roleFilter, page, pageSize, searchText])

  const handleViewDetails = (user: User) => {
    setSelectedUser(user)
    form.setFieldsValue({
      status: user.status,
      approval_notes: user.approval_notes || '',
      rejection_reason: user.rejection_reason || ''
    })
    setModalVisible(true)
  }

  const handleApprove = async (userId: string) => {
    try {
      await api.post(`/api/admin/reviews/${userId}/approve`, { notes: '' })
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'approved' } : u))
      if (selectedUser?.id === userId) setSelectedUser({ ...selectedUser, status: 'approved' })
      try { await logAudit('approve', 'review', { id: userId }) } catch {}
      message.success('审核已通过，该账号已激活')
    } catch (e: any) {
      message.error(e?.message || '审核通过失败')
    }
  }

  const handleReject = async (userId: string, reason: string) => {
    try {
      await api.post(`/api/admin/reviews/${userId}/reject`, { reason })
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: 'rejected', rejection_reason: reason } : u))
      if (selectedUser?.id === userId) setSelectedUser({ ...selectedUser, status: 'rejected', rejection_reason: reason })
      try { await logAudit('reject', 'review', { id: userId, reason }) } catch {}
      message.success('已拒绝该用户申请')
    } catch (e: any) {
      message.error(e?.message || '拒绝失败')
    }
  }

  const handleBatchApprove = async () => {
    if (selectedRowKeys.length === 0) return
    try {
      const res = await api.post('/api/admin/reviews/batch', { action: 'approve', ids: selectedRowKeys })
      const successIds: string[] = Array.isArray(res.data?.success) ? res.data.success : selectedRowKeys as string[]
      const failed = Array.isArray(res.data?.failed) ? res.data.failed : []
      setUsers(prev => prev.map(u => successIds.includes(u.id) ? { ...u, status: 'approved' } : u))
      setSelectedRowKeys([])
      if (failed.length) message.warning(`部分失败：${failed.length}`)
      else message.success('批量通过成功')
    } catch (e: any) {
      message.error(e?.message || '批量通过失败')
    }
  }

  const handleBatchReject = () => {
    if (selectedRowKeys.length === 0) return
    let reason = ''
    Modal.confirm({
      title: '批量拒绝',
      content: (
        <Input placeholder="请输入拒绝原因" onChange={(e) => { reason = e.target.value }} className="mt-3 rounded-lg" />
      ),
      okButtonProps: { className: 'bg-rose-600 hover:bg-rose-700 border-none' },
      onOk: async () => {
        if (!reason) { message.error('请输入拒绝原因'); return }
        try {
          const res = await api.post('/api/admin/reviews/batch', { action: 'reject', ids: selectedRowKeys, reason })
          const successIds: string[] = Array.isArray(res.data?.success) ? res.data.success : selectedRowKeys as string[]
          const failed = Array.isArray(res.data?.failed) ? res.data.failed : []
          setUsers(prev => prev.map(u => successIds.includes(u.id) ? { ...u, status: 'rejected', rejection_reason: reason } : u))
          setSelectedRowKeys([])
          if (failed.length) message.warning(`部分失败：${failed.length}`)
          else message.success('批量拒绝成功')
        } catch (e: any) {
          message.error(e?.message || '批量拒绝失败')
        }
      }
    })
  }

  const handleSubmitReview = async (values: any) => {
    if (!selectedUser) return

    try {
      if (values.status === 'rejected' && !values.rejection_reason) {
        message.error('请输入拒绝原因')
        return
      }
      if (values.status === 'approved') {
        await handleApprove(selectedUser.id)
      } else if (values.status === 'rejected') {
        await handleReject(selectedUser.id, values.rejection_reason || '')
      }
      setModalVisible(false)
    } catch (error) {
      console.error('更新用户状态失败:', error)
      message.error('更新用户状态失败')
    }
  }

  const getRoleDisplayName = (role: string) => {
    switch (role) {
      case 'admin': return '管理员'
      case 'doctor': return '医师 / 医生'
      case 'patient': return '注册患者'
      case 'pharmacist': return '药房人员'
      default: return role
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'orange'
      case 'approved': return 'green'
      case 'rejected': return 'red'
      default: return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return '待审核'
      case 'approved': return '已通过'
      case 'rejected': return '已拒绝'
      default: return status
    }
  }

  const filteredUsers = users

  const stats = {
    total: users.length,
    pending: users.filter(u => u.status === 'pending').length,
    approved: users.filter(u => u.status === 'approved').length,
    rejected: users.filter(u => u.status === 'rejected').length
  }

  const columns = [
    {
      title: '申请人信息',
      key: 'user',
      render: (record: User) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="bg-teal-50 text-teal-800 font-semibold" size="default">
            {record.name.substring(0, 1)}
          </Avatar>
          <div>
            <div className="font-semibold text-teal-950 text-sm">{record.name}</div>
            <div className="text-gray-400 text-xs font-mono mt-0.5">{record.phone}</div>
          </div>
        </div>
      )
    },
    {
      title: '申请角色',
      dataIndex: 'role',
      key: 'role',
      render: (role: string) => {
        let color = 'default'
        if (role === 'doctor') color = 'teal'
        else if (role === 'pharmacist') color = 'indigo'
        else if (role === 'admin') color = 'purple'
        else color = 'cyan'
        return <Tag color={color} className="rounded-full px-2 py-0.5 text-xs font-medium">{getRoleDisplayName(role)}</Tag>
      }
    },
    {
      title: '当前状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} className="rounded-full px-2.5 py-0.5 text-xs font-medium">{getStatusText(status)}</Tag>
      )
    },
    {
      title: '申请时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text: string) => (
        <span className="text-gray-400 text-xs">{dayjs(text).format('YYYY-MM-DD HH:mm')}</span>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (record: User) => (
        <Space size="middle">
          <Button
            type="text"
            className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 flex items-center gap-1 font-medium text-xs rounded-lg"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetails(record)}
          >
            资质审核
          </Button>
          {record.status === 'pending' && (
            <>
              <Button
                type="text"
                size="small"
                icon={<CheckOutlined />}
                className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg text-xs font-semibold"
                onClick={() => handleApprove(record.id)}
              >
                通过
              </Button>
              <Button
                type="text"
                danger
                size="small"
                icon={<CloseOutlined />}
                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs font-semibold"
                onClick={() => {
                  Modal.confirm({
                    title: '拒绝注册申请',
                    content: '确认驳回此员工账号激活申请吗？',
                    okButtonProps: { className: 'bg-rose-650 hover:bg-rose-700 border-none' },
                    onOk: () => handleReject(record.id, '不符合执业资质要求')
                  })
                }}
              >
                驳回
              </Button>
            </>
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-1 flex items-center gap-2">
          <AuditOutlined className="text-teal-600" /> 用户注册与资质审核
        </h1>
        <p className="text-gray-500 text-sm">为新入驻系统的医生与药房工作人员审核执业执照或登记信息，决定是否批准入驻以开通账号。</p>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm">
            <Statistic
              title={<span className="text-gray-500 font-medium">总申请书</span>}
              value={stats.total}
              prefix={<UserOutlined className="text-teal-600 mr-1" />}
              valueStyle={{ color: '#0d9488', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm">
            <Statistic
              title={<span className="text-gray-500 font-medium">待审核申请</span>}
              value={stats.pending}
              valueStyle={{ color: '#d97706', fontWeight: 700 }}
              prefix={<ClockCircleOutlined className="text-amber-600 mr-1" />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm">
            <Statistic
              title={<span className="text-gray-500 font-medium">已激活账号</span>}
              value={stats.approved}
              valueStyle={{ color: '#059669', fontWeight: 700 }}
              prefix={<CheckCircleOutlined className="text-emerald-600 mr-1" />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm">
            <Statistic
              title={<span className="text-gray-500 font-medium">已驳回申请</span>}
              value={stats.rejected}
              valueStyle={{ color: '#e11d48', fontWeight: 700 }}
              prefix={<CloseCircleOutlined className="text-rose-600 mr-1" />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filter Options */}
      <Card className="shadow-sm border border-gray-100 rounded-xl glass-card">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={8}>
            <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><FilterOutlined /> 审核状态</div>
            <Select
              value={activeTab}
              onChange={(v) => setActiveTab(v as 'all' | User['status'])}
              style={{ width: '100%' }}
              className="rounded-lg"
            >
              <Option value="all">显示全部申请</Option>
              <Option value="pending">待审核申请</Option>
              <Option value="approved">审核已通过</Option>
              <Option value="rejected">已拒绝/已驳回</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8}>
            <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><FilterOutlined /> 申请角色</div>
            <Select
              value={roleFilter}
              onChange={(v) => setRoleFilter(v as 'all' | 'doctor' | 'pharmacist')}
              style={{ width: '100%' }}
              className="rounded-lg"
            >
              <Option value="all">全部角色</Option>
              <Option value="doctor">医生资质</Option>
              <Option value="pharmacist">药房工作人员</Option>
            </Select>
          </Col>
          <Col xs={24} sm={8}>
            <div className="text-xs text-gray-400 mb-1 flex items-center gap-1">搜索申请人</div>
            <Input
              placeholder="请输入申请人姓名或手机号"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              className="rounded-lg"
            />
          </Col>
        </Row>
      </Card>

      {/* Table Card */}
      <Card 
        className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card"
        extra={
          <Space>
            <Button 
              disabled={selectedRowKeys.length === 0} 
              onClick={handleBatchApprove} 
              type="primary"
              className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg text-xs"
            >
              批量通过
            </Button>
            <Button 
              disabled={selectedRowKeys.length === 0} 
              onClick={handleBatchReject} 
              danger
              type="primary"
              className="bg-rose-600 hover:bg-rose-700 border-none rounded-lg text-xs"
            >
              批量驳回
            </Button>
          </Space>
        }
      >
        <Table
          columns={columns}
          dataSource={filteredUsers}
          loading={loading}
          rowKey="id"
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            pageSizeOptions: ['10','20','50','100'],
            showTotal: (t) => `共 ${t} 份申请记录`,
            onChange: (p, ps) => { setPage(p); setPageSize(ps) }
          }}
          rowSelection={{
            selectedRowKeys,
            onChange: (keys) => setSelectedRowKeys(keys)
          }}
          locale={{ emptyText: '暂无符合条件的成员申请' }}
        />
      </Card>

      {/* Details/Audit form modal */}
      <Modal
        title={null}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={[
          <Button key="cancel" className="rounded-lg" onClick={() => setModalVisible(false)}>
            关闭详情
          </Button>
        ]}
        width={620}
        centered
        bodyStyle={{ padding: '24px' }}
      >
        {selectedUser && (
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmitReview}
            className="space-y-4"
          >
            <div className="pb-3 border-b border-gray-100 flex items-center gap-2">
              <AuditOutlined className="text-teal-600 text-lg" />
              <h3 className="text-base font-bold text-gray-800 m-0">执业人员入驻资质审核</h3>
            </div>

            <div className="p-4 bg-teal-50/20 rounded-xl border border-teal-500/5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-gray-600">
              <div>
                <span className="text-gray-400 block text-xs">申请姓名</span>
                <span className="font-semibold text-teal-950">{selectedUser.name}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-xs">联系电话</span>
                <span className="font-semibold font-mono text-teal-950">{selectedUser.phone}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-xs">申请岗位</span>
                <Tag color="blue" className="m-0 rounded">{getRoleDisplayName(selectedUser.role)}</Tag>
              </div>
              <div>
                <span className="text-gray-400 block text-xs">当前状态</span>
                <Tag color={getStatusColor(selectedUser.status)} className="m-0 rounded-full px-2 text-xs">
                  {getStatusText(selectedUser.status)}
                </Tag>
              </div>
              {selectedUser.created_at && (
                <div className="col-span-2">
                  <span className="text-gray-400 block text-xs">提交申请时间</span>
                  <span className="font-semibold text-gray-800">{dayjs(selectedUser.created_at).format('YYYY-MM-DD HH:mm:ss')}</span>
                </div>
              )}
            </div>

            {/* Extra profile documents */}
            {(selectedUser.specialization || selectedUser.license_number || selectedUser.department) && (
              <Card title="执业资格文件/科室挂靠" size="small" className="border border-gray-100 rounded-lg">
                <Row gutter={[12, 12]}>
                  {selectedUser.department && (
                    <Col span={12}>
                      <span className="text-gray-400 block text-xs">挂靠科室</span>
                      <span className="font-semibold text-gray-800">{selectedUser.department}</span>
                    </Col>
                  )}
                  {selectedUser.specialization && (
                    <Col span={12}>
                      <span className="text-gray-400 block text-xs">诊疗专长</span>
                      <span className="font-semibold text-gray-800">{selectedUser.specialization}</span>
                    </Col>
                  )}
                  {selectedUser.license_number && (
                    <Col span={24} className="mt-1">
                      <span className="text-gray-400 block text-xs">执业资格许可证号</span>
                      <span className="font-mono font-semibold text-indigo-950 bg-indigo-50 px-2 py-0.5 rounded text-xs select-text">{selectedUser.license_number}</span>
                    </Col>
                  )}
                </Row>
              </Card>
            )}

            {selectedUser.rejection_reason && (
              <Form.Item label="驳回原因">
                <TextArea value={selectedUser.rejection_reason} disabled rows={2} className="rounded-lg" />
              </Form.Item>
            )}

            {selectedUser.approval_notes && (
              <Form.Item label="审核备忘">
                <TextArea value={selectedUser.approval_notes} disabled rows={2} className="rounded-lg" />
              </Form.Item>
            )}

            {selectedUser.status === 'pending' && (
              <div className="border-t border-gray-100 pt-4 space-y-4">
                <Row gutter={16}>
                  <Col span={12}>
                    <Form.Item
                      label="审核裁决"
                      name="status"
                      rules={[{ required: true, message: '请裁决是否批准' }]}
                    >
                      <Select placeholder="选择审核裁决" className="rounded-lg">
                        <Option value="approved">批准入驻 (Approve)</Option>
                        <Option value="rejected">驳回申请 (Reject)</Option>
                      </Select>
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  label="驳回原因 (仅在驳回时必填)"
                  name="rejection_reason"
                  dependencies={['status']}
                  rules={[
                    ({ getFieldValue }) => ({
                      validator(_, value) {
                        if (getFieldValue('status') === 'rejected' && !value) {
                          return Promise.reject(new Error('请输入驳回原因'))
                        }
                        return Promise.resolve()
                      }
                    })
                  ]}
                >
                  <TextArea 
                    rows={3} 
                    placeholder="请输入详细的驳回理由，如：提供证书与登记执照名称不符。"
                    className="rounded-lg"
                  />
                </Form.Item>

                <Form.Item
                  label="审核备忘录"
                  name="approval_notes"
                >
                  <TextArea rows={2} placeholder="可在此输入审核备忘，仅内部管理可见" className="rounded-lg" />
                </Form.Item>

                <Form.Item className="mb-0">
                  <Space>
                    <Button type="primary" htmlType="submit" className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg px-6 font-semibold">
                      递交审核裁决
                    </Button>
                    <Button className="rounded-lg" onClick={() => setModalVisible(false)}>
                      取消
                    </Button>
                  </Space>
                </Form.Item>
              </div>
            )}
          </Form>
        )}
      </Modal>
    </div>
  )
}

export default UserReview

