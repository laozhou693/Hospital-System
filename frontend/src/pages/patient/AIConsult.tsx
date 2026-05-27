import React, { useState, useRef, useEffect } from 'react'
import ErrorBoundary from '../../components/ErrorBoundary'
import { Card, Input, Button, Space, message, Avatar, Tag, Spin, Empty, Modal, Form, Select, Row, Col, Tooltip, List } from 'antd'
import { SendOutlined, RobotOutlined, UserOutlined, MedicineBoxOutlined, ClearOutlined, HistoryOutlined, BulbOutlined } from '@ant-design/icons'
import api from '../../lib/api'
import { useAuthStore } from '../../stores/authStore'
import ReactMarkdown from 'react-markdown'
import moment from 'moment'
import { useNavigate } from 'react-router-dom'

const { TextArea } = Input
const { Option } = Select

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  timestamp: string
  symptoms?: string[]
  recommendations?: string[]
}

interface ConsultationHistory {
  id: string
  title: string
  created_at: string
  message_count: number
  status: 'active' | 'completed'
}

export default function AIConsult() {
  const navigate = useNavigate()
  const [messages, setMessages] = useState<Message[]>([])
  const [inputValue, setInputValue] = useState('')
  const [loading, setLoading] = useState(false)
  const [consultationHistory, setConsultationHistory] = useState<ConsultationHistory[]>([])
  const [historyModalVisible, setHistoryModalVisible] = useState(false)
  const [symptomModalVisible, setSymptomModalVisible] = useState(false)
  const [currentConsultationId, setCurrentConsultationId] = useState<string>('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const { user } = useAuthStore()
  const [symptomForm] = Form.useForm()

  const commonSymptoms = [
    '发热', '咳嗽', '头痛', '胸痛', '腹痛', '恶心', '呕吐', '腹泻',
    '便秘', '乏力', '失眠', '食欲不振', '关节疼痛', '肌肉酸痛', '头晕',
    '心悸', '呼吸困难', '皮肤瘙痒', '皮疹', '鼻塞', '流涕', '咽痛'
  ]

  const bodyParts = [
    '头部', '颈部', '胸部', '腹部', '背部', '腰部', '上肢', '下肢',
    '皮肤', '全身', '眼部', '耳部', '鼻部', '口腔', '咽喉'
  ]

  const quickQuestions = [
    "我最近总是头痛，可能是什么原因？",
    "感冒了吃什么药比较好？",
    "高血压患者饮食需要注意什么？",
    "我想挂号，应该挂哪个科室？"
  ]

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  useEffect(() => {
    if (user?.id) {
      loadConsultationHistory()
      // Check if there is an active consultation in local storage
      const lastConsultId = localStorage.getItem('last_active_consultation')
      if (lastConsultId) {
        loadHistoryConsultation(lastConsultId)
      } else {
        startNewConsultation()
      }
    }
  }, [user])

  const loadConsultationHistory = async () => {
    try {
      const raw = localStorage.getItem('ai_consult_history')
      const list: ConsultationHistory[] = raw ? JSON.parse(raw) : []
      setConsultationHistory(list.slice(0, 10))
    } catch (error) {
      console.error('获取咨询历史失败:', error)
    }
  }

  const startNewConsultation = async () => {
    try {
      const consultationId = `consult_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
      setCurrentConsultationId(consultationId)

      const welcomeMessage: Message = {
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: `您好！我是您的AI医疗助手。我可以帮助您：

🏥 **症状分析**：描述您的症状，我会提供初步分析
💊 **用药建议**：根据症状推荐合适的非处方药
📅 **挂号指引**：根据病情推荐合适的科室

请告诉我您哪里不舒服？`,
        timestamp: new Date().toISOString()
      }

      setMessages([welcomeMessage])
      localStorage.setItem('last_active_consultation', consultationId)
    } catch (error) {
      console.error('Start consultation error:', error)
    }
  }

  const loadHistoryConsultation = (id: string) => {
    try {
      const raw = localStorage.getItem(`consult_${id}`)
      if (raw) {
        setMessages(JSON.parse(raw))
        setCurrentConsultationId(id)
      } else {
        startNewConsultation()
      }
    } catch (error) {
      startNewConsultation()
    }
  }

  const saveCurrentConsultation = (msgs: Message[]) => {
    if (!currentConsultationId) return
    localStorage.setItem(`consult_${currentConsultationId}`, JSON.stringify(msgs))

    // Update history list
    const historyItem: ConsultationHistory = {
      id: currentConsultationId,
      title: msgs.find(m => m.role === 'user')?.content.substring(0, 20) || '新咨询',
      created_at: new Date().toISOString(),
      message_count: msgs.length,
      status: 'active'
    }

    const raw = localStorage.getItem('ai_consult_history')
    let list: ConsultationHistory[] = raw ? JSON.parse(raw) : []
    list = list.filter(i => i.id !== currentConsultationId)
    list.unshift(historyItem)
    localStorage.setItem('ai_consult_history', JSON.stringify(list))
    setConsultationHistory(list.slice(0, 10))
  }

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMsg: Message = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date().toISOString()
    }

    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setInputValue('')
    setLoading(true)
    saveCurrentConsultation(newMessages)

    try {
      const response = await api.post('/api/ai-consultation', {
        question: userMsg.content,
        user_id: user?.id
      }, {
        timeout: 90000 // 增加超时时间到 90 秒
      })

      const aiMsg: Message = {
        id: `msg_${Date.now() + 1}`,
        role: 'assistant',
        content: response.data.answer,
        timestamp: new Date().toISOString(),
        recommendations: response.data.suggestions
      }

      const updatedMessages = [...newMessages, aiMsg]
      setMessages(updatedMessages)
      saveCurrentConsultation(updatedMessages)
    } catch (error: any) {
      console.error('AI consultation failed:', error)
      if (error.code === 'ECONNABORTED') {
        message.error('AI响应超时，请稍后再试')
      } else if (error.response) {
        message.error(`AI服务错误: ${error.response.status}`)
      } else {
        message.error('AI服务暂时不可用，请检查网络连接')
      }

      // Remove the user message if failed? Or keep it and show error?
      // For now, we keep it but maybe add a system message indicating failure
      const errorMsg: Message = {
        id: `msg_err_${Date.now()}`,
        role: 'assistant',
        content: '抱歉，服务出现问题。请稍后再试。',
        timestamp: new Date().toISOString()
      }
      setMessages(prev => [...prev, errorMsg])
    } finally {
      setLoading(false)
    }
  }

  const handleQuickQuestion = (q: string) => {
    setInputValue(q)
  }

  const clearHistory = () => {
    Modal.confirm({
      title: '确认清除',
      content: '确定要开始新对话吗？这会将当前对话存入历史记录中。',
      okText: '确认',
      cancelText: '取消',
      onOk: () => {
        startNewConsultation()
      }
    })
  }

  return (
    <div style={{ 
      height: 'calc(100vh - 120px)', 
      display: 'flex', 
      flexDirection: 'column', 
      background: '#f8fafc',
      padding: '4px'
    }}>
      {/* Chat Header */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '20px', 
        background: 'white', 
        padding: '16px 24px', 
        borderRadius: '16px',
        border: '1px solid #e2e8f0',
        boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Avatar 
            size="large" 
            icon={<RobotOutlined />} 
            style={{ 
              background: 'linear-gradient(135deg, #0d9488 0%, #0d9488 100%)',
              color: 'white',
              boxShadow: '0 4px 10px rgba(13, 148, 136, 0.3)'
            }} 
          />
          <div>
            <h2 style={{ fontSize: '16px', fontWeight: 800, margin: 0, color: '#0f172a' }}>AI 智能健康助手</h2>
            <span style={{ fontSize: '12px', color: '#64748b' }}>基于大语言模型 • 智能健康咨询仅供参考</span>
          </div>
        </div>
        <Space size="middle">
          <Button 
            icon={<HistoryOutlined />} 
            onClick={() => setHistoryModalVisible(true)}
            style={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontWeight: 500 }}
          >
            历史记录
          </Button>
          <Button 
            icon={<ClearOutlined />} 
            onClick={clearHistory}
            style={{ borderRadius: '8px', border: '1px solid #e2e8f0', fontWeight: 500 }}
          >
            新对话
          </Button>
        </Space>
      </div>

      {/* Message Area */}
      <div 
        style={{ 
          flexGrow: 1, 
          overflowY: 'auto', 
          marginBottom: '20px', 
          padding: '0 8px 16px 8px',
          display: 'flex',
          flexDirection: 'column',
          gap: '24px'
        }}
        className="scroll-premium"
      >
        {messages.map((msg) => (
          <div
            key={msg.id}
            style={{
              display: 'flex',
              justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
              width: '100%'
            }}
          >
            <div style={{ 
              display: 'flex', 
              maxWidth: '85%', 
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row', 
              gap: '12px',
              alignItems: 'flex-start'
            }}>
              <Avatar
                icon={msg.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
                style={{
                  backgroundColor: msg.role === 'user' ? '#0d9488' : '#f1f5f9',
                  color: msg.role === 'user' ? 'white' : '#0d9488',
                  border: msg.role === 'user' ? 'none' : '1px solid #99f6e4',
                  flexShrink: 0
                }}
              />
              <div style={{
                padding: '16px 20px',
                borderRadius: msg.role === 'user' ? '16px 16px 0 16px' : '16px 16px 16px 0',
                boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01), 0 2px 4px -2px rgba(0, 0, 0, 0.01)',
                fontSize: '14px',
                lineHeight: 1.6,
                background: msg.role === 'user' ? '#e6f4f1' : 'white',
                color: '#1e293b',
                border: msg.role === 'user' ? '1px solid #b2dfdb' : '1px solid #e2e8f0',
                position: 'relative'
              }}>
                {msg.role === 'assistant' ? (
                  <div className="markdown-body">
                    <ReactMarkdown>{msg.content}</ReactMarkdown>
                    {/* Dynamic Clinic suggestion parser */}
                    {msg.content.includes('推荐科室') && (
                      <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '1px solid #e2e8f0' }}>
                        <Button
                          type="primary"
                          size="small"
                          style={{
                            background: 'linear-gradient(135deg, #0d9488 0%, #0d9488 100%)',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: '600'
                          }}
                          onClick={() => {
                            const match = msg.content.match(/推荐科室[：:]\s*([^\s\]]+)/);
                            if (match && match[1]) {
                              navigate(`/patient/appointment?department=${match[1]}`)
                            } else {
                              navigate('/patient/appointment')
                            }
                          }}
                        >
                          立即前往挂号
                        </Button>
                      </div>
                    )}
                  </div>
                ) : (
                  msg.content
                )}
                <div style={{ 
                  fontSize: '11px', 
                  marginTop: '8px', 
                  color: msg.role === 'user' ? '#0f766e' : '#94a3b8',
                  textAlign: msg.role === 'user' ? 'right' : 'left'
                }}>
                  {moment(msg.timestamp).format('HH:mm')}
                </div>
              </div>
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ display: 'flex', justifyContent: 'flex-start', width: '100%' }}>
            <div style={{ 
              display: 'flex', 
              gap: '12px', 
              alignItems: 'center', 
              background: 'white', 
              padding: '16px 20px', 
              borderRadius: '16px 16px 16px 0', 
              boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.01)',
              border: '1px solid #e2e8f0'
            }}>
              <Avatar size="small" icon={<RobotOutlined />} style={{ backgroundColor: '#f0fdfa', color: '#0d9488', border: '1px solid #99f6e4' }} />
              <div style={{ display: 'flex', gap: '4px' }}>
                <div style={{ width: '8px', height: '8px', backgroundColor: '#0d9488', borderRadius: '50%' }} className="animate-bounce" />
                <div style={{ width: '8px', height: '8px', backgroundColor: '#0d9488', borderRadius: '50%', animationDelay: '0.2s' }} className="animate-bounce" />
                <div style={{ width: '8px', height: '8px', backgroundColor: '#0d9488', borderRadius: '50%', animationDelay: '0.4s' }} className="animate-bounce" />
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Questions */}
      {messages.length < 2 && (
        <div style={{ marginBottom: '24px', padding: '0 16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            {quickQuestions.map((q, idx) => (
              <div
                key={idx}
                className="hover-up"
                style={{
                  background: 'white',
                  padding: '14px 16px',
                  borderRadius: '12px',
                  border: '1px solid #e2e8f0',
                  cursor: 'pointer',
                  fontSize: '13px',
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  lineHeight: '1.4'
                }}
                onClick={() => handleQuickQuestion(q)}
              >
                <BulbOutlined style={{ color: '#f59e0b', fontSize: '16px' }} /> <span>{q}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Chat Footer Input Area */}
      <div style={{ 
        background: 'white', 
        padding: '20px', 
        borderRadius: '16px', 
        boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.05)', 
        border: '1px solid #e2e8f0'
      }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-end' }}>
          <TextArea
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="请详细描述您的症状，例如：'我头痛三天了，伴有恶心'..."
            autoSize={{ minRows: 2, maxRows: 5 }}
            onPressEnter={(e) => {
              if (!e.shiftKey) {
                e.preventDefault()
                handleSendMessage()
              }
            }}
            style={{ 
              resize: 'none', 
              borderRadius: '8px',
              padding: '12px',
              border: '1px solid #cbd5e1'
            }}
          />
          <Button
            type="primary"
            icon={<SendOutlined />}
            onClick={handleSendMessage}
            loading={loading}
            className="btn-glow-teal"
            style={{ 
              height: '45px',
              padding: '0 24px', 
              borderRadius: '8px', 
              fontWeight: 'bold',
              border: 'none',
              background: 'linear-gradient(135deg, #0d9488 0%, #0d9488 100%)'
            }}
          >
            发送
          </Button>
        </div>
        
        {/* Symptom Tag suggestions */}
        <div style={{ marginTop: '16px', display: 'flex', gap: '8px', overflowX: 'auto', paddingBottom: '4px' }} className="scroll-premium">
          {commonSymptoms.slice(0, 10).map(sym => (
            <Tag
              key={sym}
              style={{
                cursor: 'pointer',
                padding: '4px 12px',
                borderRadius: '6px',
                border: '1px solid #e2e8f0',
                backgroundColor: '#f8fafc',
                color: '#475569',
                fontWeight: 500,
                transition: 'all 0.2s'
              }}
              className="hover-up"
              onClick={() => setInputValue(prev => prev ? `${prev}，${sym}` : sym)}
            >
              + {sym}
            </Tag>
          ))}
          <Tag 
            style={{ 
              cursor: 'pointer', 
              borderStyle: 'dashed',
              padding: '4px 12px',
              borderRadius: '6px',
              color: '#0d9488',
              borderColor: '#0d9488'
            }} 
            onClick={() => setSymptomModalVisible(true)}
          >
            更多症状...
          </Tag>
        </div>
      </div>

      {/* History Dialog */}
      <Modal
        title={<span style={{ fontWeight: 700 }}>挂号咨询历史对话</span>}
        open={historyModalVisible}
        onCancel={() => setHistoryModalVisible(false)}
        footer={null}
        bodyStyle={{ padding: '8px 0' }}
      >
        <List
          dataSource={consultationHistory}
          renderItem={item => (
            <List.Item
              style={{
                cursor: 'pointer',
                padding: '12px 24px',
                borderBottom: '1px solid #f1f5f9',
                transition: 'background-color 0.2s'
              }}
              className="hover-up"
              onClick={() => {
                loadHistoryConsultation(item.id)
                setHistoryModalVisible(false)
              }}
            >
              <List.Item.Meta
                avatar={<Avatar icon={<RobotOutlined />} style={{ backgroundColor: '#f0fdfa', color: '#0d9488' }} />}
                title={<span style={{ fontWeight: 'bold', color: '#1e293b' }}>{item.title}</span>}
                description={<span style={{ fontSize: '12px' }}>{moment(item.created_at).format('YYYY-MM-DD HH:mm')}</span>}
              />
              <Tag color="cyan">{item.message_count} 轮对话</Tag>
            </List.Item>
          )}
        />
      </Modal>

      {/* Symptoms Selector Dialog */}
      <Modal
        title={<span style={{ fontWeight: 700 }}>选择常见健康症状</span>}
        open={symptomModalVisible}
        onCancel={() => setSymptomModalVisible(false)}
        onOk={() => {
          const values = symptomForm.getFieldsValue()
          const selected = Object.values(values).flat().filter(Boolean)
          if (selected.length > 0) {
            setInputValue(prev => {
              const prefix = prev ? prev + '，' : ''
              return prefix + selected.join('，')
            })
          }
          setSymptomModalVisible(false)
          symptomForm.resetFields()
        }}
        okText="确认选择"
        cancelText="取消"
      >
        <Form form={symptomForm} style={{ paddingTop: '16px' }}>
          <div style={{ maxHeight: '360px', overflowY: 'auto' }}>
            <Form.Item name="symptoms">
              <Select 
                mode="multiple" 
                placeholder="请多选选择您的症状" 
                style={{ width: '100%' }}
                maxTagCount="responsive"
              >
                {commonSymptoms.map(s => <Option key={s} value={s}>{s}</Option>)}
              </Select>
            </Form.Item>
            <div style={{ color: '#64748b', fontSize: '13px', marginTop: '8px' }}>
              提示：选择完成后将自动填充到主输入框中，您可以继续补充病情细节描述。
            </div>
          </div>
        </Form>
      </Modal>
    </div>
  )
}
