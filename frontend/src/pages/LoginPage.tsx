import React, { useState } from 'react'
import { Card, Form, Input, Button, Select, message, Row, Col, Divider } from 'antd'
import { UserOutlined, LockOutlined, PhoneOutlined, KeyOutlined, HeartFilled } from '@ant-design/icons'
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
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient')

  const handleSubmit = async (values: LoginForm) => {
    try {
      const resolvedRole = await login(values.phone, values.password, values.role)
      message.success('登录成功')
      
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

  // Helper values to easily populate forms during testing
  const populateCredentials = (role: UserRole) => {
    const creds = {
      admin: { phone: '13800138000', password: 'admin' },
      doctor: { phone: '13800138001', password: '123456' },
      pharmacist: { phone: '13500000001', password: '123456' },
      patient: { phone: '13600136001', password: '123456' },
    }
    const val = creds[role]
    form.setFieldsValue({
      phone: val.phone,
      password: val.password,
      role: role
    })
    setSelectedRole(role)
  }

  return (
    <div style={{ 
      minHeight: '100vh', 
      background: 'radial-gradient(circle at 10% 20%, rgba(13, 148, 136, 0.1) 0%, rgba(79, 70, 229, 0.05) 90%), #f8fafc',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '20px'
    }}>
      <Row justify="center" align="middle" style={{ width: '100%', maxWidth: '1100px' }} gutter={[32, 32]}>
        
        {/* Left Graphics Panel */}
        <Col xs={24} lg={12}>
          <div style={{ padding: '20px', color: '#1e293b' }}>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
              <span style={{ 
                background: 'linear-gradient(135deg, #0d9488, #4f46e5)', 
                color: 'white', 
                borderRadius: '8px', 
                padding: '8px 12px',
                fontSize: '18px',
                fontWeight: 'bold'
              }}>
                <HeartFilled />
              </span>
              <span style={{ fontSize: '20px', fontWeight: 800, letterSpacing: '0.05em', color: '#0f172a' }}>
                HOSPITAL SYSTEM
              </span>
            </div>
            
            <h1 style={{ 
              fontSize: '42px', 
              lineHeight: 1.2, 
              marginBottom: '20px', 
              fontWeight: 800,
              color: '#0f172a',
              background: 'linear-gradient(135deg, #0f172a 0%, #334155 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent'
            }}>
              智能化医疗服务体系
            </h1>
            
            <p style={{ fontSize: '16px', color: '#475569', marginBottom: '32px', maxWidth: '460px' }}>
              提供高效、安全的就医预约、AI辅助问诊、电子处方开具与药品发放全流程闭环管理系统。
            </p>
            
            <Row gutter={[16, 16]}>
              <Col span={12}>
                <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }} className="hover-up">
                  <div style={{ color: '#0d9488', fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>患者注册使用</div>
                  <div style={{ color: '#64748b', fontSize: '13px' }}>136手机号直接注册登录，即可挂号、问诊。</div>
                </div>
              </Col>
              <Col span={12}>
                <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px' }} className="hover-up">
                  <div style={{ color: '#4f46e5', fontSize: '18px', fontWeight: 'bold', marginBottom: '4px' }}>多端协同控制</div>
                  <div style={{ color: '#64748b', fontSize: '13px' }}>包含医生、管理员与药房端，分权协作。</div>
                </div>
              </Col>
            </Row>
          </div>
        </Col>
        
        {/* Right Form Card */}
        <Col xs={24} lg={12}>
          <Card
            className="glass-card"
            style={{
              maxWidth: '440px',
              margin: '0 auto',
              borderRadius: '20px',
              border: '1px solid rgba(255,255,255,0.7)',
              boxShadow: '0 20px 40px -15px rgba(0,0,0,0.05)'
            }}
            bodyStyle={{ padding: '40px 32px' }}
          >
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <h2 style={{ margin: 0, color: '#0f172a', fontWeight: 800, fontSize: '24px' }}>用户登录</h2>
              <p style={{ margin: '8px 0 0 0', color: '#64748b', fontSize: '14px' }}>
                选择角色并登录您的工作台
              </p>
            </div>
            
            <Form
              form={form}
              onFinish={handleSubmit}
              layout="vertical"
              size="large"
            >
              <Form.Item
                name="role"
                label="登录角色"
                rules={[{ required: true, message: '请选择登录角色' }]}
                initialValue="patient"
              >
                <Select 
                  placeholder="请选择登录角色" 
                  value={selectedRole}
                  onChange={(v) => setSelectedRole(v as UserRole)}
                >
                  <Option value="patient">患者</Option>
                  <Option value="doctor">医生</Option>
                  <Option value="pharmacist">药房工作人员</Option>
                  <Option value="admin">管理员</Option>
                </Select>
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
                  prefix={<PhoneOutlined style={{ color: '#0d9488' }} />} 
                  placeholder="请输入手机号"
                  maxLength={11}
                />
              </Form.Item>

              <Form.Item
                name="password"
                label="密码"
                rules={[
                  { required: true, message: '请输入密码' },
                  { min: 4, message: '密码长度太短' }
                ]}
              >
                <Input.Password 
                  prefix={<LockOutlined style={{ color: '#0d9488' }} />} 
                  placeholder="请输入密码"
                />
              </Form.Item>

              <Form.Item style={{ marginTop: '32px' }}>
                <Button
                  type="primary"
                  htmlType="submit"
                  loading={loading}
                  block
                  className="btn-glow-teal"
                  style={{ 
                    height: '45px',
                    fontSize: '15px',
                    fontWeight: 'bold',
                    border: 'none',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #0d9488 0%, #0d9488 100%)'
                  }}
                >
                  登录
                </Button>
              </Form.Item>

              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <span style={{ color: '#64748b' }}>还没有账号？</span>
                <Link to="/register" style={{ marginLeft: '8px', color: '#0d9488', fontWeight: 600 }}>
                  立即注册
                </Link>
              </div>

              {/* Fast Testing Panel */}
              <Divider style={{ margin: '24px 0 16px 0', fontSize: '12px', color: '#94a3b8' }}>
                <KeyOutlined /> 快速填入演示账号
              </Divider>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' }}>
                <Button size="small" type="dashed" onClick={() => populateCredentials('patient')}>患者</Button>
                <Button size="small" type="dashed" onClick={() => populateCredentials('doctor')}>医生</Button>
                <Button size="small" type="dashed" onClick={() => populateCredentials('pharmacist')}>药房</Button>
                <Button size="small" type="dashed" onClick={() => populateCredentials('admin')}>管理员</Button>
              </div>
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
