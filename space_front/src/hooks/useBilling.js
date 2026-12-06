import { useCallback, useEffect, useState } from 'react'
import { studentService } from '../services'

// Oylik to'lov holati (banner, do'kon bloki). 'billing-changed' hodisasi bilan yangilanadi.
export const notifyBillingChanged = () => window.dispatchEvent(new Event('billing-changed'))

export default function useBilling({ enabled = true } = {}) {
  const [billing, setBilling] = useState(null)

  const load = useCallback(() => {
    if (!enabled) return Promise.resolve(null)
    return studentService
      .getBillingStatus()
      .then((res) => {
        setBilling(res.data.billing)
        return res.data.billing
      })
      .catch(() => null)
  }, [enabled])

  useEffect(() => {
    load()
    const onChange = () => load()
    window.addEventListener('billing-changed', onChange)
    // Kun almashganda ham holat o'zgaradi — 5 daqiqada bir tekshiramiz
    const tt = setInterval(load, 5 * 60 * 1000)
    return () => {
      window.removeEventListener('billing-changed', onChange)
      clearInterval(tt)
    }
  }, [load])

  return { billing, reload: load }
}
