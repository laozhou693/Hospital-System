import React, { useState, useEffect } from 'react'
import { Card, Table, Tag, Button, Space, Modal, Descriptions, message, Popconfirm, Tooltip, Row, Col } from 'antd'
import { EyeOutlined, MedicineBoxOutlined, PayCircleOutlined, DollarOutlined, ClockCircleOutlined, CheckCircleOutlined, CloseCircleOutlined } from '@ant-design/icons'
import api from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import dayjs from 'dayjs'

interface PrescriptionItem {
    id: number
    medication_name: string
    specification: string
    unit: string
    quantity: number
    price_at_time: number
    usage_instruction: string
}

interface Prescription {
    id: number
    status: string
    total_price: number
    created_at: string
    items: PrescriptionItem[]
    doctor_name?: string
    diagnosis?: string
}

const PatientPrescriptions: React.FC = () => {
    const { user } = useAuthStore()
    const [prescriptions, setPrescriptions] = useState<Prescription[]>([])
    const [loading, setLoading] = useState(false)
    const [selectedPrescription, setSelectedPrescription] = useState<Prescription | null>(null)
    const [modalVisible, setModalVisible] = useState(false)

    const fetchPrescriptions = async () => {
        if (!user?.id) return
        setLoading(true)
        try {
            const res = await api.get('/api/pharmacy/prescriptions', {
                params: { patient_id: user.id }
            })
            setPrescriptions(res.data || [])
        } catch (error) {
            message.error('获取处方列表失败')
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {
        fetchPrescriptions()
    }, [user?.id])

    const getStatusColor = (status: string) => {
        switch (status) {
            case 'pending': return 'orange'
            case 'paid': return 'processing'
            case 'dispensed': return 'success'
            case 'cancelled': return 'error'
            default: return 'default'
        }
    }

    const getStatusIcon = (status: string) => {
        switch (status) {
            case 'pending': return <ClockCircleOutlined />
            case 'paid': return <DollarOutlined />
            case 'dispensed': return <CheckCircleOutlined />
            case 'cancelled': return <CloseCircleOutlined />
            default: return null
        }
    }

    const getStatusText = (status: string) => {
        switch (status) {
            case 'pending': return '待支付/待发药'
            case 'paid': return '已支付'
            case 'dispensed': return '已发药'
            case 'cancelled': return '已取消'
            default: return status
        }
    }

    const handlePay = async (id: number) => {
        if (!user?.id) return
        try {
            await api.post(`/api/profile/pay/${id}`, null, { params: { user_id: user.id } })
            message.success('支付成功')
            fetchPrescriptions()
            setModalVisible(false)
        } catch (error) {
            message.error('支付失败')
        }
    }

    const columns = [
        {
            title: '处方编号',
            dataIndex: 'id',
            key: 'id',
            render: (id: number) => <span className="font-mono text-teal-700 font-semibold">#{id}</span>
        },
        {
            title: '药品摘要',
            key: 'summary',
            render: (record: Prescription) => (
                <div className="max-w-md truncate text-gray-700">
                    <span className="font-medium text-teal-900">
                        {record.items.map(i => i.medication_name).join(', ')}
                    </span>
                    {record.items.length > 2 ? <span className="text-gray-400 font-normal"> ...等 {record.items.length} 种药物</span> : ''}
                </div>
            )
        },
        {
            title: '总金额',
            dataIndex: 'total_price',
            key: 'total_price',
            render: (price: number) => <span className="font-semibold text-rose-600">¥{(price).toFixed(2)}</span>
        },
        {
            title: '状态',
            dataIndex: 'status',
            key: 'status',
            render: (status: string) => (
                <Tag icon={getStatusIcon(status)} color={getStatusColor(status)} className="px-2.5 py-0.5 rounded-full text-xs font-medium">
                    {getStatusText(status)}
                </Tag>
            )
        },
        {
            title: '开具时间',
            dataIndex: 'created_at',
            key: 'created_at',
            render: (date: string) => <span className="text-gray-500">{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>
        },
        {
            title: '操作',
            key: 'action',
            render: (record: Prescription) => (
                <Space size="middle">
                    <Button
                        type="text"
                        className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 flex items-center gap-1 font-medium"
                        icon={<EyeOutlined />}
                        onClick={() => {
                            setSelectedPrescription(record)
                            setModalVisible(true)
                        }}
                    >
                        详情
                    </Button>
                    {record.status === 'pending' && (
                        <Popconfirm
                            title="确认支付"
                            description={`确认支付 ¥${record.total_price.toFixed(2)} 吗？`}
                            onConfirm={() => handlePay(record.id)}
                            okText="支付"
                            cancelText="取消"
                            okButtonProps={{ className: 'bg-teal-600 hover:bg-teal-700' }}
                        >
                            <Button
                                type="text"
                                className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 flex items-center gap-1 font-medium animate-pulse"
                                icon={<PayCircleOutlined />}
                            >
                                支付
                            </Button>
                        </Popconfirm>
                    )}
                </Space>
            )
        }
    ]

    return (
        <div className="p-6 max-w-7xl mx-auto">
            {/* Header Banner */}
            <div className="mb-8 bg-gradient-to-r from-teal-700 to-indigo-800 text-white rounded-2xl p-6 shadow-md relative overflow-hidden">
                <div className="absolute right-10 bottom-[-20px] text-white/10 text-9xl font-bold select-none pointer-events-none">
                    Rx
                </div>
                <div className="relative z-10 flex items-center gap-4">
                    <div className="p-3 bg-white/10 backdrop-blur-md rounded-xl text-teal-100">
                        <MedicineBoxOutlined style={{ fontSize: '32px' }} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-white mb-1">我的药单 & 处方</h1>
                        <p className="text-teal-100/80 text-sm">在这里您可以查看到所有医生为您开具的处方记录，进行线上支付，并查看药物用法用量。</p>
                    </div>
                </div>
            </div>

            <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card">
                <Table
                    columns={columns}
                    dataSource={prescriptions}
                    loading={loading}
                    rowKey="id"
                    pagination={{
                        pageSize: 8,
                        showTotal: (total) => `共 ${total} 份处方`
                    }}
                />
            </Card>

            <Modal
                title={null}
                open={modalVisible}
                onCancel={() => setModalVisible(false)}
                footer={[
                    selectedPrescription?.status === 'pending' && (
                        <Popconfirm
                            key="pay"
                            title="确认支付"
                            description={`确认支付 ¥${selectedPrescription.total_price.toFixed(2)} 吗？`}
                            onConfirm={() => handlePay(selectedPrescription.id)}
                            okText="支付"
                            cancelText="取消"
                            okButtonProps={{ className: 'bg-teal-600 hover:bg-teal-700' }}
                        >
                            <Button type="primary" className="bg-teal-600 hover:bg-teal-700 border-none px-6 rounded-lg btn-glow-teal" icon={<PayCircleOutlined />}>
                                立即支付 ¥{selectedPrescription.total_price.toFixed(2)}
                            </Button>
                        </Popconfirm>
                    ),
                    <Button key="close" className="rounded-lg hover:border-teal-600 hover:text-teal-600" onClick={() => setModalVisible(false)}>
                        关闭
                    </Button>
                ]}
                width={720}
                centered
                bodyStyle={{ padding: '12px 12px 24px 12px' }}
            >
                {selectedPrescription && (
                    <div className="p-4 select-none">
                        {/* Realistic Prescription Sheet */}
                        <div className="border-2 border-dashed border-teal-600/30 p-6 md:p-8 rounded-2xl bg-teal-50/5 relative overflow-hidden shadow-inner">
                            {/* Watermark Rx logo */}
                            <div className="absolute right-6 bottom-6 opacity-[0.03] text-teal-800 pointer-events-none select-none">
                                <MedicineBoxOutlined style={{ fontSize: '200px' }} />
                            </div>

                            {/* Header details */}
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
                                    <div className="flex gap-2"><span className="text-gray-400">患者姓名:</span> <span className="text-gray-900 font-semibold">{user?.name}</span></div>
                                </Col>
                                <Col span={12}>
                                    <div className="flex gap-2"><span className="text-gray-400">开具医师:</span> <span className="text-teal-950 font-semibold">{selectedPrescription.doctor_name || '主治医生'}</span></div>
                                </Col>
                                <Col span={24}>
                                    <div className="flex gap-2"><span className="text-gray-400">临床诊断:</span> <span className="text-gray-900 italic font-medium">{selectedPrescription.diagnosis || '见病历记录'}</span></div>
                                </Col>
                            </Row>

                            {/* Rx symbol */}
                            <div className="text-4xl font-serif font-black text-teal-700/80 mb-4 italic select-none pointer-events-none">Rp.</div>

                            {/* Drugs Table */}
                            <div className="mb-8">
                                <Table
                                    dataSource={selectedPrescription.items}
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
                                                    <div className="font-semibold text-teal-950">{r.medication_name}</div>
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
                                            dataIndex: 'usage_instruction',
                                            key: 'usage_instruction',
                                            render: (text) => <span className="text-indigo-900 bg-indigo-50 px-2 py-0.5 rounded text-xs">{text}</span>
                                        },
                                        {
                                            title: '金额',
                                            key: 'subtotal',
                                            align: 'right',
                                            render: (_, r) => <span className="font-mono text-rose-600">¥{(r.price_at_time * r.quantity).toFixed(2)}</span>
                                        }
                                    ]}
                                />
                            </div>

                            {/* Bottom total price and signature */}
                            <Row align="bottom" className="mt-6 pt-4 border-t border-dashed border-teal-600/20">
                                <Col span={12}>
                                    <div className="text-sm text-gray-500">
                                        药品金额总计: 
                                        <span className="text-xl font-bold text-rose-600 ml-2 font-mono">¥{selectedPrescription.total_price.toFixed(2)}</span>
                                    </div>
                                    <div className="text-xs text-gray-400 mt-2">
                                        * 请按照医生嘱咐服药，如有不适请立即就医。
                                    </div>
                                </Col>
                                <Col span={12} className="text-right">
                                    <div className="inline-block text-left border-b border-gray-400 pb-1 px-4">
                                        <div className="text-xs text-gray-400 mb-1">药剂师签字/盖章:</div>
                                        <div className="h-8 flex items-center justify-center font-serif text-teal-800 italic font-semibold">
                                            {selectedPrescription.status === 'dispensed' ? '已配药(SmartRx)' : '等候配药'}
                                        </div>
                                    </div>
                                </Col>
                            </Row>
                        </div>
                    </div>
                )}
            </Modal>
        </div>
    )
}

export default PatientPrescriptions

