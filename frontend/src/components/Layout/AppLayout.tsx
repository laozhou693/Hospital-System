import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { useAuthStore } from '../../stores/authStore'
import { Layout, Menu, Button, Avatar, Dropdown, Space } from 'antd'
import {
  UserOutlined,
  CalendarOutlined,
  MedicineBoxOutlined,
  DashboardOutlined,
  LogoutOutlined,
  SettingOutlined,
  RobotOutlined,
  FileTextOutlined,
  TeamOutlined,
  ScheduleOutlined,
  UserSwitchOutlined,
  DatabaseOutlined,
  DollarOutlined,
  HeartFilled
} from '@ant-design/icons'

const { Header, Sider, Content } = Layout

interface AppLayoutProps {
  children?: React.ReactNode
}

export default function AppLayout({ children }: AppLayoutProps) {
  const { user, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = async () => {
    await logout()
    navigate('/login')
  }

  const getRoleDisplayName = (role?: string) => {
    switch (role) {
      case 'admin':
        return '管理员'
      case 'doctor':
        return '医生'
      case 'patient':
        return '患者'
      case 'pharmacist':
        return '药房工作人员'
      default:
        return '用户'
    }
  }

  const getMenuItems = () => {
    switch (user?.role) {
      case 'patient':
        return [
          {
            key: '/patient',
            icon: <DashboardOutlined />,
            label: '首页',
            onClick: () => navigate('/patient')
          },
          {
            key: '/patient/appointment',
            icon: <CalendarOutlined />,
            label: '预约医生',
            onClick: () => navigate('/patient/appointment')
          },
          {
            key: '/patient/ai-consult',
            icon: <RobotOutlined />,
            label: 'AI问诊',
            onClick: () => navigate('/patient/ai-consult')
          },
          {
            key: '/patient/prescriptions',
            icon: <MedicineBoxOutlined />,
            label: '我的药单',
            onClick: () => navigate('/patient/prescriptions')
          },
          {
            key: '/patient/profile',
            icon: <UserOutlined />,
            label: '个人资料',
            onClick: () => navigate('/patient/profile')
          }
        ]
      case 'doctor':
        return [
          {
            key: '/doctor',
            icon: <DashboardOutlined />,
            label: '工作台',
            onClick: () => navigate('/doctor')
          },
          {
            key: '/doctor/appointments',
            icon: <CalendarOutlined />,
            label: '预约管理',
            onClick: () => navigate('/doctor/appointments')
          },
          {
            key: '/doctor/prescriptions',
            icon: <FileTextOutlined />,
            label: '开具处方',
            onClick: () => navigate('/doctor/prescriptions')
          },
          {
            key: '/doctor/records',
            icon: <FileTextOutlined />,
            label: '病例管理',
            onClick: () => navigate('/doctor/records')
          },
        ]
      case 'admin':
        return [
          {
            key: '/admin',
            icon: <DashboardOutlined />,
            label: '控制台',
            onClick: () => navigate('/admin')
          },
          {
            key: '/admin/users',
            icon: <UserSwitchOutlined />,
            label: '用户审核',
            onClick: () => navigate('/admin/users')
          },
          {
            key: '/admin/all-users',
            icon: <TeamOutlined />,
            label: '用户管理',
            onClick: () => navigate('/admin/all-users')
          },
          // 移除不存在的“排班管理/账号管理”菜单项
        ]
      case 'pharmacist':
        return [
          {
            key: '/pharmacy',
            icon: <DashboardOutlined />,
            label: '药房管理',
            onClick: () => navigate('/pharmacy')
          },
          {
            key: '/pharmacy/inventory',
            icon: <DatabaseOutlined />,
            label: '药品库存',
            onClick: () => navigate('/pharmacy/inventory')
          },
          {
            key: '/pharmacy/prescriptions',
            icon: <FileTextOutlined />,
            label: '处方配药',
            onClick: () => navigate('/pharmacy/prescriptions')
          },
          {
            key: '/pharmacy/prices',
            icon: <DollarOutlined />,
            label: '价格调整',
            onClick: () => navigate('/pharmacy/prices')
          }
        ]
      default:
        return []
    }
  }

  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料',
      onClick: () => {
        switch (user?.role) {
          case 'patient':
            navigate('/patient/profile')
            break
          default:
            // 其他角色可以添加对应的个人资料页面
            break
        }
      }
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      onClick: handleLogout
    }
  ]

  return (
    <Layout style={{ minHeight: '100vh', background: '#f8fafc' }}>
      <Sider
        width={240}
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          background: '#fff',
          borderRight: '1px solid #e2e8f0',
          boxShadow: '4px 0 24px 0 rgba(148, 163, 184, 0.05)'
        }}
      >
        <div style={{
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          padding: '0 24px',
          borderBottom: '1px solid #e2e8f0',
          background: '#fff'
        }}>
          <span style={{ 
            background: 'linear-gradient(135deg, #0d9488, #0f766e)',
            color: 'white',
            borderRadius: '6px',
            width: '32px',
            height: '32px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '16px',
            fontWeight: 'bold',
            boxShadow: '0 4px 10px rgba(13, 148, 136, 0.3)'
          }}>
            <HeartFilled />
          </span>
          <h1 style={{
            color: '#0f172a',
            margin: 0,
            fontSize: '16px',
            fontWeight: 800,
            letterSpacing: '0.5px'
          }}>
            健康管理中心
          </h1>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[location.pathname]}
          items={getMenuItems()}
          style={{ 
            borderRight: 0, 
            padding: '12px 8px',
            background: '#fff'
          }}
          className="scroll-premium"
        />
      </Sider>

      <Layout style={{ marginLeft: 240, background: '#f8fafc' }}>
        <Header
          style={{
            padding: '0 32px',
            background: '#fff',
            borderBottom: '1px solid #e2e8f0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: '64px',
            boxShadow: '0 1px 2px 0 rgba(0, 0, 0, 0.01)'
          }}
        >
          <div>
            <span style={{ 
              color: '#0f172a', 
              fontSize: '18px', 
              fontWeight: 700 
            }}>
              {getRoleDisplayName(user?.role)}工作台
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <Space size="middle">
              <Avatar 
                icon={<UserOutlined />} 
                style={{ 
                  backgroundColor: '#f0fdfa', 
                  color: '#0d9488',
                  border: '1px solid #99f6e4'
                }}
              />
              <Dropdown
                menu={{ items: userMenuItems }}
                placement="bottomRight"
                arrow
              >
                <Button 
                  type="text" 
                  style={{ 
                    height: 'auto',
                    padding: '4px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    fontWeight: 600,
                    color: '#1e293b'
                  }}
                >
                  {user?.name}
                  <span style={{ 
                    marginLeft: '6px', 
                    color: '#64748b', 
                    fontSize: '12px',
                    fontWeight: 'normal',
                    backgroundColor: '#f1f5f9',
                    padding: '2px 8px',
                    borderRadius: '9999px'
                  }}>
                    {getRoleDisplayName(user?.role)}
                  </span>
                </Button>
              </Dropdown>
            </Space>
          </div>
        </Header>

        <Content
          style={{
            margin: '28px',
            padding: '28px',
            background: '#fff',
            borderRadius: '16px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
            minHeight: 'calc(100vh - 120px)'
          }}
        >
          {children || <Outlet />}
        </Content>
      </Layout>
    </Layout>
  )
}
