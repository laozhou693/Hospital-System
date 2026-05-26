import React from 'react'
import { Card, Form, Input, Button, Select, message, Row, Col, Tag, Space } from 'antd'
import { UserOutlined, LockOutlined, PhoneOutlined, HeartOutlined, ClockCircleOutlined, SafetyCertificateOutlined, CalendarOutlined, MedicineBoxOutlined, FileProtectOutlined, TeamOutlined } from '@ant-design/icons'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

const { Option } = Select

type UserRole = 'patient' | 'doctor' | 'admin' | 'pharmacist'

interface LoginForm {
  phone: string
  password: string
  role: UserRole
}

export default function LoginPage() {
  const [form] = Form.useForm<LoginForm>()
  const { login, loading } = useAuthStore()
  const navigate = useNavigate()

  const highlights = [
    {
      icon: <CalendarOutlined />,
      title: '预约就诊',
      subtitle: '统一管理挂号与排班'
    },
    {
      icon: <MedicineBoxOutlined />,
      title: '药房协同',
      subtitle: '处方与库存联动处理'
    },
    {
      icon: <FileProtectOutlined />,
      title: '病历留痕',
      subtitle: '诊疗过程可追溯'
    }
  ]

  const metrics = [
    { value: '24h', label: '持续服务' },
    { value: '4 类', label: '角色入口' },
    { value: '1 屏', label: '快速登录' },
  ]

  const handleSubmit = async (values: LoginForm) => {
    try {
      const resolvedRole = await login(values.phone, values.password, values.role)
      message.success('登录成功')
      
      // 根据实际登录角色跳转到对应页面
      switch (resolvedRole) {
        case 'patient':
          navigate('/patient')
          break
        case 'doctor':
          navigate('/doctor')
          break
        case 'admin':
          navigate('/admin')
          break
        case 'pharmacist':
          navigate('/pharmacy')
          break
        default:
          navigate('/patient')
      }
    } catch (error: any) {
      message.error(error.message || '登录失败')
    }
  }

  return (
    <div className="medical-login-page fade-in">
      <Row align="middle" gutter={[24, 24]} style={{ width: '100%', maxWidth: '1440px', margin: '0 auto' }}>
        <Col xs={24} lg={13}>
          <section className="medical-brand-panel">
            <Tag className="medical-brand-badge" icon={<SafetyCertificateOutlined />}>
              医疗信息管理平台
            </Tag>
            <h1 className="medical-brand-title">
              以更清晰的流程，
              <br />
              连接门诊、医生与药房。
            </h1>
            <p className="medical-brand-desc">
              面向医院场景的统一工作台，覆盖预约挂号、AI 辅助问诊、处方流转、药房配药与患者档案管理，让各角色在同一套界面里协同工作。
            </p>

            <div className="medical-kpi-grid">
              {metrics.map((item) => (
                <div key={item.label} className="medical-kpi-card">
                  <span className="medical-kpi-value">{item.value}</span>
                  <div className="medical-kpi-label">{item.label}</div>
                </div>
              ))}
            </div>

            <div className="medical-service-list">
              {highlights.map((item) => (
                <div key={item.title} className="medical-service-item card-hover">
                  <div className="medical-service-icon">{item.icon}</div>
                  <div className="medical-service-text">
                    <span className="medical-service-title">{item.title}</span>
                    <span className="medical-service-subtitle">{item.subtitle}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </Col>

        <Col xs={24} lg={11}>
          <Card className="medical-login-card">
            <div className="medical-login-header">
              <div className="medical-login-icon">
                <HeartOutlined style={{ fontSize: 24 }} />
              </div>
              <div>
                <div className="medical-login-title">用户登录</div>
                <div className="medical-login-subtitle">
                  请输入账号信息进入对应工作台，系统将按角色加载相应功能。
                </div>
              </div>
            </div>

            <div className="medical-login-chips">
              <div className="medical-login-chip">
                <span className="medical-login-chip-label">登录入口</span>
                <span className="medical-login-chip-value">统一工作台</span>
              </div>
              <div className="medical-login-chip">
                <span className="medical-login-chip-label">账号类型</span>
                <span className="medical-login-chip-value">患者 / 医生 / 管理员</span>
              </div>
              <div className="medical-login-chip">
                <span className="medical-login-chip-label">侧重点</span>
                <span className="medical-login-chip-value">预约与诊疗协同</span>
              </div>
            </div>

            <Form
              form={form}
              onFinish={handleSubmit}
              layout="vertical"
              size="large"
              className="medical-login-form"
            >
              <Form.Item
                name="phone"
                label="手机号"
                rules={[
                  { required: true, message: '请输入手机号' },
                  { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号' }
                ]}
              >
                <Input 
                  prefix={<PhoneOutlined />} 
                  placeholder="请输入手机号"
                  maxLength={11}
                />
              </Form.Item>

              <Form.Item
                name="password"
                label="密码"
                rules={[
                  { required: true, message: '请输入密码' },
                  { min: 5, message: '密码长度至少5位' }
                ]}
              >
                <Input.Password 
                  prefix={<LockOutlined />} 
                  placeholder="请输入密码"
                />
              </Form.Item>

              <Form.Item
                name="role"
                label="用户角色"
                rules={[{ required: true, message: '请选择用户角色' }]}
                initialValue="patient"
              >
                <Select placeholder="请选择用户角色">
                  <Option value="patient">患者</Option>
                  <Option value="doctor">医生</Option>
                  <Option value="pharmacist">药房工作人员</Option>
                  <Option value="admin">管理员</Option>
                </Select>
              </Form.Item>

              <Form.Item>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                >
                  登录
                </Button>
              </Form.Item>

              <div className="medical-login-footnote">
                <Space size={10} wrap align="center">
                  <TeamOutlined />
                  <span>没有账号？</span>
                  <Link to="/register">立即注册</Link>
                </Space>
              </div>

              <div className="medical-login-footnote" style={{ marginTop: 8 }}>
                <ClockCircleOutlined style={{ marginRight: 8 }} />
                适用于患者、医生、管理员与药房人员的统一入口。
              </div>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
