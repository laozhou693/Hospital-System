import { cn } from '@/lib/utils'

// Empty component
export default function Empty() {
  return (
    <div className={cn('flex h-full items-center justify-center')} style={{ color: 'var(--color-text)', background: 'var(--color-bg)', padding: 24, borderRadius: 8 }}>
      暂无内容
    </div>
  )
}
