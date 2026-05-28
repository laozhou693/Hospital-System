import React, { useState } from 'react'
import { Card, Form, Input, Button, Select, message, Row, Col, Divider } from 'antd'
import { UserOutlined, LockOutlined, PhoneOutlined, HeartFilled, CheckCircleOutlined, UserAddOutlined } from '@ant-design/icons'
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
  const [selectedRole, setSelectedRole] = useState<UserRole>('patient')

  const handleSubmit = async (values: RegisterForm) => {
    try {
      await register({
        phone: values.phone,
        password: values.password,
        name: values.name,
        role: values.role
      })
      
      message.success('注册成功！请等待管理员审核（医生和药房工作人员需要审核）')
      
      if (values.role === 'patient' || values.role === 'admin') {
        navigate('/login')
      } else {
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

  // Pre-populate credentials helper text for registration
  const getHelperText = (role: UserRole) => {
    switch (role) {
      case 'patient':
        return '患者手机号建议从 13600136001 开始，姓名用 test 加数字（如 test1），密码为 123456。'
      case 'doctor':
        return '医生手机号建议从 13800138001 开始，密码为 123456，注册后需管理员审核。'
      case 'pharmacist':
        return '药房人员手机号建议 13500000001 到 13500000005，密码为 123456，注册后需管理员审核。'
      default:
        return ''
    }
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
        
        {/* Left Info Panel */}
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
              创建您的健康账户
            </h1>
            
            <p style={{ fontSize: '16px', color: '#475569', marginBottom: '32px', maxWidth: '460px' }}>
              注册成为本系统的用户。医生与药房账户需由系统管理员在后台审核通过后方可登录。
            </p>
            
            <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '24px' }} className="hover-up">
              <h3 style={{ marginBottom: '16px', color: '#0f172a', fontWeight: 'bold' }}>注册与审核规则</h3>
              <ul style={{ textAlign: 'left', paddingLeft: '20px', color: '#475569', lineHeight: '2' }}>
                <li><CheckCircleOutlined style={{ color: '#0d9488', marginRight: '8px' }} /> <strong>患者用户</strong>：注册后立即激活，可直接登录。</li>
                <li><CheckCircleOutlined style={{ color: '#0d9488', marginRight: '8px' }} /> <strong>医生/药房端</strong>：注册后处于待审状态，需管理员审核。</li>
                <li><CheckCircleOutlined style={{ color: '#0d9488', marginRight: '8px' }} /> <strong>演示账号</strong>：请参照右下侧规则填入以获得最佳测试效果。</li>
              </ul>
            </div>
          </div>
        </Col>
        
        {/* Right Form Card */}
        <Col xs={24} lg={12}>
          <Card
            className="glass-card"
            style={{
              maxWidth: '460px',
              margin: '0 auto',
              borderRadius: '20px',
              border: '1px solid rgba(255,255,255,0.7)',
              boxShadow: '0 20px 40px -15px rgba(0,0,0,0.05)'
            }}
            bodyStyle={{ padding: '40px 32px' }}
          >
            <div style={{ textAlign: 'center', marginBottom: '32px' }}>
              <h2 style={{ margin: 0, color: '#0f172a', fontWeight: 800, fontSize: '24px' }}>用户注册</h2>
              <p style={{ margin: '8px 0 0 0', color: '#64748b', fontSize: '14px' }}>
                快速加入我们，开启便捷就医通道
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
                label="用户角色"
                rules={[{ required: true, message: '请选择用户角色' }]}
                initialValue="patient"
              >
                <Select placeholder="请选择用户角色" onChange={(v) => setSelectedRole(v as UserRole)}>
                  <Option value="patient">患者</Option>
                  <Option value="doctor">医生</Option>
                  <Option value="pharmacist">药房工作人员</Option>
                </Select>
              </Form.Item>

              <Form.Item
                name="name"
                label="姓名"
                rules={[
                  { required: true, message: '请输入姓名' },
                  { min: 2, message: '姓名至少2个字符' }
                ]}
              >
                <Input 
                  prefix={<UserOutlined style={{ color: '#0d9488' }} />} 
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
                  { min: 5, message: '密码长度至少5位' }
                ]}
              >
                <Input.Password 
                  prefix={<LockOutlined style={{ color: '#0d9488' }} />} 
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
                  prefix={<LockOutlined style={{ color: '#0d9488' }} />} 
                  placeholder="请再次输入密码"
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
                  注册
                </Button>
              </Form.Item>

              <div style={{ textAlign: 'center', marginTop: '16px' }}>
                <span style={{ color: '#64748b' }}>已有账号？</span>
                <Link to="/login" style={{ marginLeft: '8px', color: '#0d9488', fontWeight: 600 }}>
                  立即登录
                </Link>
              </div>

              {/* Guide/Instruction for testing */}
              {selectedRole && (
                <div style={{ 
                  marginTop: '24px', 
                  padding: '12px 16px', 
                  borderRadius: '8px', 
                  background: '#f0fdfa', 
                  border: '1px dashed #99f6e4',
                  fontSize: '12px',
                  color: '#0d9488',
                  lineHeight: '1.5'
                }}>
                  <strong>测试指南：</strong>{getHelperText(selectedRole)}
                </div>
              )}
            </Form>
          </Card>
        </Col>
      </Row>
    </div>
  )
}
