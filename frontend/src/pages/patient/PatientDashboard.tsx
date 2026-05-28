import React from 'react'
import { Card, Row, Col, Statistic, Button, Calendar, List, Tag, Space, Avatar } from 'antd'
import {
  CalendarOutlined,
  RobotOutlined,
  MedicineBoxOutlined,
  UserOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  RightOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import api from '../../lib/api'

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
      title: '预约挂号',
      description: '预约专家，轻松就诊',
      icon: <CalendarOutlined style={{ fontSize: '24px', color: '#0d9488' }} />,
      action: () => navigate('/patient/appointment'),
      color: '#0d9488',
      bgColor: '#f0fdfa'
    },
    {
      title: 'AI 问诊助手',
      description: '全天候智能健康咨询',
      icon: <RobotOutlined style={{ fontSize: '24px', color: '#4f46e5' }} />,
      action: () => navigate('/patient/ai-consult'),
      color: '#4f46e5',
      bgColor: '#eef2ff'
    },
    {
      title: '我的药单处方',
      description: '查询处方与订单状态',
      icon: <MedicineBoxOutlined style={{ fontSize: '24px', color: '#f59e0b' }} />,
      action: () => navigate('/patient/prescriptions'),
      color: '#f59e0b',
      bgColor: '#fffbeb'
    },
    {
      title: '个人健康中心',
      description: '完善及修改个人资料',
      icon: <UserOutlined style={{ fontSize: '24px', color: '#7c3aed' }} />,
      action: () => navigate('/patient/profile'),
      color: '#7c3aed',
      bgColor: '#f5f3ff'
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
    <div style={{ padding: '4px' }}>
      
      {/* Welcome Banner */}
      <div style={{ 
        marginBottom: '32px', 
        background: 'linear-gradient(135deg, #0d9488 0%, #0f766e 100%)',
        borderRadius: '16px',
        padding: '32px',
        color: 'white',
        boxShadow: '0 10px 25px -5px rgba(13, 148, 136, 0.15)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div>
          <h1 style={{ fontSize: '28px', color: 'white', fontWeight: 800, margin: '0 0 8px 0' }}>
            您好，{user?.name}
          </h1>
          <p style={{ fontSize: '14px', color: 'rgba(255, 255, 255, 0.85)', margin: 0 }}>
            欢迎登录个人健康空间。我们随时守护您的身体健康。
          </p>
        </div>
        <div style={{ 
          backgroundColor: 'rgba(255, 255, 255, 0.15)', 
          backdropFilter: 'blur(4px)',
          padding: '8px 20px', 
          borderRadius: '9999px',
          fontSize: '14px',
          fontWeight: 600
        }}>
          {new Date().toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            weekday: 'long'
          })}
        </div>
      </div>

      {/* Quick Actions */}
      <h2 style={{ fontSize: '18px', fontWeight: 700, color: '#0f172a', marginBottom: '16px' }}>便捷服务</h2>
      <Row gutter={[20, 20]} style={{ marginBottom: '32px' }}>
        {quickActions.map((action, index) => (
          <Col xs={24} sm={12} lg={6} key={index}>
            <div
              onClick={action.action}
              className="hover-up"
              style={{
                cursor: 'pointer',
                background: 'white',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '24px',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '16px'
              }}
            >
              <Avatar 
                shape="square" 
                size={48} 
                style={{ 
                  backgroundColor: action.bgColor, 
                  borderRadius: '12px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0
                }}
                icon={action.icon}
              />
              <div style={{ flexGrow: 1 }}>
                <h3 style={{
                  margin: '0 0 4px 0',
                  color: '#0f172a',
                  fontSize: '16px',
                  fontWeight: 700
                }}>
                  {action.title}
                </h3>
                <p style={{ color: '#64748b', fontSize: '13px', margin: 0, lineHeight: 1.4 }}>
                  {action.description}
                </p>
              </div>
            </div>
          </Col>
        ))}
      </Row>

      {/* Statistics and Calendar */}
      <Row gutter={[24, 24]} style={{ marginBottom: '32px' }}>
        <Col xs={24} md={8}>
          <Card 
            title={<span style={{ fontWeight: 700 }}>挂号预约统计</span>} 
            bordered={false}
            style={{ 
              height: '100%', 
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
              border: '1px solid #e2e8f0',
              borderRadius: '16px'
            }}
          >
            <Row gutter={16}>
              <Col span={12}>
                <Statistic
                  title="今日预约"
                  value={stats.todayAppointments}
                  prefix={<CalendarOutlined style={{ marginRight: '6px' }} />}
                  valueStyle={{ color: '#0d9488', fontWeight: 800 }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="本月累计"
                  value={stats.monthAppointments}
                  prefix={<CheckCircleOutlined style={{ marginRight: '6px' }} />}
                  valueStyle={{ color: '#10b981', fontWeight: 800 }}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card 
            title={<span style={{ fontWeight: 700 }}>药品处方统计</span>}
            bordered={false}
            style={{ 
              height: '100%', 
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
              border: '1px solid #e2e8f0',
              borderRadius: '16px'
            }}
          >
            <Row gutter={16}>
              <Col span={12}>
                <Statistic
                  title="待支付处方"
                  value={stats.pendingPaymentPrescriptions}
                  prefix={<MedicineBoxOutlined style={{ marginRight: '6px' }} />}
                  valueStyle={{ color: '#f59e0b', fontWeight: 800 }}
                />
              </Col>
              <Col span={12}>
                <Statistic
                  title="历史处方数"
                  value={stats.historyPrescriptions}
                  prefix={<CheckCircleOutlined style={{ marginRight: '6px' }} />}
                  valueStyle={{ color: '#10b981', fontWeight: 800 }}
                />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} md={8}>
          <Card 
            title={<span style={{ fontWeight: 700 }}>健康日历</span>} 
            bordered={false}
            style={{ 
              height: '100%', 
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
              border: '1px solid #e2e8f0',
              borderRadius: '16px'
            }}
            bodyStyle={{ padding: '12px' }}
          >
            <Calendar
              fullscreen={false}
              style={{ border: 'none' }}
              headerRender={() => null}
            />
          </Card>
        </Col>
      </Row>

      {/* Lists */}
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card
            bordered={false}
            style={{ 
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
              border: '1px solid #e2e8f0',
              borderRadius: '16px'
            }}
            title={<span style={{ fontWeight: 700 }}><ClockCircleOutlined /> 最近预约挂号</span>}
            extra={
              <Button type="link" onClick={() => navigate('/patient/appointment')} style={{ color: '#0d9488', fontWeight: 600 }}>
                查看全部 <RightOutlined style={{ fontSize: '10px' }} />
              </Button>
            }
          >
            <List
              dataSource={upcomingAppointments}
              renderItem={item => (
                <List.Item style={{ padding: '16px 0' }}>
                  <List.Item.Meta
                    title={
                      <Space>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>{item.doctor_name}</span>
                        <Tag color="cyan">{item.department}</Tag>
                      </Space>
                    }
                    description={
                      <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748b', fontSize: '13px' }}>{item.appointment_time}</span>
                        <Tag color={getStatusColor(item.status)} style={{ margin: 0 }}>
                          {getStatusText(item.status)}
                        </Tag>
                      </div>
                    }
                  />
                </List.Item>
              )}
            />
          </Card>
        </Col>

        <Col xs={24} lg={12}>
          <Card
            bordered={false}
            style={{ 
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
              border: '1px solid #e2e8f0',
              borderRadius: '16px'
            }}
            title={<span style={{ fontWeight: 700 }}><MedicineBoxOutlined /> 最近开具处方</span>}
            extra={
              <Button type="link" onClick={() => navigate('/patient/prescriptions')} style={{ color: '#0d9488', fontWeight: 600 }}>
                查看全部 <RightOutlined style={{ fontSize: '10px' }} />
              </Button>
            }
          >
            <List
              dataSource={recentPrescriptions}
              renderItem={item => (
                <List.Item style={{ padding: '16px 0' }}>
                  <List.Item.Meta
                    title={
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontWeight: 700, color: '#0f172a' }}>处方单 #{item.id.slice?.(-8) || item.id}</span>
                        <span style={{ color: '#0d9488', fontWeight: 700 }}>¥{item.total_amount}</span>
                      </div>
                    }
                    description={
                      <div style={{ marginTop: '4px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ color: '#64748b', fontSize: '13px' }}>开方医生：{item.doctor_name} · {item.prescribed_date}</span>
                        <Tag color={getStatusColor(item.status)} style={{ margin: 0 }}>
                          {getStatusText(item.status)}
                        </Tag>
                      </div>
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
