import React, { useState, useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useReveal } from '@/hooks/useReveal'
import { useLang } from '@/i18n/LanguageContext'
import { Kanji, ScrambleText } from '@/components/fx'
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
    hint: 'Select a project to expand it.',
    cursorOpen: 'Open',
    cursorClose: 'Close',
    projectAria: (name, open) => `Project: ${name}${open ? ', expanded' : ''}`,
    toggleAria: (name, open) => `${open ? 'Collapse' : 'Expand'} ${name}`,
    githubAria: (name) => `View ${name} on GitHub`,
    liveAria: (name) => `Open the ${name} website`,
    screenshotAlt: (name, kind) => `${name} ${kind} screenshot`,
  },
  ja: {
    sectionLabel: 'プロジェクト',
    eyebrow: '03 / プロジェクト',
    heading: 'これまでにつくったもの。',
    hint: 'プロジェクトを選択すると詳細が開きます。',
    cursorOpen: '開く',
    cursorClose: '閉じる',
    projectAria: (name, open) => `プロジェクト：${name}${open ? '（展開中）' : ''}`,
    toggleAria: (name, open) => `${name}を${open ? '閉じる' : '開く'}`,
    githubAria: (name) => `${name}をGitHubで見る`,
    liveAria: (name) => `${name}のWebサイトを開く`,
    screenshotAlt: (name) => `${name}のスクリーンショット`,
  },
}

/* ─────────────────────────────────────────────────────────────────────────────
   PROJECT SCREENSHOT PREVIEWS
───────────────────────────────────────────────────────────────────────────── */
const PREVIEW_IMAGES = {
  phoenix:      { src: imgPhoenix,  name: 'Phoenix',       kind: 'website' },
  wield:        { src: imgWield,    name: 'Wield',         kind: 'application' },
  linuxmonitor: { src: imgLinux,    name: 'LinuxMonitor',  kind: 'terminal' },
  trace:        { src: imgTrace,    name: 'Trace',         kind: 'application' },
  smartlaundry: { src: imgLaundry,  name: 'Smart Laundry', kind: 'application' },
}

function Preview({ id, copy }) {
  const img = PREVIEW_IMAGES[id]
  if (!img) return null
  return (
    <img
      src={img.src}
      alt={copy.screenshotAlt(img.name, img.kind)}
      loading="lazy"
      decoding="async"
      className="w-full h-auto block"
    />
  )
}

/* ─────────────────────────────────────────────────────────────────────────────
   FLOATING PREVIEW — on desktop, the screenshot of the hovered (collapsed)
   project trails the cursor. Eased with rAF; tilts slightly with velocity.
───────────────────────────────────────────────────────────────────────────── */
function FloatingPreview({ id }) {
  const ref = useRef(null)
  const state = useRef({ x: 0, y: 0, tx: 0, ty: 0, raf: null, primed: false })
  const [enabled] = useState(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )

  useEffect(() => {
    if (!enabled) return
    const st = state.current
    const tick = () => {
      const el = ref.current
      st.raf = null
      if (!el) return
      const dx = st.tx - st.x
      st.x += dx * 0.16
      st.y += (st.ty - st.y) * 0.16
      const rot = Math.max(-8, Math.min(8, dx * 0.06))
      el.style.transform = `translate3d(${st.x}px, ${st.y}px, 0) translate(-50%, -50%) rotate(${rot}deg)`
      if (Math.abs(dx) + Math.abs(st.ty - st.y) > 0.3) st.raf = requestAnimationFrame(tick)
    }
    const onMove = (e) => {
      st.tx = e.clientX + 200; st.ty = e.clientY
      if (!st.primed) { st.x = st.tx; st.y = st.ty; st.primed = true }
      if (!st.raf) st.raf = requestAnimationFrame(tick)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      window.removeEventListener('pointermove', onMove)
      if (st.raf) cancelAnimationFrame(st.raf)
    }
  }, [enabled])

  if (!enabled) return null
  // Portalled to <body>: the section uses content-visibility (paint
  // containment), which would otherwise clip a position:fixed child.
  return createPortal(
    <div ref={ref} className={`float-preview ${id ? 'is-on' : ''}`} aria-hidden="true">
      {Object.entries(PREVIEW_IMAGES).map(([key, img]) => (
        <img key={key} src={img.src} alt="" className={key === id ? 'is-shown' : ''} decoding="async" />
      ))}
    </div>,
    document.body
  )
}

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
   PROJECT ROW / STAGE
───────────────────────────────────────────────────────────────────────────── */
function ProjectStage({ project, isActive, isDimmed, onActivate, onHover, copy }) {
  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      onActivate()
    }
  }

  const stageClass = [
    'proj-stage relative border-b border-[#2C2924] last:border-0',
    isActive ? 'is-active' : '',
    isDimmed ? 'is-dimmed' : '',
  ].filter(Boolean).join(' ')

  return (
    <article
      className={stageClass}
      aria-expanded={isActive}
      aria-label={copy.projectAria(project.name, isActive)}
    >
      {/* Accent line */}
      <div className="proj-line" aria-hidden="true" />

      {/* ── Always-visible header row ──────────────────────────────────── */}
      <div
        className="pl-6 sm:pl-10 lg:pl-12 pr-5 sm:pr-8 lg:pr-12 pt-7 sm:pt-9 pb-5 sm:pb-6 cursor-pointer select-none"
        onClick={onActivate}
        onKeyDown={handleKeyDown}
        data-cursor={isActive ? copy.cursorClose : copy.cursorOpen}
        onMouseEnter={() => onHover(project.id)}
        onMouseLeave={() => onHover(null)}
        role="button"
        tabIndex={0}
        aria-label={copy.toggleAria(project.name, isActive)}
      >
        <div className="flex items-start justify-between gap-6">
          <div className="flex-1 min-w-0">
            {/* Meta row */}
            <div className="flex items-center gap-3 mb-3">
              <span
                className="font-mono text-[9px] text-[#3D3A34]"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {project.index}
              </span>
              <span
                className="font-mono text-[10px] text-[#3D3A34] uppercase tracking-wider"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {project.type}
              </span>
              <span
                className="font-mono text-[10px] text-[#C8C2B6] ml-auto"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {project.year}
              </span>
            </div>

            {/* Title + tagline */}
            <h3
              className="proj-title leading-[0.95] tracking-[-0.025em] mb-2"
              style={{
                fontFamily: 'Sora, system-ui, sans-serif',
                fontWeight: 800,
                fontSize: 'clamp(1.8rem, 4.5vw, 3.2rem)',
                color: isActive ? project.color : '#E9E4D9',
                transition: 'color 0.3s ease',
              }}
            >
              {project.name}
            </h3>
            <p
              className="leading-snug"
              style={{
                fontFamily: 'Manrope, system-ui, sans-serif',
                fontSize: '13px',
                color: isActive ? '#E9E4D9' : '#A09A8E',
                transition: 'color 0.3s ease',
              }}
            >
              {project.tagline}
            </p>
          </div>

          {/* Expand indicator */}
          <div
            className="shrink-0 flex items-center justify-center w-8 h-8 border border-[#5A5650] mt-1"
            style={{
              borderColor: isActive ? 'rgba(196,122,44,0.5)' : undefined,
              transform: isActive ? 'rotate(45deg)' : 'rotate(0deg)',
              transition: 'transform 0.4s cubic-bezier(0.16,1,0.3,1), border-color 0.3s ease',
            }}
            aria-hidden="true"
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M5 1v8M1 5h8" stroke={isActive ? '#C47A2C' : '#8A8478'} strokeWidth="1.4" strokeLinecap="round"/>
            </svg>
          </div>
        </div>
      </div>

      {/* ── Expandable body ────────────────────────────────────────────── */}
      <div className="proj-body" aria-hidden={!isActive}>
        <div className="pl-6 sm:pl-10 lg:pl-12 pr-5 sm:pr-8 lg:pr-12 pb-9 sm:pb-11">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 pt-2">

            {/* Left: description + tags + link */}
            <div className="lg:col-span-5 flex flex-col gap-5">
              <p
                className="leading-[1.85] text-[#E9E4D9]"
                style={{ fontFamily: 'Manrope, system-ui, sans-serif', fontSize: '15px' }}
              >
                {project.description}
              </p>

              {/* My role */}
              {project.role && (
                <p
                  className="text-[11px] uppercase tracking-wider text-[#C47A2C]"
                  style={{ fontFamily: 'JetBrains Mono, monospace', lineHeight: 1.6 }}
                >
                  {project.role}
                </p>
              )}

              {/* Highlights */}
              {project.highlights && (
                <ul className="flex flex-col gap-1.5">
                  {project.highlights.map((h) => (
                    <li
                      key={h}
                      className="flex gap-3 text-[#A09A8E] leading-snug"
                      style={{ fontFamily: 'Manrope, system-ui, sans-serif', fontSize: '14px' }}
                    >
                      <span className="text-[#C47A2C] shrink-0" aria-hidden="true">→</span>
                      {h}
                    </li>
                  ))}
                </ul>
              )}

              {/* Tags */}
              <div className="flex flex-wrap gap-2">
                {project.tags.map((t) => (
                  <span key={t} className="tech-pill">{t}</span>
                ))}
              </div>

              {/* GitHub link */}
              <div className="flex flex-wrap items-center gap-4 mt-1">
                <a
                  href={project.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="proj-view-link inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#A09A8E] border border-[#2C2924] px-4 py-2 hover:border-[#C47A2C]/50 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C47A2C]"
                  style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  aria-label={copy.githubAria(project.name)}
                  onClick={(e) => e.stopPropagation()}
                >
                  {project.linkLabel}
                  <svg className="proj-view-arrow w-3 h-3" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                    <path d="M1 9L9 1M9 1H3M9 1V7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </a>
                {project.live && (
                  <a
                    href={project.live}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="proj-view-link inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-[#C47A2C] border border-[#C47A2C]/50 px-4 py-2 hover:border-[#C47A2C] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C47A2C]"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                    aria-label={copy.liveAria(project.name)}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {project.liveLabel}
                    <svg className="proj-view-arrow w-3 h-3" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                      <path d="M1 9L9 1M9 1H3M9 1V7" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                    </svg>
                  </a>
                )}
              </div>
            </div>

            {/* Right: real screenshot (skipped when a project has none yet) */}
            {PREVIEW_IMAGES[project.id] && (
            <div className="proj-inline-preview lg:col-span-6 lg:col-start-7">
              <a
                href={project.link}
                target="_blank"
                rel="noopener noreferrer"
                className="block focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#C47A2C]"
                aria-label={copy.githubAria(project.name)}
                onClick={(e) => e.stopPropagation()}
              >
                <div
                  className="border border-[#2C2924] overflow-hidden hover:border-[#C47A2C]/40 transition-colors duration-300"
                  style={{ boxShadow: '0 16px 48px rgba(0,0,0,0.5)' }}
                >
                  <Preview id={project.id} copy={copy} />
                </div>
              </a>
            </div>
            )}
          </div>
        </div>
      </div>
    </article>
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
  const [activeId, setActiveId] = useState(null)
  const [hoverId, setHoverId]   = useState(null)

  const toggle = (id) => {
    setActiveId((prev) => (prev === id ? null : id))
  }

  return (
    <section
      id="projects"
      aria-label={c.sectionLabel}
      className="has-kanji relative overflow-hidden w-full bg-[#1A1815]"
      ref={ref}
    >
      <Kanji className="right-[-2vw] top-8">03</Kanji>
      <FloatingPreview id={hoverId && hoverId !== activeId && PREVIEW_IMAGES[hoverId] ? hoverId : null} />
      {/* Header */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pt-20 sm:pt-28">
        <div className="reveal flex flex-col sm:flex-row sm:items-end sm:justify-between gap-6 mb-10 sm:mb-12">
          <div>
            <p className="s-label mb-4"><ScrambleText text={c.eyebrow} /></p>
            <h2
              className="text-[#E9E4D9] leading-[1.05] tracking-[-0.025em]"
              style={{
                fontFamily: 'Sora, system-ui, sans-serif',
                fontWeight: 800,
                fontSize: 'clamp(1.8rem, 4vw, 3.2rem)',
              }}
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

      {/* Project list */}
      <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-12 pb-20 sm:pb-28">
        <div className="reveal reveal-d2 border-t border-[#2C2924]">
          {projects.map((p) => (
            <ProjectStage
              key={p.id}
              project={p}
              copy={c}
              isActive={activeId === p.id}
              isDimmed={activeId !== null && activeId !== p.id}
              onActivate={() => toggle(p.id)}
              onHover={setHoverId}
            />
          ))}
        </div>
      </div>
    </section>
  )
}
