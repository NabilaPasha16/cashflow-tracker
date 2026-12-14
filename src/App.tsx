import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import './App.css'
import { ensureAnonymousSession, isSupabaseConfigured, supabase } from './lib/supabase'

type TransactionType = 'income' | 'expense'

type Transaction = {
  id: string
  description: string
  category: string
  date: string
  amount: number
  type: TransactionType
}

type Profile = {
  name: string
  email: string
}

type IconName =
  | 'grid'
  | 'arrows'
  | 'chart'
  | 'wallet'
  | 'plus'
  | 'sun'
  | 'moon'
  | 'search'
  | 'calendar'
  | 'arrowUp'
  | 'arrowDown'
  | 'coffee'
  | 'home'
  | 'shopping'
  | 'car'
  | 'briefcase'
  | 'close'
  | 'trash'
  | 'edit'

const THEME_KEY = 'cashflow-tracker-theme'

const iconContent: Record<IconName, ReactNode> = {
  grid: <><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="3.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /></>,
  arrows: <><path d="M7 7h12l-3-3" /><path d="M17 17H5l3 3" /><path d="M19 7l-3 3M5 17l3-3" /></>,
  chart: <><path d="M4 19V5" /><path d="M4 19h16" /><path d="m7 15 4-4 3 2 5-6" /><path d="M16 7h3v3" /></>,
  wallet: <><rect x="3" y="6" width="18" height="14" rx="2.5" /><path d="M3 9h18" /><path d="M16 14h2" /><path d="M7 6V4.5A1.5 1.5 0 0 1 8.5 3H18" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>,
  moon: <path d="M20.5 15.5A8.5 8.5 0 0 1 8.5 3.5 8.5 8.5 0 1 0 20.5 15.5Z" />,
  search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  arrowUp: <><path d="M12 19V5" /><path d="m6 11 6-6 6 6" /></>,
  arrowDown: <><path d="M12 5v14" /><path d="m18 13-6 6-6-6" /></>,
  coffee: <><path d="M5 8h12v8a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V8Z" /><path d="M17 10h1a3 3 0 1 1 0 6h-2M8 3v2m5-2v2" /></>,
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V10Z" /><path d="M9 21v-8h6v8" /></>,
  shopping: <><path d="M5 8h14l-1 13H6L5 8Z" /><path d="M9 8a3 3 0 0 1 6 0" /></>,
  car: <><path d="m5 11 1.5-5h11L19 11l1.5 2v5H3.5v-5L5 11Z" /><path d="M5 11h14M6 18v2m12-2v2M6.5 15h.01M17.5 15h.01" /></>,
  briefcase: <><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2m-13 5h18m-11 0v2h4v-2" /></>,
  close: <><path d="m18 6-12 12M6 6l12 12" /></>,
  trash: <><path d="M4 7h16M10 11v6m4-6v6M5 7l1 14h12l1-14M9 7V4h6v3" /></>,
  edit: <><path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16l-1 4Z" /></>,
}

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {iconContent[name]}
    </svg>
  )
}

function dateDaysAgo(days: number) {
  const date = new Date()
  date.setDate(date.getDate() - days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function getInitials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toLocaleUpperCase('id-ID') ?? '').join('')
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount)
}

function formatDate(dateString: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${dateString}T00:00:00`))
}

function getMonthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState(isSupabaseConfigured)
  const [authError, setAuthError] = useState<string | null>(null)
  const [authRetryCount, setAuthRetryCount] = useState(0)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [loadedTransactionsForUser, setLoadedTransactionsForUser] = useState<string | null>(null)
  const [storageError, setStorageError] = useState<string | null>(null)
  const [isSavingTransaction, setIsSavingTransaction] = useState(false)
  const userId = session?.user.id
  const isTransactionsLoading = Boolean(userId && loadedTransactionsForUser !== userId)
  const userName = session?.user.user_metadata.full_name
  const visibleTransactions = useMemo(
    () => userId && loadedTransactionsForUser === userId ? transactions : [],
    [loadedTransactionsForUser, transactions, userId],
  )
  const profile: Profile = {
    name: typeof userName === 'string' && userName.trim()
      ? userName
      : session?.user.is_anonymous
        ? 'Tamu'
        : session?.user.email?.split('@')[0] ?? 'Pengguna',
    email: session?.user.email ?? '',
  }
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [month, setMonth] = useState(getMonthKey(new Date()))
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all')
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [activeNav, setActiveNav] = useState<'overview' | 'transactions'>('overview')

  useEffect(() => {
    document.documentElement.dataset.theme = theme
  }, [theme])

  useEffect(() => {
    if (!supabase) return

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession)
      if (nextSession) {
        setIsAuthLoading(false)
        setAuthError(null)
      }
      if (event === 'SIGNED_OUT') {
        setTransactions([])
        setLoadedTransactionsForUser(null)
      }
    })

    let isActive = true
    void ensureAnonymousSession()
      .then((nextSession) => {
        if (!isActive) return
        setSession(nextSession)
        setAuthError(null)
      })
      .catch((error: unknown) => {
        if (!isActive) return
        setAuthError(error instanceof Error ? error.message : 'Sesi tamu Supabase gagal dibuat.')
      })
      .finally(() => {
        if (isActive) setIsAuthLoading(false)
      })

    return () => {
      isActive = false
      subscription.unsubscribe()
    }
  }, [authRetryCount])

  useEffect(() => {
    if (!supabase || !userId) return

    let isActive = true
    void supabase
      .from('transactions')
      .select('id, title, category, date, amount, type')
      .order('date', { ascending: false })
      .then(({ data, error }) => {
        if (!isActive) return
        if (error) {
          setStorageError(`Transaksi gagal dimuat: ${error.message}`)
          setTransactions([])
        } else {
          setTransactions((data ?? []).map((item) => ({
            id: item.id,
            description: item.title,
            category: item.category,
            date: item.date,
            amount: Number(item.amount),
            type: item.type as TransactionType,
          })))
          setStorageError(null)
        }
        setLoadedTransactionsForUser(userId)
      })

    return () => { isActive = false }
  }, [userId])

  function toggleTheme() {
    const nextTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(nextTheme)
    try {
      window.localStorage.setItem(THEME_KEY, nextTheme)
    } catch {
      setStorageError('Preferensi tema tidak dapat disimpan di browser ini.')
    }
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const name = String(formData.get('name')).trim()
    if (!name) return

    if (!supabase) return
    const { data, error } = await supabase.auth.updateUser({ data: { full_name: name } })
    if (error) {
      setStorageError(`Profil gagal disimpan: ${error.message}`)
      return
    }
    if (session) setSession({ ...session, user: data.user })
    setStorageError(null)
    setIsProfileModalOpen(false)
  }

  const monthTransactions = useMemo(
    () => visibleTransactions.filter((item) => item.date.startsWith(month)),
    [month, visibleTransactions],
  )
  const income = monthTransactions.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0)
  const expense = monthTransactions.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0)
  const balance = visibleTransactions.reduce((sum, item) => sum + (item.type === 'income' ? item.amount : -item.amount), 0)

  const filteredTransactions = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('id-ID')
    return [...monthTransactions]
      .filter((item) => typeFilter === 'all' || item.type === typeFilter)
      .filter((item) => !normalizedQuery || `${item.description} ${item.category}`.toLocaleLowerCase('id-ID').includes(normalizedQuery))
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [monthTransactions, query, typeFilter])

  const chartData = useMemo(() => {
    const now = new Date()
    return Array.from({ length: 6 }, (_, index) => {
      const date = new Date(now.getFullYear(), now.getMonth() - (5 - index), 1)
      const key = getMonthKey(date)
      const items = visibleTransactions.filter((item) => item.date.startsWith(key))
      return {
        key,
        label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(date),
        income: items.filter((item) => item.type === 'income').reduce((sum, item) => sum + item.amount, 0),
        expense: items.filter((item) => item.type === 'expense').reduce((sum, item) => sum + item.amount, 0),
      }
    })
  }, [visibleTransactions])
  const maxChartValue = Math.max(...chartData.flatMap((item) => [item.income, item.expense]), 1)

  async function addTransaction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const amount = Number(formData.get('amount'))
    const description = String(formData.get('description')).trim()
    if (!description || !Number.isFinite(amount) || amount <= 0 || !supabase || !session?.user) return

    const transaction = {
      user_id: session.user.id,
      title: description,
      category: String(formData.get('category')),
      date: String(formData.get('date')),
      amount,
      type: String(formData.get('type')) as TransactionType,
    }
    setIsSavingTransaction(true)
    const { data, error } = await supabase
      .from('transactions')
      .insert(transaction)
      .select('id, title, category, date, amount, type')
      .single()
    setIsSavingTransaction(false)
    if (error) {
      setStorageError(`Transaksi gagal disimpan: ${error.message}`)
      return
    }
    setTransactions((current) => [{
      id: data.id,
      description: data.title,
      category: data.category,
      date: data.date,
      amount: Number(data.amount),
      type: data.type as TransactionType,
    }, ...current])
    setStorageError(null)
    setMonth(data.date.slice(0, 7))
    setIsModalOpen(false)
  }

  async function deleteTransaction(id: string) {
    if (!supabase) return
    const { error } = await supabase.from('transactions').delete().eq('id', id)
    if (error) {
      setStorageError(`Transaksi gagal dihapus: ${error.message}`)
      return
    }
    setTransactions((current) => current.filter((item) => item.id !== id))
    setStorageError(null)
  }

  if (!isSupabaseConfigured || !supabase) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand"><span className="brand-mark">C</span><span>cashflow<span className="brand-period">.</span></span></div>
          <h1>Konfigurasi Supabase diperlukan</h1>
          <p className="auth-description">Tambahkan <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code> ke file <code>.env</code>, lalu mulai ulang server Vite.</p>
        </section>
      </main>
    )
  }

  if (isAuthLoading) {
    return <main className="auth-page"><p className="auth-description">Menyiapkan dashboard...</p></main>
  }

  if (!session) {
    return (
      <main className="auth-page">
        <section className="auth-card">
          <div className="auth-brand"><span className="brand-mark">C</span><span>cashflow<span className="brand-period">.</span></span></div>
          <h1>Dashboard belum bisa dibuka</h1>
          <p className="auth-description">Aktifkan <strong>Anonymous Sign-Ins</strong> di Supabase pada Authentication → Sign In / Providers, lalu coba lagi.</p>
          {authError && <div className="storage-notice" role="alert">{authError}</div>}
          <button
            className="button button-primary auth-submit"
            onClick={() => {
              setIsAuthLoading(true)
              setAuthRetryCount((count) => count + 1)
            }}
          >
            Coba lagi
          </button>
        </section>
      </main>
    )
  }

  const monthLabel = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' })
    .format(new Date(`${month}-01T00:00:00`))

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" onClick={() => setActiveNav('overview')} aria-label="Cashflow, ke ringkasan">
          <span className="brand-mark"><Icon name="chart" size={22} /></span>
          <span>cashflow<span className="brand-period">.</span></span>
        </a>

        <div className="side-label">MENU UTAMA</div>
        <nav className="side-nav" aria-label="Navigasi utama">
          <button className={`nav-item ${activeNav === 'overview' ? 'active' : ''}`} onClick={() => setActiveNav('overview')}>
            <Icon name="grid" size={19} /> <span>Ringkasan</span>
          </button>
          <button
            className={`nav-item ${activeNav === 'transactions' ? 'active' : ''}`}
            onClick={() => {
              setActiveNav('transactions')
              document.getElementById('transaction-section')?.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            <Icon name="arrows" size={19} /> <span>Transaksi</span>
            <span className="nav-count">{monthTransactions.length}</span>
          </button>
        </nav>

        <div className="sidebar-bottom">
          <div className="side-label">PREFERENSI</div>
          <button className="nav-item theme-nav" onClick={toggleTheme}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} size={19} />
            <span>Mode {theme === 'light' ? 'gelap' : 'terang'}</span>
            <span className={`theme-switch ${theme === 'dark' ? 'on' : ''}`}><span /></span>
          </button>
          <button
            className="profile-card"
            aria-label={`Edit profil ${profile.name}`}
            title="Edit profil"
            onClick={() => setIsProfileModalOpen(true)}
          >
            <span className="avatar">{getInitials(profile.name)}</span>
            <span className="profile-copy"><strong>{profile.name}</strong><span>{profile.email || 'Mode tamu'}</span></span>
            <span className="profile-edit-icon"><Icon name="edit" size={15} /></span>
          </button>
          <p className="sidebar-footnote">Kelola keuangan dengan lebih tenang.</p>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><span className="crumb-slash">/</span><strong>{activeNav === 'overview' ? 'Ringkasan' : 'Transaksi'}</strong></div>
          <div className="topbar-actions">
            <button className="icon-button theme-toggle" aria-label={`Aktifkan mode ${theme === 'light' ? 'gelap' : 'terang'}`} onClick={toggleTheme}>
              <Icon name={theme === 'light' ? 'moon' : 'sun'} size={19} />
            </button>
            <button className="button button-primary top-add" onClick={() => setIsModalOpen(true)}>
              <Icon name="plus" size={18} /><span>Tambah transaksi</span>
            </button>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> KEUANGAN PERSONAL</div>
              <h1>{activeNav === 'overview' ? 'Ringkasan keuangan' : 'Semua transaksi'}</h1>
              <p className="page-subtitle">Pantau arus uangmu, buat keputusan dengan lebih percaya diri.</p>
            </div>
            <label className="month-picker">
              <Icon name="calendar" size={17} />
              <span className="sr-only">Pilih bulan</span>
              <input aria-label="Pilih bulan" type="month" value={month} onChange={(event) => setMonth(event.target.value)} />
            </label>
          </section>

          {storageError && <div className="storage-notice" role="status">{storageError}</div>}

          <section className="summary-grid" aria-label="Ringkasan saldo">
            <article className="summary-card balance-card">
              <div className="card-heading">
                <span className="metric-label">Total saldo</span>
                <span className="metric-icon balance-icon"><Icon name="wallet" size={19} /></span>
              </div>
              <div className="metric-value">{formatCurrency(balance)}</div>
              <div className="metric-foot"><span className="balance-indicator" /> Saldo dari semua transaksi</div>
              <div className="balance-decoration" aria-hidden="true"><span /><span /><span /></div>
            </article>
            <article className="summary-card">
              <div className="card-heading">
                <span className="metric-label">Pemasukan</span>
                <span className="metric-icon income-icon"><Icon name="arrowDown" size={19} /></span>
              </div>
              <div className="metric-value">{formatCurrency(income)}</div>
              <div className="metric-foot"><span className="metric-period">{monthLabel}</span><span className="metric-caption">Periode terpilih</span></div>
              <div className="metric-spark income-spark" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
            </article>
            <article className="summary-card">
              <div className="card-heading">
                <span className="metric-label">Pengeluaran</span>
                <span className="metric-icon expense-icon"><Icon name="arrowUp" size={19} /></span>
              </div>
              <div className="metric-value">{formatCurrency(expense)}</div>
              <div className="metric-foot"><span className="metric-period">{monthLabel}</span><span className="metric-caption">Periode terpilih</span></div>
              <div className="metric-spark expense-spark" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></div>
            </article>
          </section>

          <section className="middle-grid">
            <article className="panel chart-panel">
              <div className="panel-heading">
                <div><h2>Arus kas</h2><p>Perbandingan pemasukan dan pengeluaran</p></div>
                <span className="chart-period">6 bulan terakhir</span>
              </div>
              <div className="chart-legend">
                <span><i className="legend-dot income-dot" /> Pemasukan</span>
                <span><i className="legend-dot expense-dot" /> Pengeluaran</span>
              </div>
              <div className="bar-chart" role="img" aria-label="Grafik pemasukan dan pengeluaran enam bulan terakhir">
                <div className="chart-grid-lines"><span /><span /><span /><span /></div>
                {chartData.map((item) => (
                  <div className="chart-column" key={item.key}>
                    <div className="bar-pair">
                      <div className="bar income-bar" style={{ height: `${Math.max((item.income / maxChartValue) * 100, item.income ? 8 : 3)}%` }} title={`Pemasukan ${item.label}: ${formatCurrency(item.income)}`} />
                      <div className="bar expense-bar" style={{ height: `${Math.max((item.expense / maxChartValue) * 100, item.expense ? 8 : 3)}%` }} title={`Pengeluaran ${item.label}: ${formatCurrency(item.expense)}`} />
                    </div>
                    <span className="chart-month">{item.label}</span>
                  </div>
                ))}
              </div>
            </article>

            <article className="panel insight-panel">
              <div className="panel-heading"><div><h2>Ringkasan periode</h2><p>{monthLabel}</p></div><span className="insight-badge"><Icon name="chart" size={16} /></span></div>
              <div className="insight-total">
                <span>Sisa arus kas</span>
                <strong className={income - expense < 0 ? 'negative' : ''}>{formatCurrency(income - expense)}</strong>
              </div>
              <div className="progress-label"><span>Pemasukan terpakai</span><strong>{income > 0 ? `${Math.min(Math.round((expense / income) * 100), 100)}%` : '0%'}</strong></div>
              <div className="progress-track"><span style={{ width: `${income > 0 ? Math.min((expense / income) * 100, 100) : 0}%` }} /></div>
              <div className="insight-note">
                <span className="note-icon"><Icon name="chart" size={16} /></span>
                <p>{income > 0 ? 'Kamu sudah mencatat' : 'Mulai catat transaksi untuk melihat'} <strong>{monthTransactions.length} transaksi</strong> pada periode ini.</p>
              </div>
            </article>
          </section>

          <section className="panel transaction-panel" id="transaction-section">
            <div className="panel-heading transaction-heading">
              <div><h2>Transaksi terbaru</h2><p>Daftar aktivitas keuanganmu di {monthLabel}</p></div>
              <button className="button button-outline" onClick={() => setIsModalOpen(true)}><Icon name="plus" size={16} /><span>Tambah</span></button>
            </div>
            <div className="transaction-tools">
              <label className="search-box">
                <Icon name="search" size={17} />
                <input aria-label="Cari transaksi" placeholder="Cari transaksi..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </label>
              <label className="filter-select">
                <span className="sr-only">Filter jenis transaksi</span>
                <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value as 'all' | TransactionType)}>
                  <option value="all">Semua jenis</option>
                  <option value="income">Pemasukan</option>
                  <option value="expense">Pengeluaran</option>
                </select>
              </label>
            </div>

            {isTransactionsLoading ? (
              <div className="empty-state"><p>Memuat transaksi...</p></div>
            ) : filteredTransactions.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>TRANSAKSI</th><th>KATEGORI</th><th>TANGGAL</th><th>JENIS</th><th className="amount-heading">JUMLAH</th><th><span className="sr-only">Aksi</span></th></tr></thead>
                  <tbody>
                    {filteredTransactions.map((item) => (
                      <tr key={item.id}>
                        <td>
                          <div className="transaction-name">
                            <span className={`transaction-icon ${item.type}`}>
                              <Icon name={item.category === 'Makanan' ? 'coffee' : item.category === 'Belanja' ? 'shopping' : item.category === 'Transportasi' ? 'car' : item.category === 'Tagihan' ? 'home' : 'briefcase'} size={18} />
                            </span>
                            <strong>{item.description}</strong>
                          </div>
                        </td>
                        <td><span className="category-pill">{item.category}</span></td>
                        <td className="date-cell">{formatDate(item.date)}</td>
                        <td><span className={`type-label ${item.type}`}><i />{item.type === 'income' ? 'Masuk' : 'Keluar'}</span></td>
                        <td className={`amount-cell ${item.type}`}>{item.type === 'income' ? '+' : '−'} {formatCurrency(item.amount)}</td>
                        <td><button className="delete-button" aria-label={`Hapus transaksi ${item.description}`} onClick={() => deleteTransaction(item.id)}><Icon name="trash" size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state">
                <span className="empty-icon"><Icon name="arrows" size={23} /></span>
                <strong>Belum ada transaksi</strong>
                <p>{query || typeFilter !== 'all' ? 'Coba ubah kata kunci atau filter yang dipilih.' : 'Tambahkan transaksi pertamamu untuk mulai mencatat arus kas.'}</p>
                {!query && typeFilter === 'all' && <button className="button button-primary" onClick={() => setIsModalOpen(true)}><Icon name="plus" size={17} />Tambah transaksi</button>}
              </div>
            )}
            <div className="table-footer"><span>Menampilkan {filteredTransactions.length} dari {monthTransactions.length} transaksi</span><span>Disimpan di Supabase</span></div>
          </section>
          <footer className="page-footer"><span>© {new Date().getFullYear()} Cashflow</span><span>Dibuat untuk mengelola keuangan dengan lebih baik.</span></footer>
        </div>
      </main>

      {isModalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsModalOpen(false) }}>
          <section className="transaction-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
            <div className="modal-heading">
              <div><span className="modal-kicker">CATAT AKTIVITAS</span><h2 id="modal-title">Tambah transaksi</h2></div>
              <button className="icon-button" aria-label="Tutup formulir" onClick={() => setIsModalOpen(false)}><Icon name="close" size={19} /></button>
            </div>
            <form onSubmit={addTransaction}>
              <label className="form-label">Jenis transaksi
                <select name="type" defaultValue="expense">
                  <option value="expense">Pengeluaran</option>
                  <option value="income">Pemasukan</option>
                </select>
              </label>
              <label className="form-label">Nama transaksi
                <input name="description" placeholder="Contoh: Belanja mingguan" required maxLength={70} autoFocus />
              </label>
              <div className="form-row">
                <label className="form-label">Jumlah (Rp)
                  <input name="amount" type="number" placeholder="0" min="1" step="1" required />
                </label>
                <label className="form-label">Kategori
                  <select name="category" defaultValue="Makanan">
                    <option>Makanan</option><option>Belanja</option><option>Transportasi</option><option>Tagihan</option><option>Gaji</option><option>Freelance</option><option>Lainnya</option>
                  </select>
                </label>
              </div>
              <label className="form-label">Tanggal
                <input name="date" type="date" defaultValue={dateDaysAgo(0)} required />
              </label>
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={() => setIsModalOpen(false)}>Batal</button>
                <button type="submit" className="button button-primary" disabled={isSavingTransaction}><Icon name="plus" size={17} />{isSavingTransaction ? 'Menyimpan...' : 'Simpan transaksi'}</button>
              </div>
            </form>
          </section>
        </div>
      )}

      {isProfileModalOpen && (
        <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setIsProfileModalOpen(false) }}>
          <section className="transaction-modal profile-modal" role="dialog" aria-modal="true" aria-labelledby="profile-modal-title">
            <div className="modal-heading">
              <div><span className="modal-kicker">PENGATURAN AKUN</span><h2 id="profile-modal-title">Edit profil</h2></div>
              <button className="icon-button" aria-label="Tutup formulir profil" onClick={() => setIsProfileModalOpen(false)}><Icon name="close" size={19} /></button>
            </div>
            <form onSubmit={saveProfile}>
              <label className="form-label">Nama
                <input name="name" defaultValue={profile.name} placeholder="Nama kamu" required maxLength={60} autoFocus />
              </label>
              <p className="auth-description">Mode tamu: sesi ini tersimpan di browser ini. Jika data browser dihapus atau berpindah perangkat, akses ke transaksi tamu ini tidak dapat dipulihkan.</p>
              <div className="modal-actions">
                <button type="button" className="button button-outline" onClick={() => setIsProfileModalOpen(false)}>Batal</button>
                <button type="submit" className="button button-primary">Simpan profil</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default App
