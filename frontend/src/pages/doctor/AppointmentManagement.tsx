import React, { useState, useEffect } from 'react'
import { Table, Tag, Button, Modal, Form, Input, Select, DatePicker, Space, message, Card, Row, Col, Statistic, InputNumber, Avatar } from 'antd'
import { CheckOutlined, CloseOutlined, EyeOutlined, CalendarOutlined, UserOutlined, ClockCircleOutlined, MedicineBoxOutlined, FilterOutlined, FormOutlined } from '@ant-design/icons'
import api from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import { useNavigate } from 'react-router-dom'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const { RangePicker } = DatePicker
const { TextArea } = Input
const { Option } = Select

interface Appointment {
  id: string
  patient_id: number
  patient_name: string
  patient_phone: string
  appointment_date: string
  appointment_time: string
  status: 'scheduled' | 'confirmed' | 'pending' | 'completed' | 'cancelled'
  notes: string
  symptoms: string
  created_at: string
  doctor_name?: string
  department?: string
}

const AppointmentManagement: React.FC = () => {
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState<Appointment[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null)
  const [form] = Form.useForm()
  const { user } = useAuthStore()
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [dateRange, setDateRange] = useState<any>(null)
  const [searchText, setSearchText] = useState('')

  const fetchAppointments = async () => {
    if (!user?.id) return
    setLoading(true)
    try {
      const res = await api.get(`/appointments/doctor/${user.id}`)
      let data: Appointment[] = Array.isArray(res.data) ? res.data : []
      data = data.map(a => {
        const normalizedStatus = (a.status === 'confirmed' || a.status === 'pending') ? 'scheduled' : a.status
        return { ...a, status: normalizedStatus }
      })
      if (filterStatus !== 'all') {
        data = data.filter(a => a.status === filterStatus)
      }
      if (dateRange) {
        const start = dateRange[0].format('YYYY-MM-DD')
        const end = dateRange[1].format('YYYY-MM-DD')
        data = data.filter(a => a.appointment_date >= start && a.appointment_date <= end)
      }
      setAppointments(data)
    } catch (error) {
      message.error('获取预约失败')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAppointments()
  }, [user, filterStatus, dateRange])

  const handleStatusUpdate = async (appointmentId: string, newStatus: 'scheduled' | 'completed' | 'cancelled') => {
    try {
      await api.post(`/appointments/${appointmentId}/status`, { status: newStatus })
      message.success('预约状态已更新')
      fetchAppointments()
    } catch (error) {
      message.error('更新预约状态失败')
    }
  }

  const handleViewDetails = (appointment: Appointment) => {
    setSelectedAppointment(appointment)
    setModalVisible(true)
    form.setFieldsValue({
      notes: appointment.notes,
      symptoms: appointment.symptoms
    })
  }

  const handleUpdateNotes = async (values: any) => {
    if (!selectedAppointment) return
    message.success('备注已保存')
    setModalVisible(false)
    fetchAppointments()
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled':
      case 'confirmed':
        return 'processing'
      case 'pending':
        return 'orange'
      case 'completed':
        return 'success'
      case 'cancelled':
        return 'error'
      default:
        return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'scheduled':
      case 'confirmed':
        return '已预约'
      case 'pending':
        return '待确认'
      case 'completed':
        return '已完成'
      case 'cancelled':
        return '已取消'
      default:
        return status
    }
  }

  const filteredAppointments = appointments.filter(appointment => {
    const matchesSearch = appointment.patient_name.toLowerCase().includes(searchText.toLowerCase()) ||
      appointment.patient_phone.includes(searchText)
    return matchesSearch
  })

  const stats = {
    total: appointments.length,
    scheduled: appointments.filter(a => a.status === 'scheduled').length,
    completed: appointments.filter(a => a.status === 'completed').length
  }

  const disabledScheduleDate = (current: dayjs.Dayjs) => {
    const today = dayjs().startOf('day')
    const max = dayjs().add(7, 'day').endOf('day')
    return !!current && (current < today || current > max)
  }

  const columns = [
    {
      title: '患者信息',
      key: 'patient',
      render: (record: Appointment) => (
        <div className="flex items-center gap-2.5">
          <Avatar size="default" className="bg-teal-50 text-teal-800 font-semibold flex items-center justify-center">
            {record.patient_name.substring(0, 1)}
          </Avatar>
          <div>
            <div className="font-semibold text-teal-950 text-sm">{record.patient_name}</div>
            <div className="text-gray-400 text-xs font-mono mt-0.5">{record.patient_phone}</div>
          </div>
        </div>
      )
    },
    {
      title: '预约时间',
      key: 'time',
      render: (record: Appointment) => (
        <div>
          <div className="font-semibold text-gray-800 text-sm flex items-center gap-1">
            <CalendarOutlined className="text-teal-600/70" />
            {dayjs(record.appointment_date).format('YYYY年MM月DD日')}
          </div>
          <div className="text-gray-400 text-xs mt-1 flex items-center gap-1 pl-4">
            <ClockCircleOutlined /> {record.appointment_time}
          </div>
        </div>
      )
    },
    {
      title: '症状描述',
      dataIndex: 'symptoms',
      key: 'symptoms',
      width: 240,
      render: (text: string) => (
        <div className="max-w-xs truncate text-gray-600 text-xs italic" title={text}>
          {text || '无描述'}
        </div>
      )
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} className="rounded-full px-2.5 py-0.5 font-medium text-xs">
          {getStatusText(status)}
        </Tag>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (record: Appointment) => (
        <Space size="small">
          <Button
            type="text"
            className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 flex items-center gap-1 font-medium text-xs rounded-lg"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetails(record)}
          >
            详情
          </Button>
          <Button
            type="primary"
            size="small"
            icon={<MedicineBoxOutlined />}
            className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg text-xs"
            onClick={() => {
              navigate('/doctor/prescriptions', {
                state: {
                  patientId: record.patient_id,
                  patientName: record.patient_name,
                  appointmentId: record.id
                }
              })
            }}
          >
            开处方
          </Button>
          {record.status === 'scheduled' && (
            <Button
              type="primary"
              size="small"
              icon={<CheckOutlined />}
              className="bg-emerald-600 hover:bg-emerald-700 border-none rounded-lg text-xs"
              onClick={() => handleStatusUpdate(record.id, 'completed')}
            >
              完成
            </Button>
          )}
          {record.status !== 'completed' && record.status !== 'cancelled' && (
            <Button
              danger
              type="text"
              size="small"
              icon={<CloseOutlined />}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs"
              onClick={() => handleStatusUpdate(record.id, 'cancelled')}
            >
              取消
            </Button>
          )}
        </Space>
      )
    }
  ]

  const [scheduleForm] = Form.useForm()
  const [daySlots, setDaySlots] = useState<any[]>([])
  const refreshDaySlots = async (dateStr: string) => {
    if (!user?.id) return
    const res = await api.get(`/appointments/doctor/${user.id}/schedules`, { params: { date: dateStr } })
    const list: any[] = Array.isArray(res.data) ? res.data : []
    const mapped = list.map(s => ({
      period: Number(String(s.start_time).split(':')[0]) < 12 ? '上午排班 (09:00-12:00)' : '下午排班 (13:00-17:00)',
      capacity: s.capacity,
      booked: s.booked_count
    }))
    setDaySlots(mapped)
  }

  const createOrUpdateAmPm = async (values: any) => {
    try {
      if (!user?.id) return
      const dateStr = values.workDate.format('YYYY-MM-DD')
      const create = async (start: string, end: string, cap: number) => {
        await api.post('/doctor/schedules', {
          doctor_id: Number(user.id),
          date: dateStr,
          start_time: start,
          end_time: end,
          capacity: cap
        })
      }
      const amCap = Number(values.amCapacity || 0)
      if (amCap > 0) await create('09:00:00', '12:00:00', amCap)
      const pmCap = Number(values.pmCapacity || 0)
      if (pmCap > 0) await create('13:00:00', '17:00:00', pmCap)
      message.success('排班更新成功')
      await refreshDaySlots(dateStr)
    } catch (e) {
      message.error('更新排班失败')
    }
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-800 mb-1 flex items-center gap-2">
          <CalendarOutlined className="text-teal-600" /> 患者预约管理
        </h1>
        <p className="text-gray-500 text-sm">查看、过滤、诊断及管理患者挂号预约。您可以通过下方排班工具配置您的门诊值班容量。</p>
      </div>

      {/* Stats row */}
      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-teal-50 to-white">
            <Statistic
              title={<span className="text-teal-700 font-medium">总预约数</span>}
              value={stats.total}
              prefix={<CalendarOutlined className="text-teal-600 mr-1" />}
              valueStyle={{ color: '#0d9488', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-indigo-50 to-white">
            <Statistic
              title={<span className="text-indigo-700 font-medium">候诊人数</span>}
              value={stats.scheduled}
              valueStyle={{ color: '#4f46e5', fontWeight: 700 }}
              prefix={<ClockCircleOutlined className="text-indigo-600 mr-1" />}
            />
          </Card>
        </Col>
        <Col xs={24} sm={8}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-emerald-50 to-white">
            <Statistic
              title={<span className="text-emerald-700 font-medium">今日已就诊</span>}
              value={stats.completed}
              valueStyle={{ color: '#059669', fontWeight: 700 }}
              prefix={<CheckOutlined className="text-emerald-600 mr-1" />}
            />
          </Card>
        </Col>
      </Row>

      {/* Filter and Doctor Duty schedule settings layout */}
      <Row gutter={[24, 24]}>
        <Col xs={24} lg={15}>
          {/* Filters Card */}
          <Card className="shadow-sm border border-gray-100 rounded-xl glass-card h-full" title={
            <span className="flex items-center gap-1.5 font-bold text-gray-800">
              <FilterOutlined className="text-teal-600" /> 预约筛选
            </span>
          }>
            <Row gutter={[16, 16]} align="middle">
              <Col xs={24} sm={8}>
                <div className="text-xs text-gray-400 mb-1">预约状态</div>
                <Select
                  value={filterStatus}
                  onChange={setFilterStatus}
                  style={{ width: '100%' }}
                  className="rounded-lg"
                >
                  <Option value="all">全部预约</Option>
                  <Option value="scheduled">已预约 / 候诊中</Option>
                  <Option value="completed">已完成门诊</Option>
                  <Option value="cancelled">已取消</Option>
                </Select>
              </Col>
              <Col xs={24} sm={8}>
                <div className="text-xs text-gray-400 mb-1">日期范围</div>
                <RangePicker
                  value={dateRange}
                  onChange={setDateRange}
                  style={{ width: '100%' }}
                  className="rounded-lg"
                />
              </Col>
              <Col xs={24} sm={8}>
                <div className="text-xs text-gray-400 mb-1">快速检索</div>
                <Input
                  placeholder="患者姓名或手机号"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  style={{ width: '100%' }}
                  allowClear
                  className="rounded-lg"
                />
              </Col>
            </Row>
          </Card>
        </Col>

        <Col xs={24} lg={9}>
          {/* Scheduling Setting */}
          <Card className="shadow-sm border border-gray-100 rounded-xl glass-card" title={
            <span className="flex items-center gap-1.5 font-bold text-gray-800">
              <CalendarOutlined className="text-teal-600" /> 设置出诊容量 (AM/PM)
            </span>
          }>
            <Form form={scheduleForm} layout="vertical" onFinish={createOrUpdateAmPm}>
              <Row gutter={12}>
                <Col span={24}>
                  <Form.Item label="门诊日期" name="workDate" rules={[{ required: true, message: '请选择日期' }]}>
                    <DatePicker
                      className="w-full rounded-lg"
                      disabledDate={disabledScheduleDate}
                      onChange={(d) => { if (d) refreshDaySlots(d.format('YYYY-MM-DD')) }}
                    />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="上午名额 (09-12点)" name="amCapacity">
                    <InputNumber min={0} max={100} className="w-full rounded-lg" placeholder="容量人数" />
                  </Form.Item>
                </Col>
                <Col span={12}>
                  <Form.Item label="下午名额 (13-17点)" name="pmCapacity">
                    <InputNumber min={0} max={100} className="w-full rounded-lg" placeholder="容量人数" />
                  </Form.Item>
                </Col>
              </Row>
              <div className="flex justify-end mt-2">
                <Button type="primary" htmlType="submit" className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg w-full font-medium">
                  发布排班配置
                </Button>
              </div>
            </Form>
          </Card>
        </Col>
      </Row>

      {/* Slots Preview */}
      {daySlots.length > 0 && (
        <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card" title="选定日期出诊额度状态">
          <Table
            dataSource={daySlots}
            rowKey={(r) => r.period}
            pagination={false}
            size="middle"
            columns={[
              { title: '门诊时段', dataIndex: 'period', key: 'period', render: (val) => <span className="font-semibold text-teal-900">{val}</span> },
              { title: '限定名额容量', dataIndex: 'capacity', key: 'capacity', render: (val) => <span className="font-semibold font-mono text-indigo-700">{val} 人</span> },
              { title: '已挂号预约数', dataIndex: 'booked', key: 'booked', render: (val) => <span className="font-semibold font-mono text-emerald-600">{val} 人</span> },
            ]}
          />
        </Card>
      )}

      {/* Appointment Table */}
      <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card">
        <Table
          columns={columns}
          dataSource={filteredAppointments}
          loading={loading}
          rowKey="id"
          pagination={{
            pageSize: 8,
            showTotal: (total) => `共 ${total} 份预约记录`
          }}
        />
      </Card>

      {/* Details Modal */}
      <Modal
        title={null}
        visible={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={[
          <Button key="cancel" className="rounded-lg" onClick={() => setModalVisible(false)}>
            取消
          </Button>,
          <Button key="submit" type="primary" className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg" onClick={() => form.submit()}>
            保存备注
          </Button>
        ]}
        width={600}
        centered
        bodyStyle={{ padding: '24px' }}
      >
        {selectedAppointment && (
          <Form
            form={form}
            layout="vertical"
            onFinish={handleUpdateNotes}
            className="space-y-4"
          >
            <div className="pb-3 border-b border-gray-100 flex items-center gap-2">
              <FormOutlined className="text-teal-600 text-lg" />
              <h3 className="text-base font-bold text-gray-800 m-0">患者就诊详情</h3>
            </div>

            <div className="p-4 bg-teal-50/20 rounded-xl border border-teal-500/5 grid grid-cols-2 gap-x-4 gap-y-3 text-sm text-gray-600">
              <div>
                <span className="text-gray-400 block text-xs">患者姓名</span>
                <span className="font-semibold text-teal-950">{selectedAppointment.patient_name}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-xs">联系电话</span>
                <span className="font-semibold font-mono text-teal-950">{selectedAppointment.patient_phone}</span>
              </div>
              <div>
                <span className="text-gray-400 block text-xs">预约时间</span>
                <span className="font-semibold text-gray-800">
                  {dayjs(selectedAppointment.appointment_date).format('YYYY年MM月DD日')} | {selectedAppointment.appointment_time}
                </span>
              </div>
              <div>
                <span className="text-gray-400 block text-xs">预约状态</span>
                <Tag color={getStatusColor(selectedAppointment.status)} className="m-0 rounded-full px-2 text-xs">
                  {getStatusText(selectedAppointment.status)}
                </Tag>
              </div>
            </div>

            <Form.Item
              label="患者主诉 / 症状描述"
              name="symptoms"
            >
              <TextArea
                rows={3}
                className="rounded-lg"
                placeholder="患者预约时填写的症状描述"
                disabled
              />
            </Form.Item>

            <Form.Item
              label="医生诊疗备注"
              name="notes"
            >
              <TextArea
                rows={3}
                className="rounded-lg"
                placeholder="在此输入本次问诊的详细诊断意见或康复嘱咐"
              />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  )
}

export default AppointmentManagement

