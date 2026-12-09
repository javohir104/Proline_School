import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { Swords, Loader2, X, Trophy, Clock, Check, RotateCcw, ArrowLeft, Coins, Zap, Bot } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { battleService } from '../services'
import { useAuth } from '../context/AuthContext'
import { getDirection } from '../utils/directions'
import { Avatar } from '../components/ui'
import { t, errorText } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

const POLL_MS = 1500
const FEEDBACK_MS = 900

export default function BattleRoom() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const [battle, setBattle] = useState(null)
  const [clockOffset, setClockOffset] = useState(0)
  const [feedback, setFeedback] = useState(null) // { selected, correct, correctIndex, points }
  const [now, setNow] = useState(Date.now())
  const submittingRef = useRef(false)
  const refreshedRef = useRef(false)

  const load = useCallback(async () => {
    try {
      const res = await battleService.get(id)
      const b = res.data.battle
      setClockOffset(new Date(b.serverTime).getTime() - Date.now())
      setBattle(b)
      return b
    } catch (err) {
      toast.error(errorText(err, 'Battle topilmadi'))
      navigate('/user/battle', { replace: true })
      return null
    }
  }, [id, navigate])

  // So'rov bilan holatni yangilab turish
  const statusRef = useRef(null)
  useEffect(() => {
    statusRef.current = battle?.status ?? null
  }, [battle?.status])

  useEffect(() => {
    load()
    const tt = setInterval(() => {
      const status = statusRef.current
      if (status === 'finished' || status === 'cancelled') return
      if (!submittingRef.current) load()
    }, POLL_MS)
    return () => clearInterval(tt)
  }, [load])

  // Taymer uchun soat
  useEffect(() => {
    const tt = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(tt)
  }, [])

  const me = battle?.players.find((p) => p.isMe)
  const opponent = battle?.players.find((p) => !p.isMe)
  const index = me?.answeredCount ?? 0
  const question = battle?.questions?.[index]
  const isPlaying = battle?.status === 'active' && me && !me.finished

  const deadline =
    isPlaying && me.questionShownAt
      ? new Date(me.questionShownAt).getTime() + battle.timePerQuestion * 1000 - clockOffset
      : null
  const secondsLeft = deadline ? Math.max(0, Math.ceil((deadline - now) / 1000)) : 0

  const submit = useCallback(
    async (option) => {
      if (submittingRef.current || !isPlaying) return
      submittingRef.current = true
      try {
        const res = await battleService.answer(id, index, option)
        setFeedback({ selected: option, ...res.data })
        setTimeout(async () => {
          await load()
          setFeedback(null)
          submittingRef.current = false
        }, FEEDBACK_MS)
      } catch (err) {
        toast.error(errorText(err, 'Javob yuborilmadi'))
        await load()
        submittingRef.current = false
      }
    },
    [id, index, isPlaying, load]
  )

  // Vaqt tugasa — javobsiz o'tkazamiz
  useEffect(() => {
    if (isPlaying && deadline && now >= deadline && !feedback) submit(-1)
  }, [now, deadline, isPlaying, feedback, submit])

  // Battle tugaganda balans/XP ni yangilash
  useEffect(() => {
    if (battle?.status === 'finished' && !refreshedRef.current) {
      refreshedRef.current = true
      refreshUser()
    }
  }, [battle?.status, refreshUser])

  const cancel = async () => {
    if (!(await confirmDialog({ title: 'Rostdan ham bekor qilmoqchimisiz?', message: t('Raqib qidiruvi to‘xtatiladi.'), confirmText: 'Bekor qilish', cancelText: 'Qolish', danger: true }))) return
    try {
      await battleService.cancel(id)
    } catch {
      // raqib shu payt qo'shilgan bo'lishi mumkin
    }
    navigate('/user/battle')
  }

  const playBot = async () => {
    if (!(await confirmDialog({ title: 'Rostdan ham boshlamoqchimisiz?', message: t('Raqib qidiruvi to‘xtab, bot bilan o‘yin boshlanadi.'), confirmText: 'Boshlash' }))) return
    try {
      const res = await battleService.bot(battle.direction)
      navigate(`/user/battle/${res.data.battleId}`, { replace: true })
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  const playAgain = async () => {
    if (!(await confirmDialog({ title: 'Rostdan ham boshlamoqchimisiz?', message: t('Yangi battle boshlanadi.'), confirmText: 'Boshlash' }))) return
    try {
      const res = battle.isBot ? await battleService.bot(battle.direction) : await battleService.find(battle.direction)
      refreshedRef.current = false
      navigate(`/user/battle/${res.data.battleId}`)
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  if (!battle) {
    return (
      <div className="flex justify-center py-24">
        <Loader2 className="animate-spin text-mars-500" size={36} />
      </div>
    )
  }

  const dir = getDirection(battle.direction)

  if (battle.status === 'cancelled') {
    return (
      <Centered>
        <p className="text-space-400">{t('Bu battle bekor qilingan.')}</p>
        <Link to="/user/battle" className="mars-btn mt-6">{t('Battle sahifasiga qaytish')}</Link>
      </Centered>
    )
  }

  if (battle.status === 'waiting') {
    return (
      <Centered>
        <div className="relative w-40 h-40 mx-auto mb-8">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="absolute inset-0 rounded-full border-2 border-mars-500/50"
              initial={{ scale: 0.4, opacity: 0.9 }}
              animate={{ scale: 1.4, opacity: 0 }}
              transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8 }}
            />
          ))}
          <div className={`absolute inset-8 rounded-full bg-gradient-to-br ${dir.color} flex items-center justify-center text-2xl font-extrabold text-white`}>
            {dir.short}
          </div>
        </div>
        <h2 className="text-2xl font-bold">{t('Raqib qidirilmoqda...')}</h2>
        <p className="text-space-400 mt-2">{t('{subject} fanidan raqib kutilmoqda. Sahifani yopmang.', { subject: t(dir.label) })}</p>
        <div className="flex flex-col sm:flex-row gap-3 mt-8">
          <button onClick={playBot} className="mars-btn gap-2">
            <Bot size={18} /> {t('Bot bilan o‘ynash')}
          </button>
          <button onClick={cancel} className="mars-btn-outline gap-2">
            <X size={18} /> {t('Bekor qilish')}
          </button>
        </div>
        <p className="text-xs text-space-500 mt-3">{t('Raqib topilmasa, bot bilan mashq qilishingiz mumkin')}</p>
      </Centered>
    )
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <Scoreboard me={me} opponent={opponent} dir={dir} total={battle.questionCount} />

      {battle.status === 'finished' ? (
        <Result battle={battle} me={me} opponent={opponent} onPlayAgain={playAgain} />
      ) : me?.finished ? (
        <Centered small>
          <Loader2 className="animate-spin text-mars-500 mx-auto mb-4" size={32} />
          <h2 className="text-xl font-bold">{t('Siz tugatdingiz!')}</h2>
          <p className="text-space-400 mt-1">{t('Raqib javoblarini kutyapmiz ({done}/{total})', { done: opponent?.answeredCount ?? 0, total: battle.questionCount })}</p>
        </Centered>
      ) : question ? (
        <QuestionCard
          question={question}
          index={index}
          total={battle.questionCount}
          secondsLeft={secondsLeft}
          timeLimit={battle.timePerQuestion}
          feedback={feedback}
          onAnswer={submit}
        />
      ) : null}
    </div>
  )
}

function Centered({ children, small = false }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      className={`glass-card text-center flex flex-col items-center ${small ? 'p-10' : 'p-10 md:p-16 max-w-xl mx-auto mt-6'}`}
    >
      {children}
    </motion.div>
  )
}

function PlayerSide({ player, align = 'left', total }) {
  const user = player?.user
  return (
    <div className={`flex items-center gap-3 min-w-0 ${align === 'right' ? 'flex-row-reverse text-right' : ''}`}>
      {player?.isBot ? (
        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-sky-500 to-indigo-700 flex items-center justify-center shrink-0">
          <Bot size={24} className="text-white" />
        </div>
      ) : (
        <Avatar name={user?.name} src={user?.avatar} size="w-12 h-12" />
      )}
      <div className="min-w-0">
        <p className="font-semibold truncate">{player?.isMe ? t('Siz') : player?.isBot ? t('ProBot 🤖') : user?.name || t('Raqib')}</p>
        <p className="text-xs text-space-400">
          {player?.answeredCount ?? 0}/{total} javob
        </p>
      </div>
    </div>
  )
}

function Scoreboard({ me, opponent, dir, total }) {
  return (
    <div className="glass-card p-4 md:p-5">
      <div className="flex items-center justify-between gap-3">
        <PlayerSide player={me} total={total} />
        <div className="text-center shrink-0">
          <p className={`text-[11px] font-semibold uppercase tracking-wider ${dir.text}`}>{t(dir.label)}</p>
          <p className="text-2xl md:text-3xl font-extrabold tabular-nums">
            <span className="text-mars-400">{me?.score ?? 0}</span>
            <span className="text-space-500 mx-2">:</span>
            <span>{opponent?.score ?? 0}</span>
          </p>
        </div>
        <PlayerSide player={opponent} align="right" total={total} />
      </div>
    </div>
  )
}

function QuestionCard({ question, index, total, secondsLeft, timeLimit, feedback, onAnswer }) {
  const pct = (secondsLeft / timeLimit) * 100
  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={index}
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: -40 }}
        className="glass-card p-6 md:p-8"
      >
        <div className="flex items-center justify-between mb-4">
          <span className="text-sm text-space-400">
            {t('Savol')} <b className="text-white">{index + 1}</b> / {total}
          </span>
          <span className={`flex items-center gap-1.5 font-bold tabular-nums ${secondsLeft <= 5 ? 'text-red-400' : 'text-white'}`}>
            <Clock size={18} /> {secondsLeft}s
          </span>
        </div>
        <div className="h-1.5 rounded-full bg-space-700 overflow-hidden mb-6">
          <div
            className={`h-full transition-[width] duration-300 ${secondsLeft <= 5 ? 'bg-red-500' : 'bg-mars-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>

        <h2 className="text-xl font-semibold leading-snug">{question.text}</h2>
        {question.code && (
          <pre className="mt-4 p-4 rounded-xl bg-space-900/60 border border-space-700 text-base text-white whitespace-pre-wrap font-sans">
            <code>{question.code}</code>
          </pre>
        )}

        <div className="grid gap-3 mt-6">
          {question.options.map((opt, i) => {
            let cls = 'border-space-600 bg-space-800/60 hover:border-mars-500 hover:bg-space-700/60'
            if (feedback) {
              if (i === feedback.correctIndex) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-200'
              else if (i === feedback.selected) cls = 'border-red-500 bg-red-500/15 text-red-200'
              else cls = 'border-space-700 bg-space-800/40 opacity-60'
            }
            return (
              <button
                key={i}
                disabled={!!feedback}
                onClick={() => onAnswer(i)}
                className={`flex items-center gap-3 text-left p-4 rounded-xl border transition-colors ${cls}`}
              >
                <span className="w-8 h-8 rounded-lg bg-space-700 flex items-center justify-center text-sm font-bold shrink-0">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="font-medium">{opt}</span>
              </button>
            )
          })}
        </div>

        {feedback && (
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className={`mt-5 text-center font-semibold ${feedback.correct ? 'text-emerald-400' : 'text-red-400'}`}
          >
            {feedback.correct ? t('To‘g‘ri! +{n} ball', { n: feedback.points }) : feedback.selected === -1 ? t('Vaqt tugadi') : t('Noto‘g‘ri')}
          </motion.p>
        )}
      </motion.div>
    </AnimatePresence>
  )
}

function Result({ battle, me, opponent, onPlayAgain }) {
  const myId = me?.user?._id
  const outcome = battle.isDraw ? 'draw' : String(battle.winner?._id || battle.winner) === String(myId) ? 'win' : 'loss'
  const reward = battle.rewards?.[outcome] || { coins: 0, xp: 0 }
  const title = { win: 'G‘alaba!', loss: 'Mag‘lubiyat', draw: 'Durang' }[outcome]
  const color = { win: 'text-emerald-400', loss: 'text-red-400', draw: 'text-amber-300' }[outcome]

  return (
    <motion.div initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="space-y-6">
      <div className="glass-card p-8 text-center">
        <motion.div
          initial={{ rotate: -10, scale: 0.6 }}
          animate={{ rotate: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 220 }}
          className={`w-20 h-20 mx-auto rounded-2xl flex items-center justify-center ${
            outcome === 'win' ? 'bg-amber-500/20 text-amber-400' : 'bg-space-700 text-space-300'
          }`}
        >
          {outcome === 'win' ? <Trophy size={40} /> : <Swords size={40} />}
        </motion.div>
        <h2 className={`text-3xl font-extrabold mt-4 ${color}`}>{t(title)}</h2>
        <p className="text-space-400 mt-1">
          {t('{me}/{total} to‘g‘ri javob · raqib {op}/{total}', { me: me?.correctCount ?? 0, op: opponent?.correctCount ?? 0, total: battle.questionCount })}
        </p>
        <div className="flex justify-center gap-3 mt-5">
          {reward.coins > 0 && (
            <span className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/15 border border-amber-500/40 text-amber-300 font-semibold">
              <Coins size={18} /> +{reward.coins} coin
            </span>
          )}
          <span className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 font-semibold">
            <Zap size={18} /> +{reward.xp} XP
          </span>
        </div>
        <div className="flex flex-col sm:flex-row justify-center gap-3 mt-8">
          <button onClick={onPlayAgain} className="mars-btn gap-2">
            <RotateCcw size={18} /> {t('Yana o‘ynash')}
          </button>
          <Link to="/user/battle" className="mars-btn-outline gap-2">
            <ArrowLeft size={18} /> {t('Battle sahifasi')}
          </Link>
        </div>
      </div>

      {/* Savollar tahlili */}
      <div className="glass-card p-6">
        <h3 className="font-semibold mb-4">{t('Javoblar tahlili')}</h3>
        <div className="space-y-3">
          {battle.questions.map((q, i) => {
            const a = me?.answers?.find((x) => x.index === i)
            return (
              <div key={q._id || i} className="p-4 rounded-xl bg-space-800/50 border border-space-700/50">
                <div className="flex items-start gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                      a?.correct ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {a?.correct ? <Check size={14} /> : <X size={14} />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{q.text}</p>
                    {q.code && (
                      <pre className="mt-2 p-3 rounded-lg bg-space-900/60 text-xs text-space-200 whitespace-pre-wrap font-sans">{q.code}</pre>
                    )}
                    <p className="text-xs text-space-400 mt-2">
                      {t('To‘g‘ri javob:')} <span className="text-emerald-400">{q.options[q.correctIndex]}</span>
                      {a && !a.correct && (
                        <>
                          {' · '}{t('Sizniki:')}{' '}
                          <span className="text-red-400">{a.option === -1 ? t('vaqt tugadi') : q.options[a.option]}</span>
                        </>
                      )}
                    </p>
                  </div>
                  {a?.points > 0 && <span className="text-xs font-semibold text-mars-400">+{a.points}</span>}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </motion.div>
  )
}
