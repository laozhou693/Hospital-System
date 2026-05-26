import React from 'react'
import { Card, Form, Input, Button, Select, message, Row, Col, Tag, Space } from 'antd'
import { UserOutlined, LockOutlined, PhoneOutlined, UserAddOutlined, SafetyCertificateOutlined, TeamOutlined, CheckCircleOutlined, ClockCircleOutlined } from '@ant-design/icons'
import { useNavigate, Link } from 'react-router-dom'
import { useAuthStore } from '../stores/authStore'

const { Option } = Select

type UserRole = 'patient' | 'doctor' | 'admin' | 'pharmacist'

interface RegisterForm {
  phone: string
  password: string
  confirmPassword: string
  name: string
  role: UserRole
}

export default function RegisterPage() {
  const [form] = Form.useForm<RegisterForm>()
  const { register, loading } = useAuthStore()
  const navigate = useNavigate()

  const highlights = [
    { title: '患者可直接注册', subtitle: '快速进入预约和问诊流程', icon: <CheckCircleOutlined /> },
    { title: '医生与药房需审核', subtitle: '保证院内账号安全合规', icon: <ClockCircleOutlined /> },
    { title: '统一医院入口', subtitle: '一个账号对应一个工作角色', icon: <TeamOutlined /> },
  ]

  const handleSubmit = async (values: RegisterForm) => {
    try {
      await register({
        phone: values.phone,
        password: values.password,
        name: values.name,
        role: values.role
      })
      
      message.success('注册成功！请等待管理员审核（医生和药房工作人员需要审核）')
      
      // 根据角色跳转到登录页面或对应页面
      if (values.role === 'patient' || values.role === 'admin') {
        // 患者和管理员可以直接登录
        navigate('/login')
      } else {
        // 医生和药房工作人员需要审核
        message.info('您的账号正在审核中，审核通过后即可登录')
        navigate('/login')
      }
    } catch (error: any) {
      message.error(error.message || '注册失败')
    }
  }

  const validatePassword = (_: any, value: string) => {
    const password = form.getFieldValue('password')
    if (value && value !== password) {
      return Promise.reject(new Error('两次输入的密码不一致'))
    }
    return Promise.resolve()
  }

  return (
    <div className="medical-login-page fade-in">
      <Row align="middle" gutter={[24, 24]} style={{ width: '100%', maxWidth: '1440px', margin: '0 auto' }}>
        <Col xs={24} lg={13}>
          <section className="medical-brand-panel">
            <Tag className="medical-brand-badge" icon={<SafetyCertificateOutlined />}>
              注册新账户
            </Tag>
            <h1 className="medical-brand-title">
              创建医院系统账户，
              <br />
              进入对应的医疗工作流。
            </h1>
            <p className="medical-brand-desc">
              患者、医生、管理员和药房工作人员都在同一平台协作。按照角色注册后，系统会自动分配不同的工作入口和权限。
            </p>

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
                <UserAddOutlined style={{ fontSize: 24 }} />
              </div>
              <div>
                <div className="medical-login-title">用户注册</div>
                <div className="medical-login-subtitle">
                  填写基本信息后即可创建账号，医生和药房工作人员将进入审核流程。
                </div>
              </div>
            </div>

            <div className="medical-login-chips">
              <div className="medical-login-chip">
                <span className="medical-login-chip-label">患者</span>
                <span className="medical-login-chip-value">可直接注册</span>
              </div>
              <div className="medical-login-chip">
                <span className="medical-login-chip-label">医生/药房</span>
                <span className="medical-login-chip-value">需管理员审核</span>
              </div>
              <div className="medical-login-chip">
                <span className="medical-login-chip-label">管理员</span>
                <span className="medical-login-chip-value">系统预置或创建</span>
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
                name="name"
                label="姓名"
                rules={[
                  { required: true, message: '请输入姓名' },
                  { min: 2, message: '姓名至少2个字符' }
                ]}
              >
                <Input 
                  prefix={<UserOutlined />} 
                  placeholder="请输入姓名"
                />
              </Form.Item>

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
                name="confirmPassword"
                label="确认密码"
                dependencies={['password']}
                rules={[
                  { required: true, message: '请确认密码' },
                  { validator: validatePassword }
                ]}
              >
                <Input.Password 
                  prefix={<LockOutlined />} 
                  placeholder="请再次输入密码"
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
                  注册
                </Button>
              </Form.Item>

              <div className="medical-login-footnote">
                <Space size={10} wrap align="center">
                  <span>已有账号？</span>
                  <Link to="/login">立即登录</Link>
                </Space>
              </div>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
