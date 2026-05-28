import React, { useState, useEffect } from 'react'
import {
  Card,
  Row,
  Col,
  Statistic,
  Calendar,
  List,
  Tag,
  Space,
  Button,
  Avatar,
  Badge,
  Timeline,
  Empty,
  Tooltip
} from 'antd'
import {
  CalendarOutlined,
  UserOutlined,
  MedicineBoxOutlined,
  ClockCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  UsergroupAddOutlined,
  FileTextOutlined,
  SmileOutlined,
  TeamOutlined,
  FormOutlined
} from '@ant-design/icons'
import api from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

export default function DoctorDashboard() {
  const { user } = useAuthStore()
  const [todayAppointments, setTodayAppointments] = useState<any[]>([])
  const [upcomingAppointments, setUpcomingAppointments] = useState<any[]>([])
  const [recentPrescriptions, setRecentPrescriptions] = useState<any[]>([])
  const [statistics, setStatistics] = useState({
    todayAppointments: 0,
    weekAppointments: 0,
    pendingPrescriptions: 0,
    totalPatients: 0
  })
  const [loading, setLoading] = useState(true)

  // 获取今日预约
  const fetchTodayAppointments = async () => {
    try {
      const today = dayjs().format('YYYY-MM-DD')
      const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD')
      const res = await api.get(`/appointments/doctor/${user?.id}`, {
        params: {
          date_from: today,
          date_to: tomorrow
        }
      })
      setTodayAppointments(Array.isArray(res.data) ? res.data : [])
    } catch (error) {
      console.error('Error fetching today appointments:', error)
      setTodayAppointments([])
    }
  }

  // 获取近期预约
  const fetchUpcomingAppointments = async () => {
    try {
      const tomorrow = dayjs().add(1, 'day').format('YYYY-MM-DD')
      const nextWeek = dayjs().add(8, 'day').format('YYYY-MM-DD')
      const res = await api.get(`/appointments/doctor/${user?.id}`, {
        params: {
          date_from: tomorrow,
          date_to: nextWeek
        }
      })
      setUpcomingAppointments(Array.isArray(res.data) ? res.data : [])
    } catch (error) {
      console.error('Error fetching upcoming appointments:', error)
      setUpcomingAppointments([])
    }
  }

  // 获取近期处方
  const fetchRecentPrescriptions = async () => {
    try {
      const res = await api.get('/api/doctor/prescriptions', { params: { doctor_id: user?.id } })
      setRecentPrescriptions(res.data.slice(0, 5) || [])
    } catch (error) {
      console.error('Error fetching recent prescriptions:', error)
      setRecentPrescriptions([])
    }
  }

  // 获取统计数据
  const fetchStatistics = async () => {
    try {
      const res = await api.get('/api/stats/doctor', { params: { doctor_id: user?.id } })
      setStatistics(res.data)
    } catch (error) {
      console.error('Error fetching statistics:', error)
    }
  }

  // 获取预约时间段
  const getAppointmentTime = (time: string) => {
    return time
  }

  // 获取预约状态标签
  const getAppointmentStatus = (status: string) => {
    const statusMap = {
      scheduled: { color: 'processing', text: '已预约' },
      completed: { color: 'success', text: '已完成' },
      cancelled: { color: 'error', text: '已取消' }
    }
    const statusInfo = statusMap[status as keyof typeof statusMap]
    return <Tag color={statusInfo?.color} className="rounded-full px-2">{statusInfo?.text}</Tag>
  }

  // 获取处方状态标签
  const getPrescriptionStatus = (status: string) => {
    const statusMap = {
      pending: { color: 'orange', text: '待支付' },
      paid: { color: 'processing', text: '已支付' },
      dispensed: { color: 'success', text: '已发药' }
    }
    const statusInfo = statusMap[status as keyof typeof statusMap]
    return <Tag color={statusInfo?.color} className="rounded-full px-2">{statusInfo?.text}</Tag>
  }

  useEffect(() => {
    const loadData = async () => {
      setLoading(true)
      await Promise.all([
        fetchTodayAppointments(),
        fetchUpcomingAppointments(),
        fetchRecentPrescriptions(),
        fetchStatistics()
      ])
      setLoading(false)
    }

    loadData()
  }, [user?.id])

  // 获取日历事件
  const getCalendarEvents = () => {
    const events = upcomingAppointments.map(appointment => ({
      date: appointment.appointment_date,
      content: (
        <div className="text-[11px] truncate">
          <Badge status="processing" text={`${getAppointmentTime(appointment.appointment_time)} ${appointment.patient_name}`} />
        </div>
      )
    }))
    return events
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-indigo-800 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
        <div className="absolute right-10 bottom-[-30px] text-white/5 text-9xl font-black select-none pointer-events-none">
          Doctor
        </div>
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Avatar 
              size={64} 
              className="bg-teal-100 text-teal-800 font-bold border-2 border-teal-500/20 shadow-inner flex items-center justify-center text-2xl"
            >
              {user?.name?.substring(0, 2) || 'Dr'}
            </Avatar>
            <div>
              <h1 className="text-2xl font-bold text-white mb-1">
                欢迎回来，{user?.name || '医生'} 医生！
              </h1>
              <p className="text-teal-100/80 text-sm flex items-center gap-1.5">
                <SmileOutlined /> 今天您有 <span className="font-bold text-white underline">{statistics.todayAppointments}</span> 个患者预约。请妥善安排问诊时间。
              </p>
            </div>
          </div>
          <div className="bg-white/10 backdrop-blur-md px-4 py-2.5 rounded-xl border border-white/10 text-right md:text-left">
            <div className="text-teal-200 text-xs uppercase tracking-wider font-semibold">今日日期</div>
            <div className="text-sm font-bold mt-0.5">{dayjs().format('YYYY年MM月DD日 dddd')}</div>
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-teal-50 to-white">
            <Statistic
              title={<span className="text-teal-700 font-medium">今日预约</span>}
              value={statistics.todayAppointments}
              prefix={<CalendarOutlined className="text-teal-600 mr-1" />}
              valueStyle={{ color: '#0d9488', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-indigo-50 to-white">
            <Statistic
              title={<span className="text-indigo-700 font-medium">本周预约</span>}
              value={statistics.weekAppointments}
              prefix={<UsergroupAddOutlined className="text-indigo-600 mr-1" />}
              valueStyle={{ color: '#4f46e5', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-amber-50 to-white">
            <Statistic
              title={<span className="text-amber-700 font-medium">待配药处方</span>}
              value={statistics.pendingPrescriptions}
              prefix={<MedicineBoxOutlined className="text-amber-600 mr-1" />}
              valueStyle={{ color: '#d97706', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-br from-purple-50 to-white">
            <Statistic
              title={<span className="text-purple-700 font-medium">总就诊人数</span>}
              value={statistics.totalPatients}
              prefix={<TeamOutlined className="text-purple-600 mr-1" />}
              valueStyle={{ color: '#7c3aed', fontWeight: 700 }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[24, 24]}>
        {/* 今日预约 */}
        <Col xs={24} lg={12}>
          <Card
            className="shadow-sm rounded-xl border border-gray-100 h-[480px] overflow-y-auto"
            title={
              <div className="flex justify-between items-center w-full">
                <span className="flex items-center gap-2 text-gray-800 font-bold">
                  <ClockCircleOutlined className="text-teal-600" />
                  <span>今日门诊预约</span>
                </span>
                <Badge count={todayAppointments.length} className="site-badge-count-4" style={{ backgroundColor: '#0d9488' }} />
              </div>
            }
          >
            {todayAppointments.length > 0 ? (
              <Timeline className="mt-2 pr-2">
                {todayAppointments.map(appointment => (
                  <Timeline.Item
                    key={appointment.id}
                    color="teal"
                    dot={<ClockCircleOutlined className="text-teal-600 text-base" />}
                  >
                    <div className="bg-gray-50/50 hover:bg-teal-50/20 p-3 rounded-lg border border-gray-100 transition-all duration-200">
                      <div className="flex justify-between items-start mb-1.5">
                        <span className="font-bold text-gray-800 text-sm">{getAppointmentTime(appointment.appointment_time)}</span>
                        <Tag color={appointment.status === 'scheduled' ? 'processing' : 'default'} className="m-0 rounded text-[10px]">
                          {appointment.status === 'scheduled' ? '候诊中' : appointment.status}
                        </Tag>
                      </div>
                      <div className="flex items-center gap-2 mb-1">
                        <Avatar size="small" icon={<UserOutlined />} className="bg-teal-700 text-white" />
                        <span className="font-semibold text-teal-900">{appointment.patient_name}</span>
                      </div>
                      <div className="text-xs text-gray-400">
                        联系电话: <span className="font-mono text-gray-600">{appointment.patient_phone}</span>
                      </div>
                      {appointment.notes && (
                        <div className="text-xs text-gray-500 mt-1 bg-white p-1.5 rounded border border-dashed border-gray-100">
                          患者诉求: {appointment.notes}
                        </div>
                      )}
                    </div>
                  </Timeline.Item>
                ))}
              </Timeline>
            ) : (
              <div className="h-full flex items-center justify-center">
                <Empty description="今日暂无挂号预约" />
              </div>
            )}
          </Card>
        </Col>

        {/* 预约日历 */}
        <Col xs={24} lg={12}>
          <Card
            className="shadow-sm rounded-xl border border-gray-100 h-[480px]"
            title={
              <span className="flex items-center gap-2 text-gray-800 font-bold">
                <CalendarOutlined className="text-teal-600" />
                <span>排班与预约看板</span>
              </span>
            }
          >
            <div className="doctor-calendar-wrapper">
              <Calendar
                fullscreen={false}
                dateCellRender={(date) => {
                  const events = getCalendarEvents().filter(
                    event => event.date === date.format('YYYY-MM-DD')
                  )
                  return (
                    <div className="mt-1">
                      {events.slice(0, 2).map((event, index) => (
                        <div key={index}>{event.content}</div>
                      ))}
                      {events.length > 2 && (
                        <div className="text-[9px] text-teal-600 font-bold font-mono pl-1">+{events.length - 2} 更多</div>
                      )}
                    </div>
                  )
                }}
              />
            </div>
          </Card>
        </Col>
      </Row>

      {/* 近期预约和处方 */}
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={12}>
          <Card
            className="shadow-sm rounded-xl border border-gray-100 max-h-[460px] overflow-y-auto"
            title={
              <span className="flex items-center gap-2 text-gray-800 font-bold">
                <UserOutlined className="text-indigo-600" />
                <span>近期门诊记录</span>
              </span>
            }
          >
            <List
              dataSource={upcomingAppointments}
              renderItem={appointment => (
                <List.Item className="hover:bg-gray-50/50 px-3 rounded-lg transition-colors border-b border-gray-100 py-3">
                  <List.Item.Meta
                    avatar={<Avatar className="bg-indigo-100 text-indigo-800 font-semibold" icon={<UserOutlined />} />}
                    title={
                      <div className="flex justify-between items-center">
                        <span className="font-semibold text-gray-800">{appointment.patient_name}</span>
                        {getAppointmentStatus(appointment.status)}
                      </div>
                    }
                    description={
                      <div className="space-y-1 mt-1 text-xs text-gray-500">
                        <div>时间: <span className="font-medium text-gray-700">{appointment.appointment_date} {appointment.appointment_time}</span></div>
                        <div>电话: <span className="font-mono text-gray-600">{appointment.patient_phone}</span></div>
                        {appointment.notes && (
                          <div className="bg-gray-100/50 p-1 rounded text-gray-500">备注: {appointment.notes}</div>
                        )}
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
            className="shadow-sm rounded-xl border border-gray-100 max-h-[460px] overflow-y-auto"
            title={
              <span className="flex items-center gap-2 text-gray-800 font-bold">
                <FileTextOutlined className="text-amber-600" />
                <span>开具处方存根</span>
              </span>
            }
          >
            <List
              dataSource={recentPrescriptions}
              renderItem={prescription => (
                <List.Item className="hover:bg-gray-50/50 px-3 rounded-lg transition-colors border-b border-gray-100 py-3">
                  <List.Item.Meta
                    avatar={<Avatar className="bg-amber-100 text-amber-800" icon={<MedicineBoxOutlined />} />}
                    title={
                      <div className="flex justify-between items-center">
                        <span className="font-mono font-semibold text-teal-800">处方 #{prescription.id}</span>
                        {getPrescriptionStatus(prescription.status)}
                      </div>
                    }
                    description={
                      <div className="space-y-1 mt-1 text-xs text-gray-500">
                        <div className="flex justify-between text-gray-700 font-semibold">
                          <span>患者: {prescription.patient_name}</span>
                          <span className="text-rose-600 font-mono">¥{prescription.total_price?.toFixed(2)}</span>
                        </div>
                        <div className="text-[11px] text-gray-400">
                          开具时间: {dayjs(prescription.created_at).format('YYYY-MM-DD HH:mm')}
                        </div>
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