import { useEffect, useState } from 'react'
import { Loader2, ArrowUpRight, ArrowDownRight } from 'lucide-react'
import { teacherService } from '../services'
import { getDirection } from '../utils/directions'
import { t, getLocale } from '../i18n'

export default function GrantHistory({ service = teacherService, all = false }) {
  const [items, setItems] = useState(null)

  useEffect(() => {
    service
      .getGrants(all ? { all: true } : undefined)
      .then((res) => setItems(res.data.transactions || []))
      .catch(() => setItems([]))
  }, [service, all])

  const total = (items || []).reduce((sum, tt) => sum + (tt.type === 'earn' ? tt.amount : -tt.amount), 0)

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{all ? t('Coin tarixi') : t('Men bergan coinlar')}</h1>
          <p className="text-space-400 text-sm">{t('Oxirgi 100 ta amal')}</p>
        </div>
        {items && (
          <span className="px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold">
            {t('Jami:')} {total > 0 ? '+' : ''}{total} coin
          </span>
        )}
      </div>
      <div className="glass-card overflow-hidden">
        {!items ? (
          <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
        ) : items.length === 0 ? (
          <p className="text-center text-space-500 py-16">{t('Hali coin berilmagan')}</p>
        ) : (
          <div className="divide-y divide-space-700/50">
            {items.map((tt) => {
              const earn = tt.type === 'earn'
              const d = getDirection(tt.user?.direction)
              return (
                <div key={tt._id} className="flex items-center gap-3 p-4">
                  <span className={`w-9 h-9 rounded-lg flex items-center justify-center ${earn ? 'bg-emerald-500/15 text-emerald-400' : 'bg-red-500/15 text-red-400'}`}>
                    {earn ? <ArrowUpRight size={18} /> : <ArrowDownRight size={18} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">
                      {tt.user?.name || t('O‘quvchi')} <span className={`text-xs ${d.text}`}>· {t(d.label)}</span>
                    </p>
                    <p className="text-xs text-space-400 truncate">
                      {t(tt.description)}
                      {tt.group?.name ? ` · ${tt.group.name}` : ''}
                      {all && tt.givenBy ? ` · ${tt.givenBy.name}` : ''} · {new Date(tt.createdAt).toLocaleString(getLocale())}
                    </p>
                  </div>
                  <span className={`font-bold tabular-nums ${earn ? 'text-emerald-400' : 'text-red-400'}`}>
                    {earn ? '+' : '−'}{tt.amount}
                  </span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
