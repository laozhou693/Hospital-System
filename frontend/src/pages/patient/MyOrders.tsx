import React, { useState } from 'react'
import ErrorBoundary from '../../components/ErrorBoundary'
import { Card, Table, Tag, Button, Space, Modal, Form, DatePicker, Select, message, Descriptions, List, Row, Col, Steps, Input } from 'antd'
import { EyeOutlined, ShoppingCartOutlined, DollarOutlined, TruckOutlined, FilterOutlined, ClockCircleOutlined, SmileOutlined, SyncOutlined, CheckCircleOutlined, MedicineBoxOutlined } from '@ant-design/icons'
import { useQuery } from '@tanstack/react-query'
import api from '../../lib/api'
import { getOrderStatusColor, getOrderStatusText, getPaymentStatusColor, getPaymentStatusText, getDeliveryTypeText } from '../../lib/status'
import { useMyOrders } from '../../data/orders'
import { useAuthStore } from '../../stores/authStore'
import dayjs from 'dayjs'

const { RangePicker } = DatePicker

const MyOrders: React.FC = () => {
  const { user } = useAuthStore()
  const [selectedOrder, setSelectedOrder] = useState<any>(null)
  const [detailModalVisible, setDetailModalVisible] = useState(false)
  const [dateRange, setDateRange] = useState<any>(null)
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined)
  const [paymentFilter, setPaymentFilter] = useState<string | undefined>(undefined)

  const { data: orders = [], isLoading, refetch } = useMyOrders(user?.id)

  const getStepCurrent = (status: string) => {
    switch (status) {
      case 'pending': return 0
      case 'confirmed': return 1
      case 'processing': return 2
      case 'shipped': return 3
      case 'delivered': return 4
      case 'cancelled': return -1
      default: return 0
    }
  }

  // Client-side filtering for search & filter UI
  const filteredOrders = orders.filter((order: any) => {
    if (statusFilter && order.status !== statusFilter) return false
    if (paymentFilter && order.payment_status !== paymentFilter) return false
    if (dateRange && dateRange[0] && dateRange[1]) {
      const orderDate = dayjs(order.created_at)
      if (orderDate.isBefore(dateRange[0], 'day') || orderDate.isAfter(dateRange[1], 'day')) {
        return false
      }
    }
    return true
  })

  const columns = [
    {
      title: '订单编号',
      dataIndex: 'order_number',
      key: 'order_number',
      width: 150,
      render: (num: string) => <span className="font-mono font-semibold text-teal-800">{num}</span>
    },
    {
      title: '订单信息',
      key: 'order_info',
      render: (record: any) => (
        <div className="py-1">
          <div className="font-bold text-gray-800 mb-1">
            共 {record.order_items?.length || 0} 件药品
          </div>
          <div className="text-xs text-gray-500 space-y-0.5">
            {record.order_items?.slice(0, 2).map((item: any, index: number) => (
              <div key={index}>
                {item.drug?.name} <span className="text-gray-400">×</span> {item.quantity}
              </div>
            ))}
            {record.order_items?.length > 2 && (
              <span className="text-teal-600 font-medium inline-block mt-0.5">...等 {record.order_items.length} 件</span>
            )}
          </div>
        </div>
      ),
      width: 220,
    },
    {
      title: '订单金额',
      dataIndex: 'total_amount',
      key: 'total_amount',
      width: 110,
      render: (amount: number) => (
        <span className="font-bold text-rose-600 font-mono text-base">
          ¥{amount?.toFixed(2)}
        </span>
      ),
    },
    {
      title: '配送方式',
      dataIndex: 'delivery_type',
      key: 'delivery_type',
      width: 100,
      render: (type: string) => (
        <Tag color={type === 'express' ? 'orange' : 'cyan'} className="rounded-full px-2 py-0.5 text-xs font-medium">
          {getDeliveryTypeText(type)}
        </Tag>
      ),
    },
    {
      title: '订单状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={getOrderStatusColor(status)} className="rounded-full px-2.5 py-0.5 text-xs font-medium">
          {getOrderStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '支付状态',
      dataIndex: 'payment_status',
      key: 'payment_status',
      width: 100,
      render: (status: string) => (
        <Tag color={getPaymentStatusColor(status)} className="rounded-full px-2.5 py-0.5 text-xs font-medium">
          {getPaymentStatusText(status)}
        </Tag>
      ),
    },
    {
      title: '下单时间',
      dataIndex: 'created_at',
      key: 'created_at',
      width: 150,
      render: (date: string) => <span className="text-gray-500 text-sm">{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>,
    },
    {
      title: '操作',
      key: 'action',
      width: 90,
      render: (record: any) => (
        <Button
          type="text"
          className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 flex items-center gap-1 font-medium"
          icon={<EyeOutlined />}
          onClick={() => {
            setSelectedOrder(record)
            setDetailModalVisible(true)
          }}
        >
          详情
        </Button>
      ),
    },
  ]

  const handleReset = () => {
    setDateRange(null)
    setStatusFilter(undefined)
    setPaymentFilter(undefined)
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-7xl mx-auto">
        {/* Title and Refresh banner */}
        <div className="mb-6 flex justify-between items-center">
          <div>
            <h1 className="text-2xl font-bold text-gray-800 mb-1 flex items-center gap-2">
              <ShoppingCartOutlined className="text-teal-600" /> 我的购药订单
            </h1>
            <p className="text-gray-500 text-sm">查询您在线上药房购买药品的历史订单及物流派送状态。</p>
          </div>
          <Button 
            icon={<SyncOutlined />} 
            onClick={() => refetch()} 
            loading={isLoading}
            className="border-teal-500 text-teal-600 hover:text-teal-700 hover:border-teal-600 rounded-lg flex items-center"
          >
            刷新
          </Button>
        </div>

        {/* Filters Card */}
        <Card className="mb-6 shadow-sm border border-gray-100 rounded-xl glass-card">
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} md={8} lg={7}>
              <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><FilterOutlined /> 时间范围</div>
              <RangePicker
                style={{ width: '100%' }}
                placeholder={['开始日期', '结束日期']}
                value={dateRange}
                onChange={(val) => setDateRange(val)}
                className="rounded-lg"
              />
            </Col>
            <Col xs={12} md={5} lg={5}>
              <div className="text-xs text-gray-400 mb-1">订单状态</div>
              <Select
                style={{ width: '100%' }}
                allowClear
                placeholder="全部状态"
                value={statusFilter}
                onChange={(val) => setStatusFilter(val)}
                className="rounded-lg"
              >
                <Select.Option value="pending">待确认</Select.Option>
                <Select.Option value="confirmed">已确认</Select.Option>
                <Select.Option value="processing">处理中</Select.Option>
                <Select.Option value="shipped">已发货</Select.Option>
                <Select.Option value="delivered">已送达</Select.Option>
                <Select.Option value="cancelled">已取消</Select.Option>
              </Select>
            </Col>
            <Col xs={12} md={5} lg={5}>
              <div className="text-xs text-gray-400 mb-1">支付状态</div>
              <Select
                style={{ width: '100%' }}
                allowClear
                placeholder="全部状态"
                value={paymentFilter}
                onChange={(val) => setPaymentFilter(val)}
                className="rounded-lg"
              >
                <Select.Option value="pending">待支付</Select.Option>
                <Select.Option value="paid">已支付</Select.Option>
                <Select.Option value="failed">支付失败</Select.Option>
              </Select>
            </Col>
            <Col xs={24} md={6} lg={7} className="flex justify-end pt-4 md:pt-0">
              <Space>
                <Button 
                  onClick={handleReset} 
                  className="rounded-lg border-gray-300 hover:text-teal-600 hover:border-teal-500"
                >
                  重置
                </Button>
                <Button 
                  type="primary" 
                  onClick={() => refetch()}
                  className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg btn-glow-teal px-6"
                >
                  查询
                </Button>
              </Space>
            </Col>
          </Row>
        </Card>

        {/* Orders Table */}
        <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card">
          <Table
            columns={columns}
            dataSource={filteredOrders}
            rowKey="id"
            loading={isLoading}
            pagination={{
              pageSize: 8,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条订单记录`,
            }}
            locale={{ emptyText: '暂无符合条件的订单记录' }}
          />
        </Card>

        {/* Order Details Modal */}
        <Modal
          title={null}
          visible={detailModalVisible}
          onCancel={() => setDetailModalVisible(false)}
          footer={[
            <Button key="close" className="rounded-lg px-6 hover:border-teal-600 hover:text-teal-600" onClick={() => setDetailModalVisible(false)}>
              关闭
            </Button>
          ]}
          width={780}
          centered
          bodyStyle={{ padding: '24px' }}
        >
          {selectedOrder && (
            <div className="space-y-6">
              {/* Modal Header */}
              <div className="flex justify-between items-start pb-4 border-b border-gray-100">
                <div>
                  <h2 className="text-lg font-bold text-gray-800 flex items-center gap-1.5">
                    订单详情: <span className="font-mono text-teal-700 font-semibold">{selectedOrder.order_number}</span>
                  </h2>
                  <p className="text-gray-400 text-xs mt-0.5">下单时间: {dayjs(selectedOrder.created_at).format('YYYY-MM-DD HH:mm:ss')}</p>
                </div>
                <div className="text-right">
                  <div className="text-xs text-gray-400 mb-1">应付总额</div>
                  <div className="text-xl font-bold text-rose-600 font-mono">¥{selectedOrder.total_amount?.toFixed(2)}</div>
                </div>
              </div>

              {/* Order Status Stepper */}
              <div className="py-4 bg-teal-50/20 rounded-xl p-4 border border-teal-500/5">
                {selectedOrder.status !== 'cancelled' ? (
                  <Steps
                    current={getStepCurrent(selectedOrder.status)}
                    size="small"
                    className="custom-order-steps"
                    items={[
                      { title: '已下单', icon: <ClockCircleOutlined /> },
                      { title: '已确认', icon: <CheckCircleOutlined /> },
                      { title: '配药中', icon: <SyncOutlined spin={selectedOrder.status === 'processing'} /> },
                      { title: '已发货', icon: <TruckOutlined /> },
                      { title: '已送达', icon: <SmileOutlined /> }
                    ]}
                  />
                ) : (
                  <Steps
                    current={0}
                    status="error"
                    size="small"
                    items={[
                      { title: '订单已取消', description: '该订单已被取消或退款' }
                    ]}
                  />
                )}
              </div>

              {/* Grid Content */}
              <Row gutter={[16, 16]}>
                <Col span={24} md={12}>
                  <Card title="基本配置" size="small" className="h-full shadow-inner border border-gray-100 rounded-lg">
                    <Descriptions column={1} size="small" bordered={false} labelStyle={{ color: '#9ca3af' }}>
                      <Descriptions.Item label="订单编号">{selectedOrder.order_number}</Descriptions.Item>
                      <Descriptions.Item label="配送方式">
                        <Tag color={selectedOrder.delivery_type === 'express' ? 'orange' : 'cyan'}>
                          {getDeliveryTypeText(selectedOrder.delivery_type)}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="支付状态">
                        <Tag color={getPaymentStatusColor(selectedOrder.payment_status)}>
                          {getPaymentStatusText(selectedOrder.payment_status)}
                        </Tag>
                      </Descriptions.Item>
                      {selectedOrder.notes && (
                        <Descriptions.Item label="订单备注">
                          <span className="text-amber-800 bg-amber-50 px-2 py-0.5 rounded text-xs">{selectedOrder.notes}</span>
                        </Descriptions.Item>
                      )}
                    </Descriptions>
                  </Card>
                </Col>

                <Col span={24} md={12}>
                  <Card title="收货信息" size="small" className="h-full shadow-inner border border-gray-100 rounded-lg">
                    <Descriptions column={1} size="small" bordered={false} labelStyle={{ color: '#9ca3af' }}>
                      <Descriptions.Item label="收货人"><span className="font-semibold text-gray-800">{selectedOrder.receiver_name}</span></Descriptions.Item>
                      <Descriptions.Item label="联系电话"><span className="font-semibold text-gray-800">{selectedOrder.receiver_phone}</span></Descriptions.Item>
                      <Descriptions.Item label="收货地址"><span className="text-gray-600">{selectedOrder.receiver_address}</span></Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
              </Row>

              {/* Items List */}
              <Card title="商品清单" size="small" className="border border-gray-100 rounded-lg">
                <List
                  dataSource={selectedOrder.order_items || []}
                  size="small"
                  renderItem={(item: any) => (
                    <List.Item className="py-3">
                      <List.Item.Meta
                        avatar={
                          <div className="w-10 h-10 rounded-lg bg-teal-50 flex items-center justify-center text-teal-600">
                            <MedicineBoxOutlined style={{ fontSize: '20px' }} />
                          </div>
                        }
                        title={<span className="font-semibold text-teal-900">{item.drug?.name}</span>}
                        description={
                          <div className="text-xs text-gray-400 mt-0.5">
                            规格: {item.drug?.specification} | 生产厂家: {item.drug?.manufacturer}
                          </div>
                        }
                      />
                      <div className="text-right">
                        <div className="font-mono text-gray-700 text-sm">
                          ¥{item.unit_price?.toFixed(2)} × {item.quantity}
                        </div>
                        <div className="font-bold text-teal-800 font-mono mt-0.5">
                          ¥{(item.quantity * item.unit_price)?.toFixed(2)}
                        </div>
                      </div>
                    </List.Item>
                  )}
                />
              </Card>

              {/* Express Info */}
              {selectedOrder.tracking_number && (
                <Card title="物流详情" size="small" className="border border-amber-200/50 bg-amber-50/5 rounded-lg">
                  <Descriptions column={2} size="small">
                    <Descriptions.Item label="快递公司">{selectedOrder.shipping_company}</Descriptions.Item>
                    <Descriptions.Item label="快递单号"><span className="font-mono text-gray-800 font-semibold">{selectedOrder.tracking_number}</span></Descriptions.Item>
                    {selectedOrder.shipped_at && (
                      <Descriptions.Item label="发货时间">
                        {dayjs(selectedOrder.shipped_at).format('YYYY-MM-DD HH:mm:ss')}
                      </Descriptions.Item>
                    )}
                    {selectedOrder.delivered_at && (
                      <Descriptions.Item label="送达时间">
                        {dayjs(selectedOrder.delivered_at).format('YYYY-MM-DD HH:mm:ss')}
                      </Descriptions.Item>
                    )}
                  </Descriptions>
                </Card>
              )}
            </div>
          )}
        </Modal>
      </div>
    </ErrorBoundary>
  )
}

export default MyOrders

