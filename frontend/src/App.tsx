import React, { Suspense, useEffect } from 'react'
import { HashRouter } from 'react-router-dom'
import { ConfigProvider } from 'antd'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import zhCN from 'antd/locale/zh_CN'
import 'antd/dist/reset.css'
import './App.css'

import AppRouter from './router'
import ErrorBoundary from './components/ErrorBoundary'
import { useAuthStore } from './stores/authStore'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

function App() {
  useEffect(() => {
    const path = window.location.pathname.toLowerCase()
    const hasHash = !!window.location.hash
    const toHash = (p: string) => { window.location.hash = p }
    if (!hasHash) {
      if (path === '/login' || path === '/admin/login' || path === '/patient/login' || path === '/doctor/login' || path === '/pharmacy/login') {
        toHash('/login')
      } else if (path === '/register' || path === '/patient/register') {
        toHash('/register')
      } else if (path === '/' || path === '') {
        toHash('/login')
      }
    }
  }, [])
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#0d9488', // Teal
          colorInfo: '#4f46e5', // Indigo
          colorSuccess: '#10b981', // Emerald
          colorWarning: '#f59e0b', // Amber
          colorError: '#ef4444', // Rose/Red
          colorTextBase: '#1f2937', // Dark Gray
          borderRadius: 12,
          fontFamily: '"Outfit", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
        },
        components: {
          Card: {
            boxShadowTertiary: '0 10px 30px -10px rgba(0, 0, 0, 0.04), 0 1px 1px rgba(0, 0, 0, 0.01)',
          },
          Button: {
            controlHeight: 40,
            borderRadius: 8,
          },
          Input: {
            controlHeight: 40,
            borderRadius: 8,
          },
          Select: {
            controlHeight: 40,
            borderRadius: 8,
          },
        }
      }}
    >
      <QueryClientProvider client={queryClient}>
        <HashRouter>
          <Suspense fallback={
            <div style={{ 
              display: 'flex', 
              justifyContent: 'center', 
              alignItems: 'center', 
              height: '100vh',
              fontSize: '16px',
              color: '#0d9488',
              fontWeight: '600'
            }}>
              <div className="animate-pulse">正在进入健康管理系统...</div>
            </div>
          }>
            <ErrorBoundary>
              <AppRouter />
            </ErrorBoundary>
          </Suspense>
        </HashRouter>
      </QueryClientProvider>
    </ConfigProvider>
  )
}

export default App
