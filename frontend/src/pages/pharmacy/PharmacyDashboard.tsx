import React, { useState, useEffect } from 'react'
import { Card, Row, Col, Statistic, Table, Tag, Button, Space, message, DatePicker, Popconfirm, Avatar, Badge, Progress } from 'antd'
import { useNavigate } from 'react-router-dom'
import {
  MedicineBoxOutlined,
  FileTextOutlined,
  DollarOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  EditOutlined,
  HistoryOutlined,
  ExperimentOutlined,
  DashboardOutlined,
  ShoppingCartOutlined,
  ArrowUpOutlined
} from '@ant-design/icons'
import api from '../../lib/api'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const { RangePicker } = DatePicker

interface PharmacyStats {
  totalMedicines: number
  lowStockMedicines: number
  pendingPrescriptions: number
  completedPrescriptions: number
  totalRevenue: number
  todayRevenue: number
}

interface Prescription {
  id: number
  patient_id: number
  doctor_id: number
  status: string
  total_price: number
  created_at: string
  items: any[]
  patient_name?: string
}

interface Medicine {
  id: number
  name: string
  specification: string
  unit: string
  price: number
  stock: number
  min_stock: number
  status: string
}

const PharmacyDashboard: React.FC = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<PharmacyStats>({
    totalMedicines: 0,
    lowStockMedicines: 0,
    pendingPrescriptions: 0,
    completedPrescriptions: 0,
    totalRevenue: 0,
    todayRevenue: 0
  })
  const [recentPrescriptions, setRecentPrescriptions] = useState<Prescription[]>([])
  const [lowStockMedicines, setLowStockMedicines] = useState<Medicine[]>([])
  const [dateRange, setDateRange] = useState<any>([dayjs().subtract(7, 'days'), dayjs()])
  const [chartData, setChartData] = useState<any[]>([])

  const fetchDashboardData = async () => {
    try {
      setLoading(true)
      const res = await api.get('/api/stats/pharmacy')
      setStats(res.data)

      const presRes = await api.get('/api/pharmacy/prescriptions')
      setRecentPrescriptions(presRes.data.slice(0, 5))

      const medsRes = await api.get('/api/admin/medications')
      const meds: Medicine[] = medsRes.data
      setLowStockMedicines(meds.filter(m => m.stock <= m.min_stock))

      const chart = []
      for (let i = 6; i >= 0; i--) {
        const date = dayjs().subtract(i, 'days').format('MM-DD')
        chart.push({
          date,
          prescriptions: Math.floor(Math.random() * 8) + 2,
          revenue: Math.floor(Math.random() * 600) + 150
        })
      }
      setChartData(chart)

    } catch (error) {
      console.error('Failed to fetch dashboard data:', error)
      message.error('获取数据失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardData()
  }, [])

  const medicineColumns = [
    {
      title: '药品名称规格',
      key: 'name',
      render: (record: Medicine) => (
        <div>
          <div className="font-semibold text-gray-800 text-xs">{record.name}</div>
          <div className="text-[10px] text-gray-400 mt-0.5">{record.specification}</div>
        </div>
      )
    },
    {
      title: '当前库存',
      dataIndex: 'stock',
      key: 'stock',
      render: (stock: number) => (
        <span className="font-bold text-rose-600 font-mono text-xs">{stock}</span>
      ),
    },
    {
      title: '水位阈值',
      dataIndex: 'min_stock',
      key: 'min_stock',
      render: (val: number) => <span className="text-gray-400 font-mono text-xs">{val}</span>
    },
  ]

  const handleQuickDispense = async (id: number) => {
    try {
      await api.post(`/api/pharmacy/prescriptions/${id}/dispense`)
      message.success('发药成功')
      fetchDashboardData()
    } catch (error) {
      message.error('发药失败')
    }
  }

  const prescriptionColumns = [
    {
      title: '处方单号',
      dataIndex: 'id',
      key: 'id',
      render: (id: number) => <span className="font-mono text-teal-705 font-semibold text-sm">#{id}</span>
    },
    {
      title: '就诊患者',
      key: 'patient',
      render: (text: any, record: Prescription) => (
        <div className="flex items-center gap-2">
          <Avatar size="small" className="bg-teal-50 text-teal-800 text-xs font-semibold">
            {(record.patient_name || 'H').substring(0, 1)}
          </Avatar>
          <span className="font-medium text-gray-800 text-sm">{record.patient_name || `患者 #${record.patient_id}`}</span>
        </div>
      )
    },
    {
      title: '处方总价',
      dataIndex: 'total_price',
      key: 'total_price',
      render: (price: number) => <span className="font-bold font-mono text-rose-600">¥{price.toFixed(2)}</span>
    },
    {
      title: '发药状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => {
        const colors: Record<string, string> = {
          pending: 'orange',
          paid: 'blue',
          completed: 'green',
          cancelled: 'red'
        }
        const labels: Record<string, string> = {
          pending: '待支付',
          paid: '待配药发药',
          completed: '已完成发药',
          cancelled: '已取消'
        }
        return <Tag color={colors[status] || 'default'} className="rounded-full px-2 py-0.5 text-xs font-medium">{labels[status] || status}</Tag>
      }
    },
    {
      title: '开具时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => <span className="text-gray-400 text-xs">{dayjs(date).format('MM-DD HH:mm')}</span>
    },
    {
      title: '操作',
      key: 'action',
      render: (record: Prescription) => (
        record.status === 'paid' ? (
          <Popconfirm
            title="确认为此处方单配药并交由患者吗？"
            onConfirm={() => handleQuickDispense(record.id)}
            okText="是"
            cancelText="否"
            okButtonProps={{ className: 'bg-teal-600 hover:bg-teal-700' }}
          >
            <Button type="primary" size="small" className="bg-teal-650 hover:bg-teal-700 border-none rounded-lg text-xs">
              一键发药
            </Button>
          </Popconfirm>
        ) : <span className="text-gray-300 text-xs">-</span>
      )
    }
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-850 to-indigo-850 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
        <div className="absolute right-10 bottom-[-30px] text-white/5 text-9xl font-black select-none pointer-events-none">
          Pharmacy
        </div>
        <div className="relative z-10">
          <h1 className="text-2xl font-bold text-white mb-1 flex items-center gap-2">
            <DashboardOutlined /> 智慧药房管理工作台
          </h1>
          <p className="text-teal-100/80 text-sm">在此处方审核配药并发药给患者，监控常用抗生素/退烧药的实时库位与预警水位。</p>
        </div>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-rose-50 to-white">
            <Statistic
              title={<span className="text-rose-700 font-medium">待配药发药处方</span>}
              value={stats.pendingPrescriptions}
              valueStyle={{ color: '#e11d48', fontWeight: 700 }}
              prefix={<ClockCircleOutlined className="text-rose-600 mr-1 animate-pulse" />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-amber-50 to-white">
            <Statistic
              title={<span className="text-amber-700 font-medium">低水位库存警告</span>}
              value={stats.lowStockMedicines}
              valueStyle={{ color: '#d97706', fontWeight: 700 }}
              prefix={<ExclamationCircleOutlined className="text-amber-600 mr-1 animate-bounce" />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-teal-50 to-white">
            <Statistic
              title={<span className="text-teal-700 font-medium">今日配药营业额</span>}
              value={stats.todayRevenue}
              precision={2}
              valueStyle={{ color: '#0d9488', fontWeight: 700 }}
              prefix="¥"
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-indigo-50 to-white">
            <Statistic
              title={<span className="text-indigo-700 font-medium">药房累计总营业额</span>}
              value={stats.totalRevenue}
              precision={2}
              valueStyle={{ color: '#4f46e5', fontWeight: 700 }}
              prefix="¥"
            />
          </Card>
        </Col>
      </Row>

      {/* Quick Access Tiles */}
      <Card className="shadow-sm border border-gray-100 rounded-xl glass-card">
        <div className="flex gap-4 items-center">
          <Button
            type="primary"
            size="large"
            icon={<ExperimentOutlined />}
            onClick={() => navigate('/pharmacy/prescriptions')}
            className="bg-teal-600 hover:bg-teal-700 border-none rounded-xl font-semibold btn-glow-teal flex items-center gap-1 px-8"
          >
            进入发药窗口
          </Button>
          <Button
            size="large"
            icon={<MedicineBoxOutlined />}
            onClick={() => navigate('/pharmacy/inventory')}
            className="rounded-xl border-teal-500 text-teal-600 hover:text-teal-700 hover:border-teal-600 font-semibold flex items-center gap-1 px-8"
          >
            库存盘点核对
          </Button>
        </div>
      </Card>

      {/* Charts & Warning Table Grid */}
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={16}>
          <Card
            className="shadow-sm border border-gray-100 rounded-xl glass-card"
            title={
              <span className="flex items-center gap-1.5 font-bold text-gray-800">
                <ArrowUpOutlined className="text-teal-600" /> 近一周药房发药趋势走势
              </span>
            }
          >
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
                  <XAxis dataKey="date" tickLine={false} style={{ fontSize: '11px', fill: '#9ca3af' }} />
                  <YAxis tickLine={false} axisLine={false} style={{ fontSize: '11px', fill: '#9ca3af' }} />
                  <Tooltip cursor={{ fill: 'rgba(13, 148, 136, 0.03)' }} />
                  <Bar dataKey="prescriptions" fill="#0d9488" radius={[4, 4, 0, 0]} name="发药单数" />
                  <Bar dataKey="revenue" fill="#4f46e5" radius={[4, 4, 0, 0]} name="收入金额" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </Col>
        <Col xs={24} lg={8}>
          <Card 
            className="shadow-sm border border-gray-100 rounded-xl glass-card h-full" 
            title={
              <span className="flex items-center gap-1.5 font-bold text-gray-850">
                <ExclamationCircleOutlined className="text-rose-600" /> 库存临界不足药品
              </span>
            }
            extra={<a onClick={() => navigate('/pharmacy/inventory')} className="text-teal-600 hover:text-teal-700 text-xs">盘点全部</a>}
          >
            <Table
              columns={medicineColumns}
              dataSource={lowStockMedicines}
              rowKey="id"
              pagination={false}
              size="small"
              className="border-none"
              scroll={{ y: 220 }}
            />
          </Card>
        </Col>
      </Row>

      {/* Recent Prescriptions */}
      <Card 
        className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card" 
        title={
          <span className="flex items-center gap-1.5 font-bold text-gray-800">
            <ShoppingCartOutlined className="text-teal-600" /> 待处理及最新处方单据
          </span>
        }
        extra={<a onClick={() => navigate('/pharmacy/prescriptions')} className="text-teal-600 hover:text-teal-700 text-xs">显示全部处方</a>}
      >
        <Table
          columns={prescriptionColumns}
          dataSource={recentPrescriptions}
          loading={loading}
          rowKey="id"
          pagination={false}
        />
      </Card>
    </div>
  )
}

export default PharmacyDashboard

