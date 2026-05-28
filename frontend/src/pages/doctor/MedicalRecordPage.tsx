import React, { useEffect, useState } from 'react';
import { Table, Button, Modal, Form, Input, Select, message, Card, Space, Tag, Row, Col } from 'antd';
import { PlusOutlined, EditOutlined, FileTextOutlined, UserOutlined, MedicineBoxOutlined } from '@ant-design/icons';
import api from '../../lib/api';
import dayjs from 'dayjs';

const { Option } = Select;

const statusOptions = [
  { label: '激活 / 治疗中', value: 'active' },
  { label: '归档 / 康复结案', value: 'archived' },
];

const MedicalRecordPage: React.FC = () => {
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<any | null>(null);
  const [form] = Form.useForm();

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await api.get('/api/doctor/records/');
      setRecords(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      message.error('获取病例失败');
      setRecords([]);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchRecords();
  }, []);

  const handleEdit = (record: any) => {
    setEditingRecord(record);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleAdd = () => {
    setEditingRecord(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleOk = async () => {
    try {
      const values = await form.validateFields();
      
      const payload = {
        patient_id: Number(values.patient_id),
        doctor_id: Number(values.doctor_id),
        diagnosis: values.diagnosis,
        treatment: values.treatment || '',
        status: values.status
      };
      
      if (editingRecord) {
        await api.put(`/api/doctor/records/${editingRecord.id}`, payload);
        message.success('病例更新成功');
      } else {
        await api.post('/api/doctor/records/', payload);
        message.success('病例创建成功');
      }
      setModalVisible(false);
      fetchRecords();
    } catch (err) {
      console.error('错误详情:', err);
      message.error('操作失败: ' + (err as any)?.message);
    }
  };

  const columns = [
    { 
      title: '病历ID', 
      dataIndex: 'id',
      key: 'id',
      render: (id: any) => <span className="font-mono font-semibold text-teal-850">#{id}</span>
    },
    { 
      title: '患者ID', 
      dataIndex: 'patient_id',
      key: 'patient_id',
      render: (id: any) => <span className="font-mono text-gray-500">#{id}</span>
    },
    { 
      title: '临床诊断', 
      dataIndex: 'diagnosis',
      key: 'diagnosis',
      render: (text: string) => <span className="font-semibold text-gray-800 text-sm">{text}</span>
    },
    { 
      title: '治疗方案', 
      dataIndex: 'treatment',
      key: 'treatment',
      render: (text: string) => <span className="text-gray-600 text-xs italic">{text || '暂无方案'}</span>
    },
    { 
      title: '病历状态', 
      dataIndex: 'status',
      key: 'status',
      render: (v: string) => (
        <Tag color={v === 'active' ? 'emerald' : 'default'} className="rounded-full px-2.5 py-0.5 text-xs">
          {v === 'active' ? '激活治疗中' : '已归档结案'}
        </Tag>
      )
    },
    { 
      title: '创建日期', 
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => <span className="text-gray-400 text-xs">{dayjs(date).format('YYYY-MM-DD HH:mm')}</span>
    },
    {
      title: '管理',
      key: 'action',
      render: (_: any, record: any) => (
        <Button 
          type="text"
          className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 flex items-center gap-1 font-medium text-xs rounded-lg"
          icon={<EditOutlined />} 
          onClick={() => handleEdit(record)}
        >
          编辑病历
        </Button>
      ),
    },
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 mb-1 flex items-center gap-2">
            <FileTextOutlined className="text-teal-600" /> 电子健康病历库
          </h1>
          <p className="text-gray-500 text-sm">归档和录入医院患者的既往门诊诊断、手术史及处方服药治疗记录。</p>
        </div>
        <Button 
          type="primary" 
          icon={<PlusOutlined />} 
          onClick={handleAdd}
          className="bg-teal-600 hover:bg-teal-700 border-none rounded-lg btn-glow-teal px-6 font-semibold"
        >
          登记新病历
        </Button>
      </div>

      {/* Table Card */}
      <Card className="shadow-sm border border-gray-100 rounded-xl overflow-hidden glass-card">
        <Table 
          rowKey="id" 
          columns={columns} 
          dataSource={records} 
          loading={loading} 
          pagination={{
            pageSize: 8,
            showTotal: (total) => `共 ${total} 份电子病历记录`
          }}
        />
      </Card>

      {/* Modal Form */}
      <Modal
        title={null}
        open={modalVisible}
        onOk={handleOk}
        onCancel={() => setModalVisible(false)}
        destroyOnClose
        okText="保存病历"
        cancelText="取消"
        okButtonProps={{ className: 'bg-teal-600 hover:bg-teal-700 border-none' }}
        cancelButtonProps={{ className: 'rounded-lg' }}
        centered
        width={560}
        bodyStyle={{ padding: '12px 12px 24px 12px' }}
      >
        <div className="pb-3 border-b border-gray-100 flex items-center gap-2 mb-4">
          <FileTextOutlined className="text-teal-600 text-lg" />
          <h3 className="text-base font-bold text-gray-800 m-0">{editingRecord ? '更新临床病历档案' : '录入新临床病历'}</h3>
        </div>

        <Form form={form} layout="vertical" className="space-y-4">
          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="patient_id" label="患者ID" rules={[{ required: true, message: '请输入患者ID' }]}>
                <Input placeholder="输入患者ID (数字)" className="rounded-lg" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="doctor_id" label="负责医生ID" rules={[{ required: true, message: '请输入医生ID' }]}>
                <Input placeholder="输入医生ID (数字)" className="rounded-lg" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="diagnosis" label="临床初步诊断意见" rules={[{ required: true, message: '请输入诊断' }]}>
            <Input.TextArea placeholder="在此录入本次就诊检查得出的核心诊断结论..." rows={3} className="rounded-lg" />
          </Form.Item>

          <Form.Item name="treatment" label="建议治疗与调理方案">
            <Input.TextArea placeholder="建议配合药品剂量及日常饮食、复查注意事项..." rows={3} className="rounded-lg" />
          </Form.Item>

          <Form.Item name="status" label="病历归档状态" rules={[{ required: true, message: '请选择状态' }]}>
            <Select placeholder="选择状态" options={statusOptions} className="rounded-lg" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default MedicalRecordPage;

