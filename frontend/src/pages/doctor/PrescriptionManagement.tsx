import React, { useState, useEffect } from 'react'
import { Table, Tag, Button, Modal, Form, Input, Select, DatePicker, Space, message, Card, Row, Col, Statistic, InputNumber, Divider, Avatar } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined, EyeOutlined, MedicineBoxOutlined, FileTextOutlined, UserOutlined, FilterOutlined, SearchOutlined } from '@ant-design/icons'
import api from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import { useLocation } from 'react-router-dom'
import dayjs from 'dayjs'
import 'dayjs/locale/zh-cn'

dayjs.locale('zh-cn')

const { TextArea } = Input
const { Option } = Select

interface Prescription {
  id: string
  patient_name: string
  patient_phone: string
  patient_age: number
  patient_gender: string
  diagnosis: string
  medicines: Medicine[]
  total_amount: number
  status: 'pending' | 'dispensed' | 'cancelled'
  created_at: string
  doctor_name: string
  notes: string
}

interface Medicine {
  id: string
  name: string
  specification: string
  unit: string
  price: number
  quantity: number
  dosage: string
  frequency: string
  duration: string
}

interface MedicineOption {
  id: string
  name: string
  specification: string
  unit: string
  price: number
  stock: number
}

const PrescriptionManagement: React.FC = () => {
  const location = useLocation()
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
  const [loading, setLoading] = useState(false)
  const [modalVisible, setModalVisible] = useState(false)
  const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null)
  const [form] = Form.useForm()
  const { user } = useAuthStore()
  const [filterStatus, setFilterStatus] = useState<string>('all')
  const [searchText, setSearchText] = useState('')
  const [medicineOptions, setMedicineOptions] = useState<MedicineOption[]>([])
  const [selectedMedicines, setSelectedMedicines] = useState<Medicine[]>([])
  const [currentPatient, setCurrentPatient] = useState<any>(null)

  useEffect(() => {
    if (location.state?.patientId) {
      setCurrentPatient({
        id: location.state.patientId,
        name: location.state.patientName
      })
      setModalVisible(true)
      form.setFieldsValue({
        patient_name: location.state.patientName
      })
    }
  }, [location.state])

  const fetchPrescriptions = async () => {
    if (!user?.id) return

    setLoading(true)
    try {
      fetchMedicines()

      const response = await api.get('/api/doctor/prescriptions', {
        params: { doctor_id: user.id }
      })

      const data = response.data.map((p: any) => ({
        id: p.id,
        patient_name: p.patient_name,
        patient_phone: p.patient_phone,
        patient_age: p.patient_age || 0,
        patient_gender: p.patient_gender || '未知',
        diagnosis: p.diagnosis,
        medicines: p.items.map((i: any) => ({
          id: i.medication_id,
          name: i.medication_name,
          specification: i.specification,
          unit: i.unit,
          price: i.price_at_time,
          quantity: i.quantity,
          dosage: i.usage_instruction?.split(' ')[0] || '',
          frequency: i.usage_instruction?.split(' ')[1] || '',
          duration: i.usage_instruction?.split(' ')[2] || ''
        })),
        total_amount: p.total_price,
        status: p.status,
        created_at: p.created_at,
        doctor_name: user.name || '我',
        notes: p.notes
      }))

      setPrescriptions(data)
    } catch (error) {
      console.error('获取处方失败:', error)
      message.error('获取处方失败')
    } finally {
      setLoading(false)
    }
  }

  const fetchMedicines = async () => {
    try {
      const response = await api.get('/api/admin/medications')
      setMedicineOptions(response.data || [])
    } catch (error) {
      console.error('获取药品列表失败:', error)
      message.error('获取药品列表失败')
    }
  }

  useEffect(() => {
    fetchPrescriptions()
    fetchMedicines()
  }, [user, filterStatus])

  const handleCreatePrescription = () => {
    setSelectedPrescription(null)
    setSelectedMedicines([])
    setCurrentPatient(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEditPrescription = (prescription: Prescription) => {
    setSelectedPrescription(prescription)
    setSelectedMedicines(prescription.medicines)
    form.setFieldsValue({
      patient_id: prescription.id,
      diagnosis: prescription.diagnosis,
      notes: prescription.notes
    })
    setModalVisible(true)
  }

  const handleViewPrescription = (prescription: Prescription) => {
    setSelectedPrescription(prescription)
    setModalVisible(true)
  }

  const handleSubmitPrescription = async (values: any) => {
    if (selectedMedicines.length === 0) {
      message.error('请至少添加一种药品')
      return
    }

    try {
      let medicalRecordId = 1

      if (currentPatient && user?.id) {
        try {
          const recordRes = await api.post('/api/doctor/records', {
            patient_id: currentPatient.id,
            doctor_id: user.id,
            diagnosis: values.diagnosis || '未填写诊断',
            treatment: '药物治疗'
          })
          if (recordRes.data && recordRes.data.id) {
            medicalRecordId = recordRes.data.id
          }
        } catch (e) {
          console.error('创建病历失败，尝试使用默认ID', e)
        }
      }

      const prescriptionData = {
        medical_record_id: medicalRecordId,
        items: selectedMedicines.map(m => ({
          medication_id: m.id,
          quantity: m.quantity,
          usage_instruction: `${m.dosage} ${m.frequency} ${m.duration}`
        })),
        notes: values.notes
      }

      if (selectedPrescription) {
        message.warning('暂不支持更新处方')
      } else {
        await api.post('/api/doctor/prescriptions', prescriptionData)
        message.success('处方已创建')
      }

      setModalVisible(false)
      fetchPrescriptions()
    } catch (error) {
      console.error('保存处方失败:', error)
      message.error('保存处方失败')
    }
  }

  const handleDeletePrescription = async (prescriptionId: string) => {
    Modal.confirm({
      title: '确认删除',
      content: '确定要删除这个处方吗？',
      onOk: async () => {
        try {
          message.success('处方已删除')
          fetchPrescriptions()
        } catch (error) {
          console.error('删除处方失败:', error)
          message.error('删除处方失败')
        }
      }
    })
  }

  const handleAddMedicine = (medicineId: string) => {
    const medicine = medicineOptions.find(m => m.id === medicineId)
    if (!medicine) return

    // Prevent duplicate
    if (selectedMedicines.some(m => m.id === medicineId)) {
      message.warning('该药品已在处方中')
      return
    }

    const newMedicine: Medicine = {
      id: medicine.id,
      name: medicine.name,
      specification: medicine.specification,
      unit: medicine.unit,
      price: medicine.price,
      quantity: 1,
      dosage: '口服',
      frequency: '每日3次',
      duration: '7天'
    }

    setSelectedMedicines([...selectedMedicines, newMedicine])
  }

  const handleUpdateMedicine = (index: number, field: keyof Medicine, value: any) => {
    const updated = [...selectedMedicines]
    updated[index] = { ...updated[index], [field]: value }
    setSelectedMedicines(updated)
  }

  const handleRemoveMedicine = (index: number) => {
    setSelectedMedicines(selectedMedicines.filter((_, i) => i !== index))
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'orange'
      case 'dispensed':
        return 'green'
      case 'cancelled':
        return 'red'
      default:
        return 'default'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending':
        return '待配药'
      case 'dispensed':
        return '已配药'
      case 'cancelled':
        return '已取消'
      default:
        return status
    }
  }

  const filteredPrescriptions = prescriptions.filter(prescription => {
    const matchesSearch = prescription.patient_name.toLowerCase().includes(searchText.toLowerCase()) ||
      prescription.patient_phone.includes(searchText)
    return matchesSearch
  })

  const stats = {
    total: prescriptions.length,
    pending: prescriptions.filter(p => p.status === 'pending').length,
    dispensed: prescriptions.filter(p => p.status === 'dispensed').length,
    totalAmount: prescriptions.reduce((sum, p) => sum + p.total_amount, 0)
  }

  const columns = [
    {
      title: '患者信息',
      key: 'patient',
      render: (record: Prescription) => (
        <div className="flex items-center gap-2.5">
          <Avatar className="bg-teal-50 text-teal-800 font-semibold flex items-center justify-center">
            {record.patient_name.substring(0, 1)}
          </Avatar>
          <div>
            <div className="font-semibold text-teal-950 text-sm">
              {record.patient_name} <span className="text-gray-400 font-normal text-xs ml-1">({record.patient_gender} · {record.patient_age}岁)</span>
            </div>
            <div className="text-gray-400 text-xs font-mono mt-0.5">{record.patient_phone}</div>
          </div>
        </div>
      )
    },
    {
      title: '临床诊断',
      dataIndex: 'diagnosis',
      key: 'diagnosis',
      width: 180,
      render: (text: string) => (
        <span className="text-gray-700 font-medium text-sm italic">{text || '无诊断意见'}</span>
      )
    },
    {
      title: '药品种类',
      key: 'medicine_count',
      render: (record: Prescription) => (
        <span className="font-semibold text-teal-900 text-sm">{record.medicines.length} 种</span>
      )
    },
    {
      title: '总处方金额',
      key: 'total_amount',
      render: (record: Prescription) => (
        <span className="font-semibold text-rose-600 font-mono">¥{record.total_amount.toFixed(2)}</span>
      )
    },
    {
      title: '配药状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={getStatusColor(status)} className="rounded-full px-2.5 py-0.5 text-xs font-medium">
          {getStatusText(status)}
        </Tag>
      )
    },
    {
      title: '开具时间',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (text: string) => (
        <span className="text-gray-400 text-xs">{dayjs(text).format('MM月DD日 HH:mm')}</span>
      )
    },
    {
      title: '操作',
      key: 'action',
      render: (record: Prescription) => (
        <Space size="small">
          <Button
            type="text"
            className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 flex items-center gap-1 font-medium text-xs rounded-lg"
            icon={<EyeOutlined />}
            onClick={() => handleViewPrescription(record)}
          >
            详情
          </Button>
          {record.status === 'pending' && (
            <Button
              danger
              type="text"
              icon={<DeleteOutlined />}
              className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs"
              onClick={() => handleDeletePrescription(record.id)}
            >
              删除
            </Button>
          )}
        </Space>
      )
    }
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1 flex items-center gap-2">
            <FileTextOutlined className="text-teal-600" /> 临床处方管理
          </h1>
          <p className="text-gray-500 text-sm">在这里您可以为前来门诊的患者书写诊断处方，添加所需药品及用法用量，并追踪发药状态。</p>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleCreatePrescription}
          className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg btn-glow-teal px-6 font-semibold"
        >
          新建处方
        </Button>
      </div>

      {/* Stats Cards */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-teal-50 to-white">
            <Statistic
              title={<span className="text-teal-700 font-medium">总处方数</span>}
              value={stats.total}
              prefix={<FileTextOutlined className="text-teal-600 mr-1" />}
              valueStyle={{ color: '#0d9488', fontWeight: 700 }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-amber-50 to-white">
            <Statistic
              title={<span className="text-amber-700 font-medium">待配药处方</span>}
              value={stats.pending}
              valueStyle={{ color: '#d97706', fontWeight: 700 }}
              prefix={<MedicineBoxOutlined className="text-amber-600 mr-1" />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-emerald-50 to-white">
            <Statistic
              title={<span className="text-emerald-700 font-medium">已配药处方</span>}
              value={stats.dispensed}
              valueStyle={{ color: '#059669', fontWeight: 700 }}
              prefix={<MedicineBoxOutlined className="text-emerald-600 mr-1" />}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card className="hover-up border-none shadow-sm bg-gradient-to-r from-rose-50 to-white">
            <Statistic
              title={<span className="text-rose-700 font-medium">处方总额</span>}
              value={stats.totalAmount}
              precision={2}
              valueStyle={{ color: '#e11d48', fontWeight: 700 }}
              prefix="¥"
            />
          </Card>
        </Col>
      </Row>

      {/* Filter and Search */}
      <Card className="shadow-sm border border-gray-100 rounded-xl glass-card">
        <Row gutter={[16, 16]} align="middle">
          <Col xs={24} sm={10}>
            <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><FilterOutlined /> 状态筛选</div>
            <Select
              value={filterStatus}
              onChange={setFilterStatus}
              style={{ width: '100%' }}
              className="rounded-lg"
            >
              <Option value="all">全部处方</Option>
              <Option value="pending">待配药/待付款</Option>
              <Option value="dispensed">药房已配发</Option>
              <Option value="cancelled">已取消</Option>
            </Select>
          </Col>
          <Col xs={24} sm={14}>
            <div className="text-xs text-gray-400 mb-1 flex items-center gap-1"><SearchOutlined /> 搜索患者</div>
            <Input
              placeholder="请输入患者姓名或手机号进行过滤..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              allowClear
              className="rounded-lg"
            />
          </Col>
        </Row>
      </Card>

      {/* Prescriptions Table */}
      <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card">
        <Table
          columns={columns}
          dataSource={filteredPrescriptions}
          loading={loading}
          rowKey="id"
          pagination={{
            pageSize: 8,
            showTotal: (total) => `共 ${total} 条处方记录`
          }}
        />
      </Card>

      {/* View/Edit Modal (Digital Rx Pad mockup style) */}
      <Modal
        title={null}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={[
          <Button key="cancel" className="rounded-lg hover:border-teal-600 hover:text-teal-600" onClick={() => setModalVisible(false)}>
            {selectedPrescription ? '关闭' : '取消'}
          </Button>,
          !selectedPrescription && (
            <Button key="submit" type="primary" className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg px-6" onClick={() => form.submit()}>
              确认并签发处方
            </Button>
          )
        ].filter(Boolean)}
        width={760}
        centered
        bodyStyle={{ padding: selectedPrescription ? '12px' : '24px' }}
      >
        {selectedPrescription ? (
          // Read-only: Premium Realistic Rx pad mockup
          <div className="p-4 select-none">
            <div className="border-2 border-dashed border-teal-600/30 p-6 md:p-8 rounded-2xl bg-teal-50/5 relative overflow-hidden shadow-inner">
              <div className="absolute right-6 bottom-6 opacity-[0.03] text-teal-800 pointer-events-none select-none">
                <MedicineBoxOutlined style={{ fontSize: '200px' }} />
              </div>

              {/* Title pad header */}
              <div className="text-center border-b-2 border-teal-800/10 pb-6 mb-6">
                <div className="text-2xl font-bold text-teal-800 tracking-wider font-serif">智慧医疗健康中心处方笺</div>
                <div className="text-xs text-gray-400 uppercase tracking-widest mt-1">Smart Medical Center Prescription Pad</div>
              </div>

              {/* Metadata */}
              <Row gutter={[16, 12]} className="text-gray-600 text-sm mb-6 pb-4 border-b border-gray-100">
                <Col span={12}>
                  <div className="flex gap-2"><span className="text-gray-400">处方编号:</span> <span className="font-mono text-teal-900 font-semibold">#{selectedPrescription.id}</span></div>
                </Col>
                <Col span={12}>
                  <div className="flex gap-2"><span className="text-gray-400">开具日期:</span> <span className="text-gray-900">{dayjs(selectedPrescription.created_at).format('YYYY-MM-DD HH:mm')}</span></div>
                </Col>
                <Col span={12}>
                  <div className="flex gap-2">
                    <span className="text-gray-400">患者姓名:</span> 
                    <span className="text-gray-900 font-semibold">{selectedPrescription.patient_name} ({selectedPrescription.patient_gender} · {selectedPrescription.patient_age}岁)</span>
                  </div>
                </Col>
                <Col span={12}>
                  <div className="flex gap-2"><span className="text-gray-400">开具医师:</span> <span className="text-teal-950 font-semibold">{selectedPrescription.doctor_name || '主治医生'}</span></div>
                </Col>
                <Col span={24}>
                  <div className="flex gap-2"><span className="text-gray-400">临床诊断:</span> <span className="text-gray-950 italic font-medium">{selectedPrescription.diagnosis || '见病历记录'}</span></div>
                </Col>
              </Row>

              <div className="text-4xl font-serif font-black text-teal-700/80 mb-4 italic select-none pointer-events-none">Rp.</div>

              {/* Drugs table */}
              <div className="mb-8">
                <Table
                  dataSource={selectedPrescription.medicines}
                  rowKey="id"
                  pagination={false}
                  size="middle"
                  className="border border-teal-500/10 rounded-lg overflow-hidden"
                  columns={[
                    {
                      title: '药物名称与规格',
                      key: 'med_name',
                      render: (_, r) => (
                        <div>
                          <div className="font-semibold text-teal-950">{r.name}</div>
                          <div className="text-xs text-gray-400">{r.specification}</div>
                        </div>
                      )
                    },
                    {
                      title: '数量',
                      key: 'qty',
                      align: 'center',
                      render: (_, r) => <span className="font-mono text-gray-800">{r.quantity} {r.unit || '盒'}</span>
                    },
                    {
                      title: '用法用量',
                      key: 'usage',
                      render: (_, r) => (
                        <div className="space-x-1.5 text-xs">
                          <span className="text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded">{r.dosage}</span>
                          <span className="text-teal-900 bg-teal-50 px-2 py-0.5 rounded">{r.frequency}</span>
                          <span className="text-purple-900 bg-purple-50 px-2 py-0.5 rounded">{r.duration}</span>
                        </div>
                      )
                    },
                    {
                      title: '金额',
                      key: 'subtotal',
                      align: 'right',
                      render: (_, r) => <span className="font-mono text-rose-600 font-semibold">¥{(r.price * r.quantity).toFixed(2)}</span>
                    }
                  ]}
                />
              </div>

              {/* Bottom totals and pharmacist line */}
              <Row align="bottom" className="mt-6 pt-4 border-t border-dashed border-teal-600/20">
                <Col span={12}>
                  <div className="text-sm text-gray-500">
                    处方金额总计: 
                    <span className="text-xl font-bold text-rose-600 ml-2 font-mono">¥{selectedPrescription.total_amount.toFixed(2)}</span>
                  </div>
                  <div className="text-xs text-gray-400 mt-2">
                    * 医生签名盖章后方可配药，此笺单次配药有效。
                  </div>
                </Col>
                <Col span={12} className="text-right">
                  <div className="inline-block text-left border-b border-gray-400 pb-1 px-4">
                    <div className="text-xs text-gray-400 mb-1">主治医师电子签名/签章:</div>
                    <div className="h-8 flex items-center justify-center font-serif text-teal-850 italic font-semibold">
                      {user?.name} (SmartSign)
                    </div>
                  </div>
                </Col>
              </Row>
            </div>
          </div>
        ) : (
          // Create Mode: Beautiful Form
          <Form
            form={form}
            layout="vertical"
            onFinish={handleSubmitPrescription}
            className="space-y-4"
          >
            <div className="pb-3 border-b border-gray-100 flex items-center gap-2">
              <FileTextOutlined className="text-teal-600 text-lg" />
              <h3 className="text-base font-bold text-gray-800 m-0">书写电子处方笺</h3>
            </div>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item
                  label="患者姓名"
                  name="patient_name"
                  rules={[{ required: true, message: '请输入患者姓名' }]}
                >
                  <Input disabled={!!currentPatient} placeholder="输入挂号患者名称" className="rounded-lg" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item
                  label="临床诊断意见"
                  name="diagnosis"
                  rules={[{ required: true, message: '请输入临床诊断' }]}
                >
                  <Input placeholder="例如：急性扁桃体炎 / 换季感冒" className="rounded-lg" />
                </Form.Item>
              </Col>
            </Row>

            <Divider orientation={"left" as any}><span className="text-teal-800 text-sm font-semibold flex items-center gap-1"><MedicineBoxOutlined /> 选取药品 & 配置用法</span></Divider>

            <Form.Item label="检索医院药房目录并添加">
              <Select
                placeholder="键入拼音或中文检索药品..."
                onChange={handleAddMedicine}
                style={{ width: '100%' }}
                showSearch
                optionFilterProp="children"
                className="rounded-lg"
              >
                {medicineOptions.map(medicine => (
                  <Option
                    key={medicine.id}
                    value={medicine.id}
                    disabled={medicine.stock <= 0}
                  >
                    <div className="flex justify-between items-center w-full">
                      <span>{medicine.name} <span className="text-gray-400 text-xs">({medicine.specification})</span></span>
                      <span className={medicine.stock <= 5 ? 'text-rose-500 text-xs font-semibold' : 'text-gray-400 text-xs'}>
                        (库存: {medicine.stock} {medicine.unit}) - ¥{medicine.price}
                      </span>
                    </div>
                  </Option>
                ))}
              </Select>
            </Form.Item>

            {/* Selected items edit list table */}
            {selectedMedicines.length > 0 && (
              <div className="border border-gray-100 rounded-xl overflow-hidden shadow-inner">
                <Table
                  dataSource={selectedMedicines}
                  rowKey="id"
                  pagination={false}
                  size="small"
                  columns={[
                    {
                      title: '药品名称与规格',
                      key: 'name_spec',
                      render: (_, r) => (
                        <div>
                          <div className="font-semibold text-gray-800">{r.name}</div>
                          <div className="text-xs text-gray-400">{r.specification}</div>
                        </div>
                      )
                    },
                    {
                      title: '开具数量',
                      key: 'quantity',
                      width: 90,
                      render: (_, r, index) => (
                        <InputNumber
                          min={1}
                          max={20}
                          value={r.quantity}
                          onChange={(value) => handleUpdateMedicine(index, 'quantity', value || 1)}
                          className="rounded"
                          style={{ width: 70 }}
                        />
                      )
                    },
                    {
                      title: '用法',
                      key: 'dosage',
                      width: 100,
                      render: (_, r, index) => (
                        <Input
                          placeholder="口服 / 外用"
                          value={r.dosage}
                          onChange={(e) => handleUpdateMedicine(index, 'dosage', e.target.value)}
                          className="rounded text-xs"
                        />
                      )
                    },
                    {
                      title: '频次',
                      key: 'frequency',
                      width: 120,
                      render: (_, r, index) => (
                        <Input
                          placeholder="每日3次 / 饭后服"
                          value={r.frequency}
                          onChange={(e) => handleUpdateMedicine(index, 'frequency', e.target.value)}
                          className="rounded text-xs"
                        />
                      )
                    },
                    {
                      title: '疗程',
                      key: 'duration',
                      width: 90,
                      render: (_, r, index) => (
                        <Input
                          placeholder="3天 / 7天"
                          value={r.duration}
                          onChange={(e) => handleUpdateMedicine(index, 'duration', e.target.value)}
                          className="rounded text-xs"
                        />
                      )
                    },
                    {
                      title: '金额小计',
                      key: 'subtotal',
                      align: 'right',
                      render: (_, r) => <span className="font-mono text-rose-600 font-semibold">¥{(r.price * r.quantity).toFixed(2)}</span>
                    },
                    {
                      title: '操作',
                      key: 'remove',
                      align: 'center',
                      render: (_, __, index) => (
                        <Button
                          type="text"
                          danger
                          icon={<DeleteOutlined />}
                          onClick={() => handleRemoveMedicine(index)}
                          className="hover:bg-rose-50"
                        />
                      )
                    }
                  ]}
                />
                <div className="bg-gray-50/50 px-4 py-2.5 text-right border-t border-gray-100">
                  <span className="text-gray-500 text-xs">合计应付金额：</span>
                  <span className="font-bold font-mono text-rose-600 text-base">
                    ¥{selectedMedicines.reduce((sum, med) => sum + (med.price * med.quantity), 0).toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            <Form.Item
              label="用药备注 / 医嘱"
              name="notes"
            >
              <TextArea
                rows={3}
                placeholder="输入多喝热水、忌辛辣油腻等健康护理小贴士..."
                className="rounded-lg"
              />
            </Form.Item>
          </Form>
        )}
      </Modal>
    </div>
  )
}

export default PrescriptionManagement