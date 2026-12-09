import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Minus, Pencil, Trash2, X, Loader2, ImagePlus, Coins, Package, EyeOff } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { adminService } from '../services'
import { compressImage } from '../utils/image'
import { t, errorText } from '../i18n'
import { confirmDialog } from '../components/ConfirmDialog'

const EMPTY = { name: '', description: '', price: 50, stock: 1, image: '', category: '', isActive: true }

export default function AdminShop() {
  const [products, setProducts] = useState(null)
  const [editing, setEditing] = useState(null)
  const [busy, setBusy] = useState({})

  const load = () =>
    adminService
      .getProducts()
      .then((res) => setProducts(res.data.products || []))
      .catch((err) => {
        toast.error(errorText(err, 'Yuklab bo‘lmadi'))
        setProducts([])
      })

  useEffect(() => {
    load()
  }, [])

  const replace = (p) => setProducts((list) => list.map((x) => (x._id === p._id ? p : x)))

  const stock = async (p, delta) => {
    setBusy((b) => ({ ...b, [p._id]: true }))
    try {
      const res = await adminService.adjustStock(p._id, delta)
      replace(res.data.product)
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setBusy((b) => ({ ...b, [p._id]: false }))
    }
  }

  const remove = async (p) => {
    if (!(await confirmDialog({ title: 'Rostdan ham davom etmoqchimisiz?', message: t('"{name}" o‘chirilsinmi?', { name: p.name }), danger: true }))) return
    try {
      await adminService.deleteProduct(p._id)
      setProducts((list) => list.filter((x) => x._id !== p._id))
      toast.success(t('O‘chirildi'))
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('Do‘kon')}</h1>
          <p className="text-space-400 text-sm">{t('O‘quvchilar coinlariga sotib oladigan mahsulotlar')}</p>
        </div>
        <button onClick={() => setEditing({ ...EMPTY })} className="mars-btn gap-2">
          <Plus size={18} /> {t('Mahsulot qo‘shish')}
        </button>
      </div>

      {!products ? (
        <div className="flex justify-center py-16"><Loader2 className="animate-spin text-mars-500" size={30} /></div>
      ) : products.length === 0 ? (
        <button onClick={() => setEditing({ ...EMPTY })} className="w-full glass-card p-14 text-center border-dashed hover:border-mars-500 transition-colors">
          <Package className="mx-auto text-space-600" size={48} />
          <p className="text-space-300 mt-3 font-medium">{t('Do‘kon bo‘sh')}</p>
          <p className="text-space-500 text-sm">{t('Birinchi mahsulotni qo‘shing')}</p>
        </button>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
          {products.map((p) => (
            <motion.div key={p._id} layout className={`glass-card overflow-hidden flex flex-col ${!p.isActive ? 'opacity-60' : ''}`}>
              <div className="relative aspect-[4/3] bg-space-700/50">
                {p.image ? (
                  <img src={p.image} alt={p.name} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-space-600"><Package size={48} /></div>
                )}
                <span className="absolute top-3 left-3 flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/70 text-amber-300 text-sm font-bold">
                  <Coins size={14} /> {p.price}
                </span>
                {!p.isActive && (
                  <span className="absolute top-3 right-3 flex items-center gap-1 px-2 py-1 rounded-lg bg-black/70 text-xs text-space-300">
                    <EyeOff size={12} /> yashirin
                  </span>
                )}
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <p className="font-semibold">{p.name}</p>
                {p.description && <p className="text-xs text-space-400 mt-1 line-clamp-2">{t(p.description)}</p>}
                <div className="mt-auto pt-4 flex items-center justify-between gap-2">
                  <div className="flex items-center rounded-xl border border-space-600 overflow-hidden">
                    <button onClick={() => stock(p, -1)} disabled={busy[p._id] || p.stock <= 0} className="w-9 h-9 flex items-center justify-center hover:bg-space-700 disabled:opacity-30">
                      <Minus size={16} />
                    </button>
                    <span className={`w-12 text-center font-bold tabular-nums ${p.stock === 0 ? 'text-red-400' : ''}`}>{p.stock}</span>
                    <button onClick={() => stock(p, 1)} disabled={busy[p._id]} className="w-9 h-9 flex items-center justify-center hover:bg-space-700 disabled:opacity-30">
                      <Plus size={16} />
                    </button>
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => setEditing({ ...p })} className="p-2 rounded-lg hover:bg-space-700 text-space-300" title={t('Tahrirlash')}><Pencil size={16} /></button>
                    <button onClick={() => remove(p)} className="p-2 rounded-lg hover:bg-red-500/15 text-red-400" title={t('O‘chirish')}><Trash2 size={16} /></button>
                  </div>
                </div>
                <p className="text-[11px] text-space-500 mt-1.5">{p.stock === 0 ? t('Qolmagan — o‘quvchilar sotib ololmaydi') : `${p.stock} dona qoldi`}</p>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <ProductModal
            initial={editing}
            onClose={() => setEditing(null)}
            onSaved={(p, isNew) => {
              setEditing(null)
              if (isNew) setProducts((list) => [p, ...(list || [])])
              else replace(p)
            }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

function ProductModal({ initial, onClose, onSaved }) {
  const [form, setForm] = useState(initial)
  const [saving, setSaving] = useState(false)
  const [processing, setProcessing] = useState(false)
  const fileRef = useRef(null)
  const isEdit = Boolean(initial._id)

  const pickImage = async (file) => {
    if (!file) return
    setProcessing(true)
    try {
      const image = await compressImage(file)
      setForm((f) => ({ ...f, image }))
    } catch (err) {
      toast.error(err.message)
    } finally {
      setProcessing(false)
    }
  }

  const submit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) return toast.error(t('Nomini kiriting'))
    const payload = {
      name: form.name.trim(),
      description: form.description?.trim() || '',
      price: Math.max(0, parseInt(form.price, 10) || 0),
      stock: Math.max(0, parseInt(form.stock, 10) || 0),
      image: form.image || null,
      category: form.category?.trim() || 'general',
      isActive: form.isActive,
    }
    setSaving(true)
    try {
      const res = isEdit ? await adminService.updateProduct(initial._id, payload) : await adminService.createProduct(payload)
      toast.success(isEdit ? t('Saqlandi') : t('Mahsulot qo‘shildi'))
      onSaved(res.data.product, !isEdit)
    } catch (err) {
      toast.error(errorText(err, 'Xatolik'))
    } finally {
      setSaving(false)
    }
  }

  const step = (key, delta) => setForm((f) => ({ ...f, [key]: Math.max(0, (parseInt(f[key], 10) || 0) + delta) }))

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start md:items-center justify-center p-4 overflow-y-auto">
      <motion.form
        initial={{ y: 24, scale: 0.97 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 24, scale: 0.97 }}
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="w-full max-w-lg bg-space-800 border border-space-700 rounded-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold">{isEdit ? t('Mahsulotni tahrirlash') : t('Yangi mahsulot')}</h2>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-space-700"><X size={20} /></button>
        </div>

        <div
          onClick={() => fileRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            pickImage(e.dataTransfer.files?.[0])
          }}
          className="relative aspect-[4/3] rounded-xl border-2 border-dashed border-space-600 hover:border-mars-500 bg-space-900/40 cursor-pointer overflow-hidden flex items-center justify-center transition-colors"
        >
          {processing ? (
            <Loader2 className="animate-spin text-mars-500" size={28} />
          ) : form.image ? (
            <>
              <img src={form.image} alt="" className="w-full h-full object-cover" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  setForm((f) => ({ ...f, image: '' }))
                }}
                className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/70 hover:bg-black"
              >
                <X size={16} />
              </button>
            </>
          ) : (
            <div className="text-center text-space-400">
              <ImagePlus className="mx-auto" size={36} />
              <p className="text-sm mt-2">{t('Rasm yuklash')}</p>
              <p className="text-xs text-space-500">{t('bosing yoki shu yerga tashlang')}</p>
            </div>
          )}
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => pickImage(e.target.files?.[0])} />
        </div>

        <input className="input-field" placeholder={t('Nomi (masalan: ProLine futbolka)')} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} maxLength={200} />
        <textarea className="input-field min-h-[70px]" placeholder={t('Tavsif (ixtiyoriy)')} value={form.description || ''} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={2000} />

        <div className="grid grid-cols-2 gap-4">
          {[
            { key: 'price', label: 'Narxi (coin)', stepBy: 10 },
            { key: 'stock', label: 'Soni (dona)', stepBy: 1 },
          ].map(({ key, label, stepBy }) => (
            <div key={key} className="space-y-1.5">
              <span className="text-sm text-space-300">{label}</span>
              <div className="flex items-center rounded-xl border border-space-600 overflow-hidden">
                <button type="button" onClick={() => step(key, -stepBy)} className="w-11 h-11 flex items-center justify-center hover:bg-space-700"><Minus size={16} /></button>
                <input type="number" min={0} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })} className="w-full bg-transparent text-center font-bold outline-none tabular-nums" />
                <button type="button" onClick={() => step(key, stepBy)} className="w-11 h-11 flex items-center justify-center hover:bg-space-700"><Plus size={16} /></button>
              </div>
            </div>
          ))}
        </div>

        <label className="flex items-center gap-2 text-sm text-space-300">
          <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
          {t('Sotuvda (o‘quvchilarga ko‘rinadi)')}
        </label>

        <div className="flex justify-end gap-3">
          <button type="button" onClick={onClose} className="mars-btn-outline">{t('Bekor qilish')}</button>
          <button type="submit" disabled={saving || processing} className="mars-btn gap-2">
            {saving && <Loader2 size={18} className="animate-spin" />} {t('Saqlash')}
          </button>
        </div>
      </motion.form>
    </motion.div>
  )
}
