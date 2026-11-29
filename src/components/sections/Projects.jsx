import React, { useState, useEffect, useRef, useCallback } from 'react'
import { useReveal } from '@/hooks/useReveal'
import { useLang } from '@/i18n/LanguageContext'
import { Kanji, ScrambleText, useTilt } from '@/components/fx'
import imgWield    from '@/assets/wield_sc.jpg'
import imgLinux    from '@/assets/linux_sc.jpg'
import imgTrace    from '@/assets/trace_sc.jpg'
import imgLaundry  from '@/assets/laundry_sc.jpg'
import imgPhoenix  from '@/assets/phoenix_sc.jpg'

/* ─────────────────────────────────────────────────────────────────────────────
   UI COPY
───────────────────────────────────────────────────────────────────────────── */
const COPY = {
  en: {
    sectionLabel: 'Projects',
    eyebrow: '03 / Projects',
    heading: "Things I've built.",
    hint: 'Hover or tap a project to explore it. Arrow keys work too.',
    tabsLabel: 'Projects',
    cursorView: 'View',
    githubAria: (name) => `View ${name} on GitHub`,
    liveAria: (name) => `Open the ${name} website`,
    screenshotAlt: (name) => `${name} screenshot`,
  },
  ja: {
    sectionLabel: 'プロジェクト',
    eyebrow: '03 / プロジェクト',
    heading: 'これまでにつくったもの。',
    hint: 'プロジェクトにカーソルを合わせるか、タップして詳しく見る。矢印キーでも切り替えられます。',
    tabsLabel: 'プロジェクト一覧',
    cursorView: '見る',
    githubAria: (name) => `${name}をGitHubで見る`,
    liveAria: (name) => `${name}のWebサイトを開く`,
    screenshotAlt: (name) => `${name}のスクリーンショット`,
  },
}

/* Screenshot per project id */
const PREVIEW_IMAGES = {
  phoenix:      imgPhoenix,
  wield:        imgWield,
  linuxmonitor: imgLinux,
  trace:        imgTrace,
  smartlaundry: imgLaundry,
}

const AUTOPLAY_MS = 6500

const reducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const prettyUrl = (url) => url.replace(/^https?:\/\//, '').replace(/\/$/, '')

const ArrowIcon = ({ className = 'w-3 h-3' }) => (
  <svg className={className} viewBox="0 0 10 10" fill="none" aria-hidden="true">
    <path d="M1 9L9 1M9 1H3M9 1V7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
  </svg>
)

/* ─────────────────────────────────────────────────────────────────────────────
   JAPANESE PROJECT TEXT — merged over PROJECTS by id when lang === 'ja'
───────────────────────────────────────────────────────────────────────────── */
const PROJECTS_JA = {
  phoenix: {
    type: 'AI／システム',
    tagline: '自ら診断し、自ら修復するソフトウェア。',
    description:
      '本番環境の障害を検知し、自動で修正する自己修復型のソフトウェアシステムです。私はLLMエンジンを担当しました。障害の情報を読み取って根本原因を診断し、複数ファイルにまたがるコードパッチを生成して、適用前にサンドボックスで各パッチを検証します。フォールバック用のパッチ、APIエラー処理、精度を測る評価ハーネスも実装しました。',
    role: 'チームプロジェクト · LLMによる診断・パッチ生成エンジンを担当（テスト含め約4,400行）',
    highlights: [
      'ログや障害情報からの根本原因診断',
      '複数ファイルのパッチ生成とサンドボックスでの検証',
      '信頼性を高める評価ハーネスとPytestテスト',
    ],
  },
  wield: {
    type: 'デスクトップアプリ · v1.0.0',
    tagline: 'ジェスチャーと声で、パソコンを操作。',
    description:
      'v1.0.0としてリリースした、Windows向けのアクセシビリティアプリです。パソコンやPowerPointをハンズフリーで操作できます。手のジェスチャーを見せる、空中にモーションを描く、または「Hey Wield, next slide」と話しかける——どの操作にどのトリガーを使うかを自分で選べるので、一人ひとりの動き方に合わせられます。音声認識は完全にオフラインで動作し、カメラとマイクは「Start」を押すまでオフのままです。',
    role: 'リード開発者 · ジェスチャー・モーション・音声エンジン、デスクトップUI、リリースパイプラインを開発',
    highlights: [
      '信頼度に基づくリアルタイムのハンドトラッキングと、誤作動を防ぐ確認ジェスチャー',
      '自分だけのジェスチャーやモーションを登録し、指先や手のひらの軌跡をDTWで照合',
      'オフラインで動く「Hey Wield」音声コマンド（Vosk）、効果音と画面上の表示',
      '172件の自動テストと、リリースごとにビルドとセルフテストを行うGitHub ActionsのCI',
    ],
    liveLabel: 'ライブサイト · ダウンロード →',
  },
  linuxmonitor: {
    type: 'CLIツール',
    tagline: 'ターミナルからシステムを監視。',
    description:
      'LinuxおよびWSL2環境向けの、Bashで作ったシステムモニターです。CPU、メモリ、ディスク、負荷、プロセス、ネットワーク接続、サービスの状態を監視し、NORMAL／WARNING／CRITICALのしきい値をターミナル上で設定できます。',
    role: '個人プロジェクト',
    highlights: [
      'CPU・メモリ・ディスク・負荷・プロセスをリアルタイムで監視',
      'NORMAL／WARNING／CRITICALのしきい値設定',
      'サービスの稼働状況と接続性のチェック',
    ],
  },
  trace: {
    type: 'Webアプリ',
    tagline: '画像認識で落とし物を探す。',
    description:
      'キャンパス向けのフルスタックな落とし物管理プラットフォームです。学生が落とし物を登録・検索でき、手作業のテキスト検索に頼らず、Google Cloud Visionが落とし物の写真と拾得物の報告を照合します。',
    role: 'ハッカソンのチームプロジェクト · Flaskバックエンド、データモデル、Reactのログイン・新規登録・報告・一覧ページを担当',
    tags: ['React', 'Flask', 'MongoDB', 'Google Cloud Vision', 'JWT認証'],
  },
  smartlaundry: {
    type: 'キャンパス向けアプリ',
    tagline: '共用の洗濯機を、もっと賢く。',
    description:
      '学生が共用の洗濯機をもっと効率よく使えるようにする洗濯管理アプリです。洗濯機の空き状況を確認でき、無駄な待ち時間を減らして、キャンパスでよくある不便をスムーズな体験に変えます。',
    role: 'チームプロジェクト',
    tags: ['Webアプリ', 'フロントエンド＋バックエンド'],
  },
}

/* ─────────────────────────────────────────────────────────────────────────────
   PROJECT DATA
───────────────────────────────────────────────────────────────────────────── */
const PROJECTS = [
  {
    id: 'phoenix',
    index: '01',
    name: 'Phoenix',
    year: '2026',
    type: 'AI / Systems',
    tagline: 'Software that diagnoses and repairs itself.',
    description:
      'A self-healing software system that detects production incidents and fixes them automatically. I built the LLM engine: it reads incident evidence, diagnoses the root cause, generates multi-file code patches, and validates each patch in a sandbox before it is applied — with fallback patches, API error handling, and an evaluation harness to measure accuracy.',
    role: 'Team project · I built the LLM diagnosis & patch engine (~4,400 lines, incl. tests)',
    highlights: [
      'Root-cause diagnosis from logs and incident evidence',
      'Multi-file patch generation, validated in a sandbox',
      'Evaluation harness + Pytest suite for reliability',
    ],
    tags: ['Python', 'LLMs', 'Groq API', 'Pytest', 'Docker'],
    link: 'https://github.com/Rudranshhhhh/Phoenix-Self-Healing-Software-System',
    linkLabel: 'GitHub →',
    note: null,
    color: '#D9653B',
  },
  {
    id: 'wield',
    index: '02',
    name: 'Wield',
    year: '2026',
    type: 'Desktop Application · v1.0.0',
    tagline: 'Control your computer with gestures and your voice.',
    description:
      'A Windows accessibility app, released as v1.0.0, that lets you use your computer and PowerPoint hands-free. Show a hand gesture, draw a motion in the air, or say "Hey Wield, next slide" — and choose which of these triggers each action, so it fits the way you move. Voice runs fully offline, and the camera and microphone stay off until you press Start.',
    role: 'Lead developer · built the gesture, motion and voice engines, the desktop UI and the release pipeline',
    highlights: [
      'Real-time hand tracking with confidence-based recognition and a confirm gesture to cut false triggers',
      'Record your own gestures and motions, matched with DTW over fingertip or palm paths',
      'Offline "Hey Wield" voice commands (Vosk), plus sound cues and an on-screen overlay',
      '172 automated tests and GitHub Actions CI that builds and self-tests every release',
    ],
    tags: ['Python', 'OpenCV', 'MediaPipe', 'PySide6', 'Vosk', 'GitHub Actions'],
    link: 'https://github.com/Praveena-Kiran/Wield',
    linkLabel: 'GitHub →',
    live: 'https://praveena-kiran.github.io/Wield/',
    liveLabel: 'Live site · Download →',
    note: null,
    color: '#C47A2C',
  },
  {
    id: 'linuxmonitor',
    index: '03',
    name: 'LinuxMonitor',
    year: '2026',
    type: 'CLI Tool',
    tagline: 'System monitoring from the terminal.',
    description:
      'A Bash-based system monitor for Linux and WSL2 environments. Tracks CPU, memory, disk, load, processes, network connectivity, and service health — with configurable NORMAL / WARNING / CRITICAL thresholds directly in the terminal.',
    role: 'Solo project',
    highlights: [
      'Live CPU, memory, disk, load and process tracking',
      'NORMAL / WARNING / CRITICAL thresholds',
      'Service health and connectivity checks',
    ],
    tags: ['Bash', 'Linux', 'WSL2', 'Git'],
    link: 'https://github.com/Praveena-Kiran/LinuxMonitor',
    linkLabel: 'GitHub →',
    note: null,
    color: '#6B8E6B',
  },
  {
    id: 'trace',
    index: '04',
    name: 'Trace',
    year: '2025',
    type: 'Web Application',
    tagline: 'Image recognition for lost & found.',
    description:
      'A full-stack campus lost-and-found platform. Students report and browse items, and Google Cloud Vision matches lost-item photos to found reports instead of relying on manual text search.',
    role: 'Hackathon team project · I built the Flask backend, data models, and the React login, sign-up, report and browse pages',
    highlights: null,
    tags: ['React', 'Flask', 'MongoDB', 'Google Cloud Vision', 'JWT auth'],
    link: 'https://github.com/Rudranshhhhh/Wox-Hack-2nd-year',
    linkLabel: 'GitHub →',
    note: null,
    color: '#7A7880',
  },
  {
    id: 'smartlaundry',
    index: '05',
    name: 'Smart Laundry',
    year: '2025',
    type: 'Campus Application',
    tagline: 'Smarter shared washing machines.',
    description:
      'A laundry management application designed to help students use shared washing machines more efficiently — see machine availability, reduce unnecessary waiting, and turn a common campus friction point into a noticeably smoother experience.',
    role: 'Team project',
    highlights: null,
    tags: ['Web App', 'Frontend + Backend'],
    link: 'https://github.com/Rudranshhhhh/laundry-web',
    linkLabel: 'GitHub →',
    note: null,
    color: '#8A7464',
  },
]

/* ─────────────────────────────────────────────────────────────────────────────
   STAGE — browser-frame screenshot that tilts toward the cursor, with the
   active project's details animating in underneath.
───────────────────────────────────────────────────────────────────────────── */
function Stage({ projects, active, copy }) {
  const tiltRef = useTilt(5)
  const href = active.live ?? active.link

  return (
    <div
      id="project-panel"
      role="tabpanel"
      aria-labelledby={`project-tab-${active.id}`}
      className="showcase-stage"
      style={{ '--proj': active.color }}
    >
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        data-cursor={copy.cursorView}
        aria-label={active.live ? copy.liveAria(active.name) : copy.githubAria(active.name)}
        className="block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C47A2C]"
      >
        <div ref={tiltRef} className="showcase-frame">
          <div className="showcase-chrome" aria-hidden="true">
            <span className="showcase-dots"><i /><i /><i /></span>
            <span className="showcase-url">{prettyUrl(href)}</span>
          </div>
          <div className="showcase-screen">
            {projects.map((p) => (
              <img
                key={p.id}
                src={PREVIEW_IMAGES[p.id]}
                alt={p.id === active.id ? copy.screenshotAlt(p.name) : ''}
                aria-hidden={p.id !== active.id}
                className={p.id === active.id ? 'is-shown' : ''}
                loading="lazy"
                decoding="async"
              />
            ))}
            <span className="showcase-glare" aria-hidden="true" />
          </div>
        </div>
      </a>

      {/* key on id replays the entrance animation on every switch */}
      <div key={active.id} className="showcase-details">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <p
            className="text-[#E9E4D9] leading-snug"
            style={{ fontFamily: 'Sora, system-ui, sans-serif', fontWeight: 700, fontSize: 'clamp(1.1rem, 1.6vw, 1.35rem)' }}
          >
            {active.tagline}
          </p>
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#A09A8E]" style={{ fontFamily: 'JetBrains Mono, monospace' }}>
            {active.type} · {active.year}
          </span>
        </div>

        <p className="leading-[1.8] text-[#C8C2B6]" style={{ fontFamily: 'Manrope, system-ui, sans-serif', fontSize: '14.5px' }}>
          {active.description}
        </p>

        {active.role && (
          <p className="text-[11px] uppercase tracking-wider" style={{ fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.6, color: 'var(--proj)' }}>
            {active.role}
          </p>
        )}

        {active.highlights && (
          <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
            {active.highlights.map((h) => (
              <li key={h} className="flex gap-3 text-[#A09A8E] leading-snug" style={{ fontFamily: 'Manrope, system-ui, sans-serif', fontSize: '13.5px' }}>
                <span className="shrink-0" style={{ color: 'var(--proj)' }} aria-hidden="true">→</span>
                {h}
              </li>
            ))}
          </ul>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {active.tags.map((t) => <span key={t} className="tech-pill">{t}</span>)}
          </div>
          <div className="flex flex-wrap gap-3">
            <a
              href={active.link}
              target="_blank"
              rel="noopener noreferrer"
              className="showcase-link"
              aria-label={copy.githubAria(active.name)}
            >
              GitHub <ArrowIcon />
            </a>
            {active.live && (
              <a
                href={active.live}
                target="_blank"
                rel="noopener noreferrer"
                className="showcase-link is-primary"
                aria-label={copy.liveAria(active.name)}
              >
                {active.liveLabel.replace(/\s*→$/, '')} <ArrowIcon />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   SECTION
───────────────────────────────────────────────────────────────────────────── */
export function Projects() {
  const ref = useReveal()
  const { lang } = useLang()
  const c = COPY[lang]
  const projects = lang === 'ja'
    ? PROJECTS.map((p) => ({ ...p, ...PROJECTS_JA[p.id] }))
    : PROJECTS

  const [activeIdx, setActiveIdx] = useState(0)
  // Autoplay cycles projects until the visitor interacts with the list
  const [autoplay, setAutoplay] = useState(() => !reducedMotion())
  const [inView, setInView] = useState(false)
  const tabRefs = useRef([])

  const select = useCallback((i, { focus = false } = {}) => {
    setAutoplay(false)
    setActiveIdx(i)
    if (focus) tabRefs.current[i]?.focus()
  }, [])

  // Only autoplay while the section is on screen
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { threshold: 0.35 })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])

  useEffect(() => {
    if (!autoplay || !inView) return
    const t = setTimeout(() => setActiveIdx((i) => (i + 1) % projects.length), AUTOPLAY_MS)
    return () => clearTimeout(t)
  }, [autoplay, inView, activeIdx, projects.length])

  // On phones the index is a horizontal strip: keep the active tab in view
  // (scrolls the strip only, never the page)
  useEffect(() => {
    const tab = tabRefs.current[activeIdx]
    const strip = tab?.parentElement
    if (!strip || strip.scrollWidth <= strip.clientWidth) return
    const left = tab.offsetLeft - (strip.clientWidth - tab.offsetWidth) / 2
    strip.scrollTo({ left, behavior: reducedMotion() ? 'auto' : 'smooth' })
  }, [activeIdx])

  const onKeyDown = (e) => {
    const n = projects.length
    const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
    if (e.key in keys) {
      e.preventDefault()
      select((activeIdx + keys[e.key] + n) % n, { focus: true })
    } else if (e.key === 'Home') {
      e.preventDefault(); select(0, { focus: true })
    } else if (e.key === 'End') {
      e.preventDefault(); select(n - 1, { focus: true })
    }
  }

  const active = projects[activeIdx]
  const counter = `${String(activeIdx + 1).padStart(2, '0')} / ${String(projects.length).padStart(2, '0')}`

  return (
    <section
      id="projects"
      aria-label={c.sectionLabel}
      className="has-kanji relative overflow-clip w-full bg-[#1A1815]"
      ref={ref}
      style={{ '--proj': active.color }}
    >
      <Kanji className="right-[-2vw] top-8">03</Kanji>
      <div className="showcase-ambient" aria-hidden="true" />

      {/* Header */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-20 sm:pt-28">
        <div className="reveal flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-10 sm:mb-14">
          <div>
            <p className="s-label mb-4"><ScrambleText text={c.eyebrow} /></p>
            <h2
              className="text-[#E9E4D9] leading-[1.05] tracking-[-0.025em]"
              style={{ fontFamily: 'Sora, system-ui, sans-serif', fontWeight: 800, fontSize: 'clamp(1.8rem, 4vw, 3.2rem)' }}
            >
              {c.heading}
            </h2>
          </div>
          <p
            className="reveal reveal-d2 text-[#A09A8E] leading-relaxed max-w-xs sm:text-right"
            style={{ fontFamily: 'Manrope, system-ui, sans-serif', fontSize: '13px' }}
          >
            {c.hint}
          </p>
        </div>
      </div>

      {/* Showcase */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-20 sm:pb-28">
        <div className="reveal reveal-d2 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">

          {/* Index */}
          <div className="lg:col-span-4">
            <div className="showcase-index-wrap">
              <p className="showcase-counter" aria-hidden="true">{counter}</p>
              <div
                role="tablist"
                aria-label={c.tabsLabel}
                aria-orientation="vertical"
                className="showcase-index"
                onKeyDown={onKeyDown}
              >
                {projects.map((p, i) => {
                  const isActive = i === activeIdx
                  return (
                    <button
                      key={p.id}
                      ref={(el) => { tabRefs.current[i] = el }}
                      id={`project-tab-${p.id}`}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      aria-controls="project-panel"
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => select(i)}
                      onMouseEnter={() => select(i)}
                      className={`showcase-tab ${isActive ? 'is-active' : ''}`}
                      style={{ '--tab': p.color }}
                    >
                      <span className="showcase-tab-num">{p.index}</span>
                      <span className="showcase-tab-body">
                        <span className="showcase-tab-name">{p.name}</span>
                        <span className="showcase-tab-type">{p.type}</span>
                      </span>
                      <ArrowIcon className="showcase-tab-arrow w-3.5 h-3.5" />
                      {/* Autoplay timer */}
                      <span
                        key={`${p.id}-${isActive}-${autoplay && inView}`}
                        className={`showcase-tab-timer ${isActive && autoplay && inView ? 'is-running' : ''}`}
                        style={{ animationDuration: `${AUTOPLAY_MS}ms` }}
                        aria-hidden="true"
                      />
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Stage */}
          <div className="lg:col-span-8">
            <Stage projects={projects} active={active} copy={c} />
          </div>
        </div>
      </div>
    </section>
  )
}
