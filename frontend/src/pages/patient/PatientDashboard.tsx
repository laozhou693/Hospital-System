import React from 'react'
import { Card, Row, Col, Statistic, Button, Calendar, List, Tag, Space } from 'antd'
import {
  CalendarOutlined,
  RobotOutlined,
  MedicineBoxOutlined,
  UserOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import api from '../../lib/api'

const { Meta } = Card

export default function PatientDashboard() {
  const navigate = useNavigate()
  const { user } = useAuthStore()

  const [upcomingAppointments, setUpcomingAppointments] = React.useState<any[]>([])
  const [recentPrescriptions, setRecentPrescriptions] = React.useState<any[]>([])
  const [stats, setStats] = React.useState({
    todayAppointments: 0,
    monthAppointments: 0,
    pendingPaymentPrescriptions: 0,
    historyPrescriptions: 0
  })

  React.useEffect(() => {
    const run = async () => {
      try {
        const apRes = await api.get('/appointments/my', { params: { patient_id: user?.id } })
        const aps = Array.isArray(apRes.data) ? apRes.data.slice(0, 5) : []
        const mapped = aps.map((a: any) => ({
          id: a.id,
          doctor_name: a.doctor_name || '医生',
          department: a.doctor_department || '普通门诊',
          appointment_time: a.appointment_time || a.created_at?.replace('T', ' ').slice(0, 16),
          status: a.status,
        }))
        setUpcomingAppointments(mapped)
      } catch { }
      try {
        const orRes = await api.get('/api/pharmacy/prescriptions', { params: { patient_id: user?.id } })
        const list = Array.isArray(orRes.data) ? orRes.data.slice(0, 5) : []
        const mapped = list.map((o: any) => ({
          id: o.id,
          doctor_name: o.doctor_name || '医生',
          prescribed_date: o.created_at?.slice(0, 10),
          status: o.status,
          total_amount: o.total_price,
        }))
        setRecentPrescriptions(mapped)
      } catch { }
      try {
        const statsRes = await api.get('/api/stats/patient', { params: { patient_id: user?.id } })
        setStats(statsRes.data)
      } catch { }
    }
    run()
  }, [user?.id])

  const quickActions = [
    {
      title: '预约医生',
      description: '在线预约各科室医生',
      icon: <CalendarOutlined style={{ fontSize: '32px', color: '#1890ff' }} />,
      action: () => navigate('/patient/appointment'),
      color: '#1890ff'
    },
    {
      title: 'AI问诊',
      description: '智能症状分析与建议',
      icon: <RobotOutlined style={{ fontSize: '32px', color: '#52c41a' }} />,
      action: () => navigate('/patient/ai-consult'),
      color: '#52c41a'
    },
    {
      title: '我的药单',
      description: '查看历史处方与购药',
      icon: <MedicineBoxOutlined style={{ fontSize: '32px', color: '#faad14' }} />,
      action: () => navigate('/patient/prescriptions'),
      color: '#faad14'
    },
    {
      title: '个人资料',
      description: '管理个人信息',
      icon: <UserOutlined style={{ fontSize: '32px', color: '#722ed1' }} />,
      action: () => navigate('/patient/profile'),
      color: '#722ed1'
    }
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'blue'
      case 'completed': return 'green'
      case 'paid': return 'orange'
      case 'dispensed': return 'green'
      default: return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'scheduled': return '已预约'
      case 'completed': return '已完成'
      case 'paid': return '已支付'
      case 'dispensed': return '已发药'
      default: return status
    }
  }

  return (
    <div className="medical-dashboard-page medical-dashboard-compact">
      <div className="medical-page-hero">
        <div className="medical-page-eyebrow">患者首页 · 门诊服务</div>
        <div className="medical-page-title">欢迎回来，{user?.name}！</div>
        <div className="medical-page-subtitle">
          今天是 {new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
          })}。您可以在这里快速查看预约、药单和 AI 问诊入口。
        </div>

        <div className="medical-metric-strip">
          <div className="medical-metric-card">
            <span className="medical-metric-value">{stats.todayAppointments}</span>
            <div className="medical-metric-label">今日预约</div>
          </div>
          <div className="medical-metric-card">
            <span className="medical-metric-value">{stats.monthAppointments}</span>
            <div className="medical-metric-label">本月预约</div>
          </div>
          <div className="medical-metric-card">
            <span className="medical-metric-value">{stats.pendingPaymentPrescriptions}</span>
            <div className="medical-metric-label">待支付药单</div>
          </div>
          <div className="medical-metric-card">
            <span className="medical-metric-value">{stats.historyPrescriptions}</span>
            <div className="medical-metric-label">历史药单</div>
          </div>
        </div>
      </div>

      {/* 快捷操作 */}
      <Row gutter={[16, 16]} style={{ marginBottom: '24px' }}>
        {quickActions.map((action, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <Card
              hoverable
              onClick={action.action}
              className="medical-action-card card-hover"
              style={{ cursor: 'pointer', border: `1px solid ${action.color}22` }}
              bodyStyle={{ padding: '24px' }}
            >
              <div style={{ marginBottom: '16px' }}>
                {action.icon}
              </div>
              <h3 style={{
                marginBottom: '8px',
                color: action.color,
                fontSize: '18px',
                fontWeight: 'bold'
              }}>
                {action.title}
              </h3>
              <p style={{ color: '#666', fontSize: '14px' }}>
                {action.description}
              </p>
            </Card>
          </Col>
        ))}
      </Row>

      {/* 统计信息和最近记录 */}
      <Row gutter={[16, 16]}>
        <Col xs={24} lg={8}>
          <Card title="预约统计" className="medical-section-card" style={{ height: '100%' }}>
            <Row gutter={16}>
              <Col span={12}>
                <Statistic
                  title="今日预约"
                  value={stats.todayAppointments}
                  prefix={<CalendarOutlined />}
                  valueStyle={{ color: '#1890ff' }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="本月预约"
                  value={stats.monthAppointments}
                  prefix={<CheckCircleOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="处方统计" className="medical-section-card" style={{ height: '100%' }}>
            <Row gutter={16}>
              <Col span={12}>
                <Statistic
                  title="待支付药单"
                  value={stats.pendingPaymentPrescriptions}
                  prefix={<MedicineBoxOutlined />}
                  valueStyle={{ color: '#faad14' }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="历史药单"
                  value={stats.historyPrescriptions}
                  prefix={<CheckCircleOutlined />}
                  valueStyle={{ color: '#52c41a' }}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={8}>
          <Card title="快速日历" className="medical-section-card" style={{ height: '100%' }}>
            <Calendar
              fullscreen={false}
              style={{ border: 'none' }}
              headerRender={() => null}
            />
          </Card>
        </Col>
      </Row>

      {/* 最近预约 */}
      <Row gutter={[16, 16]} style={{ marginTop: '24px' }}>
        <Col xs={24} lg={12}>
          <Card
            className="medical-section-card"
            title={
              <Space>
                <ClockCircleOutlined />
                <span>最近预约</span>
              </Space>
            }
            extra={
              <Button type="link" onClick={() => navigate('/patient/appointment')}>
                查看全部
              </Button>
            }
          >
            <List
              dataSource={upcomingAppointments}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Space>
                        <span>{item.doctor_name}</span>
                        <Tag color="blue">{item.department}</Tag>
                      </Space>
                    }
                    description={
                      <Space>
                        <span>{item.appointment_time}</span>
                        <Tag color={getStatusColor(item.status)}>
                          {getStatusText(item.status)}
                        </Tag>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            className="medical-section-card"
            title={
              <Space>
                <MedicineBoxOutlined />
                <span>最近药单</span>
              </Space>
            }
            extra={
              <Button type="link" onClick={() => navigate('/patient/prescriptions')}>
                查看全部
              </Button>
            }
          >
            <List
              dataSource={recentPrescriptions}
              renderItem={item => (
                <List.Item>
                  <List.Item.Meta
                    title={
                      <Space>
                        <span>处方 #{item.id}</span>
                        <span>医生：{item.doctor_name}</span>
                      </Space>
                    }
                    description={
                      <Space>
                        <span>{item.prescribed_date}</span>
                        <Tag color={getStatusColor(item.status)}>
                          {getStatusText(item.status)}
                        </Tag>
                        <span style={{ color: '#1890ff', fontWeight: 'bold' }}>
                          ¥{item.total_amount}
                        </span>
                      </Space>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>
      </Row>
    </div>
  )
}
