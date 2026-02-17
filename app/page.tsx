'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { useLyzrAgentEvents } from '@/lib/lyzrAgentEvents'
import { AgentActivityPanel } from '@/components/AgentActivityPanel'

import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Label } from '@/components/ui/label'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Switch } from '@/components/ui/switch'

import { HiOutlineDocumentText, HiOutlineChartBar, HiOutlineLightBulb } from 'react-icons/hi'
import { FiPlus, FiDownload, FiSearch, FiChevronLeft, FiChevronRight, FiMenu, FiAlertTriangle, FiTarget, FiTrendingUp, FiGrid, FiFileText, FiUser, FiMessageSquare, FiHash, FiClock, FiHome, FiActivity, FiTrash2 } from 'react-icons/fi'
import { BsExclamationTriangle, BsStars, BsCheckCircle } from 'react-icons/bs'

// ============================================================
// Constants
// ============================================================

const AGENT_ID = '69948a4521f769b4354d8c83'
const STORAGE_KEY = 'insightlab_sessions'

const CHART_COLORS = [
  'hsl(12, 76%, 61%)',
  'hsl(173, 58%, 39%)',
  'hsl(197, 37%, 24%)',
  'hsl(43, 74%, 66%)',
  'hsl(27, 87%, 67%)',
]

// ============================================================
// Types
// ============================================================

interface TranscriptSummary {
  transcript_id: string
  participant: string
  summary: string
  key_points: string[]
  sentiment: string
  notable_quotes: string[]
}

interface PainPoint {
  theme: string
  description: string
  frequency: number
  severity: string
}

interface FeatureRequest {
  feature: string
  description: string
  frequency: number
  priority: string
}

interface ProductArea {
  area: string
  feedback_summary: string
  sentiment: string
  mention_count: number
}

interface ThemeBreakdown {
  pain_points: { items: PainPoint[]; count: number }
  feature_requests: { items: FeatureRequest[]; count: number }
  product_areas: { items: ProductArea[]; count: number }
}

interface QuantitativeHighlight {
  metric: string
  value: string
  context: string
}

interface CrossInterviewPattern {
  pattern: string
  evidence: string
  frequency: number
  impact: string
}

interface ActionableRecommendation {
  recommendation: string
  priority: string
  rationale: string
  effort: string
  impact: string
}

interface AnalysisMetadata {
  total_transcripts: number
  analysis_date: string
  key_statistics: Record<string, any>
}

interface AnalysisResult {
  report_title: string
  analysis_context: string
  executive_summary: string
  transcript_summaries: TranscriptSummary[]
  theme_breakdown: ThemeBreakdown
  quantitative_highlights: QuantitativeHighlight[]
  cross_interview_patterns: CrossInterviewPattern[]
  actionable_recommendations: ActionableRecommendation[]
  metadata: AnalysisMetadata
}

interface AnalysisSession {
  id: string
  title: string
  date: string
  transcriptCount: number
  transcripts: string
  context: string
  result: AnalysisResult
  pdfUrl?: string
  themes: string[]
}

// ============================================================
// Sample Data
// ============================================================

const SAMPLE_RESULT: AnalysisResult = {
  report_title: 'Q4 User Research: Mobile Banking App Usability Study',
  analysis_context: 'Evaluating mobile banking app usability across 8 customer interviews targeting pain points in bill payment and fund transfer workflows.',
  executive_summary: '**Key Finding:** 75% of participants reported friction in the bill payment flow, specifically around payee search and scheduling recurring payments. The fund transfer experience scored higher overall but showed consistent confusion around international wire fees. Three major themes emerged: (1) navigation complexity in payment workflows, (2) lack of transparency in fee structures, and (3) desire for smarter notification and automation features. Immediate priorities should focus on streamlining the bill payment flow and introducing a fee calculator for international transfers.',
  transcript_summaries: [
    {
      transcript_id: 'INT-001',
      participant: 'Sarah M. (Power User, 34)',
      summary: 'Sarah is a daily banking user who manages multiple accounts. She expressed significant frustration with the bill payment search functionality and the inability to set up complex recurring payment schedules. However, she praised the biometric login and recent transaction display.',
      key_points: ['Bill payment search is unreliable', 'Wants recurring payment templates', 'Biometric login is excellent', 'Transaction history display is helpful'],
      sentiment: 'Mixed - Positive on security, Negative on payments',
      notable_quotes: ['I spend more time searching for payees than actually paying bills', 'The fingerprint login is the one thing that keeps me using this app']
    },
    {
      transcript_id: 'INT-002',
      participant: 'James L. (Occasional User, 52)',
      summary: 'James primarily uses the app for checking balances and occasional transfers. He found the international transfer fee structure confusing and abandoned a wire transfer mid-process due to unexpected charges. He values simplicity and clarity above all.',
      key_points: ['Fee transparency is critical', 'Abandoned transfer due to surprise fees', 'Prefers simple interfaces', 'Wants clearer confirmation screens'],
      sentiment: 'Negative - Frustrated by fee opacity',
      notable_quotes: ['I was about to send money to my daughter overseas and suddenly there were three different fees I had not seen before', 'Just tell me upfront what it will cost']
    },
    {
      transcript_id: 'INT-003',
      participant: 'Priya K. (New User, 28)',
      summary: 'Priya recently switched from a competitor. She appreciates the modern design but struggles with discovering features. She wants better onboarding and contextual help throughout the app. Smart notifications for unusual spending patterns would be highly valued.',
      key_points: ['Feature discoverability is poor', 'Needs better onboarding', 'Wants spending pattern alerts', 'Likes modern UI design'],
      sentiment: 'Positive - Hopeful with improvement suggestions',
      notable_quotes: ['The app looks great but I keep finding features by accident', 'My old app would tell me when I was spending more than usual']
    },
  ],
  theme_breakdown: {
    pain_points: {
      items: [
        { theme: 'Bill Payment Search Friction', description: 'Payee search returns irrelevant results and lacks fuzzy matching, causing users to manually scroll through long lists.', frequency: 6, severity: 'high' },
        { theme: 'Fee Transparency Issues', description: 'International transfer fees are not displayed until the confirmation step, leading to abandoned transactions.', frequency: 5, severity: 'high' },
        { theme: 'Poor Feature Discoverability', description: 'Key features like scheduled payments and budget tools are buried in nested menus with no contextual guidance.', frequency: 4, severity: 'medium' },
        { theme: 'Complex Navigation Paths', description: 'Common tasks require 5+ taps to complete, with inconsistent back-navigation behavior.', frequency: 3, severity: 'medium' },
      ],
      count: 4,
    },
    feature_requests: {
      items: [
        { feature: 'Smart Payment Templates', description: 'Pre-configured templates for recurring bill payments with customizable schedules and amount ranges.', frequency: 5, priority: 'high' },
        { feature: 'Fee Calculator', description: 'Upfront fee estimation tool for international transfers showing all charges before initiating the transaction.', frequency: 4, priority: 'high' },
        { feature: 'Spending Pattern Alerts', description: 'AI-driven notifications when spending deviates from historical patterns in specific categories.', frequency: 4, priority: 'medium' },
        { feature: 'Interactive Onboarding', description: 'Guided feature tours with contextual tooltips for new users and after major updates.', frequency: 3, priority: 'medium' },
      ],
      count: 4,
    },
    product_areas: {
      items: [
        { area: 'Bill Payments', feedback_summary: 'Search reliability and recurring payment management need significant improvement. Core flow is functional but friction-heavy.', sentiment: 'Negative', mention_count: 14 },
        { area: 'International Transfers', feedback_summary: 'Fee transparency is the dominant concern. Users want upfront, all-inclusive pricing before committing to transfers.', sentiment: 'Negative', mention_count: 9 },
        { area: 'Security & Authentication', feedback_summary: 'Biometric login consistently praised. Users feel secure and appreciate the speed of authentication.', sentiment: 'Positive', mention_count: 7 },
        { area: 'Notifications & Alerts', feedback_summary: 'Users want smarter, more proactive notifications about spending patterns and upcoming bill due dates.', sentiment: 'Neutral', mention_count: 6 },
      ],
      count: 4,
    },
  },
  quantitative_highlights: [
    { metric: 'Bill Payment Friction Rate', value: '75%', context: '6 out of 8 participants reported significant friction in the bill payment flow' },
    { metric: 'Transfer Abandonment', value: '38%', context: '3 out of 8 participants abandoned at least one international transfer due to fee confusion' },
    { metric: 'Feature Discovery Rate', value: '45%', context: 'On average, participants were only aware of 45% of available features' },
    { metric: 'Authentication Satisfaction', value: '92%', context: 'Nearly all participants rated biometric login as excellent or very good' },
  ],
  cross_interview_patterns: [
    { pattern: 'Fee Anxiety Drives Abandonment', evidence: 'Across 5 interviews, unexpected fees at late checkout stages caused emotional frustration and transaction abandonment.', frequency: 5, impact: 'high' },
    { pattern: 'Search-First Mental Model', evidence: 'Users expect to search and find payees/features instantly rather than browsing hierarchical menus.', frequency: 6, impact: 'high' },
    { pattern: 'Automation Desire for Routine Tasks', evidence: 'Users with monthly bills want set-and-forget automation, indicating a gap in current scheduling capabilities.', frequency: 4, impact: 'medium' },
    { pattern: 'Trust Through Transparency', evidence: 'Users who received clear fee breakdowns expressed significantly higher trust and willingness to complete transactions.', frequency: 4, impact: 'medium' },
  ],
  actionable_recommendations: [
    { recommendation: 'Redesign bill payment search with fuzzy matching and recent payee suggestions', priority: 'high', rationale: 'Addresses the highest-frequency pain point affecting 75% of participants', effort: 'medium', impact: 'high' },
    { recommendation: 'Implement upfront fee calculator for international transfers', priority: 'high', rationale: 'Directly reduces 38% transfer abandonment rate and builds user trust', effort: 'low', impact: 'high' },
    { recommendation: 'Add contextual feature discovery tooltips throughout the app', priority: 'medium', rationale: 'Improves 45% feature discovery rate without requiring full redesign', effort: 'low', impact: 'medium' },
    { recommendation: 'Build smart recurring payment templates with flexible scheduling', priority: 'medium', rationale: 'Top feature request across power users; reduces repetitive task burden', effort: 'high', impact: 'medium' },
    { recommendation: 'Introduce AI-powered spending anomaly alerts', priority: 'low', rationale: 'Differentiating feature requested by newer users; builds engagement', effort: 'high', impact: 'low' },
  ],
  metadata: {
    total_transcripts: 8,
    analysis_date: '2024-12-15',
    key_statistics: {
      avg_interview_duration: '42 minutes',
      total_themes_identified: 12,
      total_recommendations: 5,
      sentiment_distribution: 'Positive: 25%, Neutral: 30%, Negative: 45%',
    },
  },
}

const SAMPLE_TRANSCRIPT = `Interviewer: Thank you for joining us today, Sarah. Can you walk me through how you typically use the mobile banking app?

Sarah: Sure! I use it almost every day. Mostly for checking my balance across my three accounts, and then for paying bills. I also transfer money to my savings account weekly.

Interviewer: Let's talk about bill payments. How has that experience been?

Sarah: Honestly, it's one of my biggest frustrations. The search function for finding payees is terrible. I have about 15 regular bills, and when I type in a company name, the results are all over the place. Sometimes my electric company doesn't even show up unless I type the exact legal name. I spend more time searching for payees than actually paying bills.

Interviewer: That sounds frustrating. What would make it better?

Sarah: I want it to remember my frequent payees and maybe suggest them. Also, I'd love templates for recurring payments. Every month I pay the same 15 bills with roughly the same amounts. Let me just set that up once and forget about it.

Interviewer: What about the login experience?

Sarah: That's actually the one thing I love. The fingerprint login is the one thing that keeps me using this app. It's fast, secure, and just works. I wish the rest of the app was that smooth.

Interviewer: Any other thoughts?

Sarah: The transaction history is good - I can see everything clearly. But finding features beyond the basics is hard. I only recently discovered there's a budget tool buried in the settings menu. How was I supposed to know that?`

// ============================================================
// Helpers
// ============================================================

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9)
}

function getSeverityVariant(severity: string): 'destructive' | 'secondary' | 'outline' | 'default' {
  const s = (severity ?? '').toLowerCase()
  if (s === 'high' || s === 'critical') return 'destructive'
  if (s === 'medium') return 'secondary'
  return 'outline'
}

function getSentimentColor(sentiment: string): string {
  const s = (sentiment ?? '').toLowerCase()
  if (s.includes('positive')) return 'text-emerald-600'
  if (s.includes('negative')) return 'text-red-500'
  return 'text-amber-500'
}

function getMaxFrequency(items: Array<{ frequency?: number; mention_count?: number }>): number {
  if (!Array.isArray(items) || items.length === 0) return 1
  const max = Math.max(...items.map(i => i.frequency ?? i.mention_count ?? 0))
  return max > 0 ? max : 1
}

// ============================================================
// Sub-Components
// ============================================================

function AppHeader({ onToggleSidebar }: { onToggleSidebar: () => void }) {
  return (
    <header className="h-16 border-b border-border bg-white/80 backdrop-blur-[16px] flex items-center justify-between px-6 z-20 sticky top-0">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={onToggleSidebar} className="lg:hidden">
          <FiMenu className="w-5 h-5" />
        </Button>
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
            <BsStars className="w-4 h-4 text-primary-foreground" />
          </div>
          <h1 className="text-lg font-semibold tracking-tight text-foreground">InsightLab</h1>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center">
          <FiUser className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
    </header>
  )
}

function AppSidebar({
  collapsed,
  currentView,
  onNavigate,
  onToggle,
}: {
  collapsed: boolean
  currentView: string
  onNavigate: (view: 'dashboard' | 'workspace') => void
  onToggle: () => void
}) {
  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: FiHome },
    { id: 'workspace' as const, label: 'New Analysis', icon: FiPlus },
  ]

  return (
    <aside className={cn("fixed left-0 top-16 bottom-0 z-30 border-r border-border transition-all duration-300 flex flex-col", collapsed ? 'w-16' : 'w-60')} style={{ backgroundColor: 'hsl(210, 40%, 97%)' }}>
      <nav className="flex-1 py-4 px-2 space-y-1">
        {navItems.map(item => {
          const isActive = currentView === item.id || (item.id === 'dashboard' && currentView === 'report-detail')
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={cn("w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors", isActive ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground')}
            >
              <item.icon className="w-4 h-4 flex-shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          )
        })}
      </nav>
      <div className="p-2 border-t border-border">
        <button onClick={onToggle} className="w-full flex items-center justify-center py-2 text-muted-foreground hover:text-foreground transition-colors rounded-lg hover:bg-accent">
          {collapsed ? <FiChevronRight className="w-4 h-4" /> : <FiChevronLeft className="w-4 h-4" />}
        </button>
      </div>
    </aside>
  )
}

function StatCard({ label, value, icon: Icon, color }: { label: string; value: string | number; icon: React.ElementType; color: string }) {
  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm">
      <CardContent className="py-4 px-5 flex items-center gap-4">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0" style={{ backgroundColor: color + '20', color: color }}>
          <Icon className="w-5 h-5" />
        </div>
        <div>
          <p className="text-2xl font-bold tracking-tight text-foreground">{value}</p>
          <p className="text-xs text-muted-foreground font-medium mt-0.5">{label}</p>
        </div>
      </CardContent>
    </Card>
  )
}

function FrequencyBar({ value, max, color }: { value: number; max: number; color: string }) {
  const percentage = max > 0 ? Math.round((value / max) * 100) : 0
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-500" style={{ width: `${percentage}%`, backgroundColor: color }} />
      </div>
      <span className="text-xs text-muted-foreground font-medium w-6 text-right">{value}</span>
    </div>
  )
}

function EmptyState({ onNewAnalysis }: { onNewAnalysis: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-6">
      <div className="w-24 h-24 rounded-2xl bg-muted/50 flex items-center justify-center mb-6">
        <HiOutlineDocumentText className="w-12 h-12 text-muted-foreground/50" />
      </div>
      <h3 className="text-xl font-semibold text-foreground mb-2">No analyses yet</h3>
      <p className="text-sm text-muted-foreground text-center max-w-sm mb-6 leading-relaxed">Paste your first interview transcript to uncover user research insights, themes, and actionable recommendations.</p>
      <Button onClick={onNewAnalysis} className="gap-2">
        <FiPlus className="w-4 h-4" />
        Start Your First Analysis
      </Button>
    </div>
  )
}

function SessionCard({ session, onView, onDelete }: { session: AnalysisSession; onView: () => void; onDelete: () => void }) {
  return (
    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm hover:shadow-md transition-all duration-300 cursor-pointer group" onClick={onView}>
      <CardHeader className="pb-2">
        <div className="flex items-start justify-between">
          <CardTitle className="text-sm font-semibold leading-tight line-clamp-2 pr-2">{session?.title ?? 'Untitled Analysis'}</CardTitle>
          <Button variant="ghost" size="icon" className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" onClick={(e) => { e.stopPropagation(); onDelete(); }}>
            <FiTrash2 className="w-3.5 h-3.5 text-muted-foreground" />
          </Button>
        </div>
        <CardDescription className="text-xs flex items-center gap-1.5">
          <FiClock className="w-3 h-3" />
          {session?.date ?? 'Unknown date'}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <div className="flex items-center gap-2 mb-3">
          <Badge variant="secondary" className="text-xs">{session?.transcriptCount ?? 0} transcript{(session?.transcriptCount ?? 0) !== 1 ? 's' : ''}</Badge>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Array.isArray(session?.themes) && session.themes.slice(0, 3).map((theme, i) => (
            <Badge key={i} variant="outline" className="text-xs font-normal">{theme}</Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function AnalysisSkeletonLoader() {
  return (
    <div className="space-y-6 p-2">
      <div className="flex items-center gap-3 mb-4">
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-muted-foreground font-medium">Analyzing transcripts...</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-20 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-6 w-48 rounded-lg" />
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-6 w-40 rounded-lg" />
      <div className="space-y-3">
        {[1, 2, 3].map(i => (
          <Skeleton key={i} className="h-16 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-6 w-56 rounded-lg" />
      <Skeleton className="h-48 rounded-xl" />
    </div>
  )
}

function ReportOutput({
  data,
  pdfUrl,
  onDownload,
}: {
  data: AnalysisResult
  pdfUrl: string | null
  onDownload: () => void
}) {
  const painPoints = Array.isArray(data?.theme_breakdown?.pain_points?.items) ? data.theme_breakdown.pain_points.items : []
  const featureRequests = Array.isArray(data?.theme_breakdown?.feature_requests?.items) ? data.theme_breakdown.feature_requests.items : []
  const productAreas = Array.isArray(data?.theme_breakdown?.product_areas?.items) ? data.theme_breakdown.product_areas.items : []
  const transcripts = Array.isArray(data?.transcript_summaries) ? data.transcript_summaries : []
  const highlights = Array.isArray(data?.quantitative_highlights) ? data.quantitative_highlights : []
  const patterns = Array.isArray(data?.cross_interview_patterns) ? data.cross_interview_patterns : []
  const recommendations = Array.isArray(data?.actionable_recommendations) ? data.actionable_recommendations : []
  const metadata = data?.metadata

  const maxPainFreq = getMaxFrequency(painPoints)
  const maxFeatureFreq = getMaxFrequency(featureRequests)
  const maxAreaMentions = getMaxFrequency(productAreas)

  return (
    <div className="space-y-6">
      {/* Report Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-bold tracking-tight text-foreground">{data?.report_title ?? 'Analysis Report'}</h2>
          {data?.analysis_context && <p className="text-sm text-muted-foreground mt-1 leading-relaxed">{data.analysis_context}</p>}
          {metadata?.analysis_date && (
            <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1.5">
              <FiClock className="w-3 h-3" />
              Analyzed: {metadata.analysis_date} | {metadata?.total_transcripts ?? 0} transcripts
            </p>
          )}
        </div>
        <Button variant="outline" size="sm" className="gap-2 flex-shrink-0" onClick={onDownload}>
          <FiDownload className="w-3.5 h-3.5" />
          Download PDF
        </Button>
      </div>

      <Separator />

      {/* Quantitative Highlights */}
      {highlights.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {highlights.map((h, i) => (
            <Card key={i} className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18]">
              <CardContent className="py-3 px-4">
                <p className="text-xl font-bold" style={{ color: CHART_COLORS[i % CHART_COLORS.length] }}>{h?.value ?? '--'}</p>
                <p className="text-xs font-medium text-foreground mt-0.5">{h?.metric ?? ''}</p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{h?.context ?? ''}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Top-Level Stats */}
      <div className="grid grid-cols-3 gap-3">
        <StatCard label="Pain Points" value={data?.theme_breakdown?.pain_points?.count ?? painPoints.length} icon={BsExclamationTriangle} color={CHART_COLORS[0]} />
        <StatCard label="Feature Requests" value={data?.theme_breakdown?.feature_requests?.count ?? featureRequests.length} icon={HiOutlineLightBulb} color={CHART_COLORS[1]} />
        <StatCard label="Product Areas" value={data?.theme_breakdown?.product_areas?.count ?? productAreas.length} icon={FiGrid} color={CHART_COLORS[2]} />
      </div>

      {/* Accordion Sections */}
      <Accordion type="multiple" defaultValue={['executive-summary', 'theme-breakdown']} className="space-y-3">
        {/* Executive Summary */}
        <AccordionItem value="executive-summary" className="border rounded-xl px-4 backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
          <AccordionTrigger className="text-sm font-semibold py-3 hover:no-underline">
            <span className="flex items-center gap-2">
              <FiFileText className="w-4 h-4 text-muted-foreground" />
              Executive Summary
            </span>
          </AccordionTrigger>
          <AccordionContent className="pb-4">
            {renderMarkdown(data?.executive_summary ?? '')}
          </AccordionContent>
        </AccordionItem>

        {/* Transcript Summaries */}
        {transcripts.length > 0 && (
          <AccordionItem value="transcript-summaries" className="border rounded-xl px-4 backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
            <AccordionTrigger className="text-sm font-semibold py-3 hover:no-underline">
              <span className="flex items-center gap-2">
                <FiMessageSquare className="w-4 h-4 text-muted-foreground" />
                Transcript Summaries
                <Badge variant="secondary" className="ml-1 text-xs">{transcripts.length}</Badge>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-4 space-y-4">
              {transcripts.map((t, i) => (
                <Card key={i} className="border-muted/50">
                  <CardHeader className="py-3 px-4 pb-1">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="text-xs font-mono">{t?.transcript_id ?? `#${i + 1}`}</Badge>
                        <span className="text-sm font-medium">{t?.participant ?? 'Unknown'}</span>
                      </div>
                      <span className={cn("text-xs font-medium", getSentimentColor(t?.sentiment ?? ''))}>{t?.sentiment ?? ''}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="px-4 pb-3 space-y-3">
                    <p className="text-sm leading-relaxed text-foreground/80">{t?.summary ?? ''}</p>
                    {Array.isArray(t?.key_points) && t.key_points.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-1.5">Key Points</p>
                        <ul className="space-y-1">
                          {t.key_points.map((kp, j) => (
                            <li key={j} className="text-xs text-foreground/70 flex items-start gap-1.5">
                              <span className="mt-1.5 w-1 h-1 rounded-full bg-primary flex-shrink-0" />
                              {kp}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {Array.isArray(t?.notable_quotes) && t.notable_quotes.length > 0 && (
                      <div>
                        <p className="text-xs font-semibold text-muted-foreground mb-1.5">Notable Quotes</p>
                        {t.notable_quotes.map((q, j) => (
                          <blockquote key={j} className="border-l-2 border-primary/30 pl-3 text-xs italic text-foreground/60 mb-1.5 leading-relaxed">&ldquo;{q}&rdquo;</blockquote>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Theme Breakdown */}
        <AccordionItem value="theme-breakdown" className="border rounded-xl px-4 backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
          <AccordionTrigger className="text-sm font-semibold py-3 hover:no-underline">
            <span className="flex items-center gap-2">
              <HiOutlineChartBar className="w-4 h-4 text-muted-foreground" />
              Theme Breakdown
            </span>
          </AccordionTrigger>
          <AccordionContent className="pb-4">
            <Tabs defaultValue="pain-points">
              <TabsList className="mb-4">
                <TabsTrigger value="pain-points" className="text-xs gap-1.5">
                  Pain Points
                  <Badge variant="secondary" className="ml-0.5 text-xs h-4 px-1">{painPoints.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="feature-requests" className="text-xs gap-1.5">
                  Features
                  <Badge variant="secondary" className="ml-0.5 text-xs h-4 px-1">{featureRequests.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="product-areas" className="text-xs gap-1.5">
                  Areas
                  <Badge variant="secondary" className="ml-0.5 text-xs h-4 px-1">{productAreas.length}</Badge>
                </TabsTrigger>
              </TabsList>

              <TabsContent value="pain-points" className="space-y-3 mt-0">
                {painPoints.map((pp, i) => (
                  <div key={i} className="p-3 rounded-lg border border-border/50 bg-background/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-medium text-foreground">{pp?.theme ?? ''}</h4>
                      <Badge variant={getSeverityVariant(pp?.severity ?? '')} className="text-xs flex-shrink-0">{pp?.severity ?? ''}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{pp?.description ?? ''}</p>
                    <FrequencyBar value={pp?.frequency ?? 0} max={maxPainFreq} color={CHART_COLORS[0]} />
                  </div>
                ))}
                {painPoints.length === 0 && <p className="text-xs text-muted-foreground py-4 text-center">No pain points identified</p>}
              </TabsContent>

              <TabsContent value="feature-requests" className="space-y-3 mt-0">
                {featureRequests.map((fr, i) => (
                  <div key={i} className="p-3 rounded-lg border border-border/50 bg-background/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-medium text-foreground">{fr?.feature ?? ''}</h4>
                      <Badge variant={getSeverityVariant(fr?.priority ?? '')} className="text-xs flex-shrink-0">{fr?.priority ?? ''}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{fr?.description ?? ''}</p>
                    <FrequencyBar value={fr?.frequency ?? 0} max={maxFeatureFreq} color={CHART_COLORS[1]} />
                  </div>
                ))}
                {featureRequests.length === 0 && <p className="text-xs text-muted-foreground py-4 text-center">No feature requests identified</p>}
              </TabsContent>

              <TabsContent value="product-areas" className="space-y-3 mt-0">
                {productAreas.map((pa, i) => (
                  <div key={i} className="p-3 rounded-lg border border-border/50 bg-background/50 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-medium text-foreground">{pa?.area ?? ''}</h4>
                      <span className={cn("text-xs font-medium flex-shrink-0", getSentimentColor(pa?.sentiment ?? ''))}>{pa?.sentiment ?? ''}</span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">{pa?.feedback_summary ?? ''}</p>
                    <FrequencyBar value={pa?.mention_count ?? 0} max={maxAreaMentions} color={CHART_COLORS[2]} />
                  </div>
                ))}
                {productAreas.length === 0 && <p className="text-xs text-muted-foreground py-4 text-center">No product areas identified</p>}
              </TabsContent>
            </Tabs>
          </AccordionContent>
        </AccordionItem>

        {/* Cross-Interview Patterns */}
        {patterns.length > 0 && (
          <AccordionItem value="cross-patterns" className="border rounded-xl px-4 backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
            <AccordionTrigger className="text-sm font-semibold py-3 hover:no-underline">
              <span className="flex items-center gap-2">
                <FiTrendingUp className="w-4 h-4 text-muted-foreground" />
                Cross-Interview Patterns
                <Badge variant="secondary" className="ml-1 text-xs">{patterns.length}</Badge>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-4 space-y-3">
              {patterns.map((p, i) => (
                <div key={i} className="p-3 rounded-lg border border-border/50 bg-background/50 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="text-sm font-medium text-foreground">{p?.pattern ?? ''}</h4>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <Badge variant={getSeverityVariant(p?.impact ?? '')} className="text-xs">{p?.impact ?? ''} impact</Badge>
                      <span className="text-xs text-muted-foreground font-medium">Freq: {p?.frequency ?? 0}</span>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed">{p?.evidence ?? ''}</p>
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Actionable Recommendations */}
        {recommendations.length > 0 && (
          <AccordionItem value="recommendations" className="border rounded-xl px-4 backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
            <AccordionTrigger className="text-sm font-semibold py-3 hover:no-underline">
              <span className="flex items-center gap-2">
                <BsCheckCircle className="w-4 h-4 text-muted-foreground" />
                Actionable Recommendations
                <Badge variant="secondary" className="ml-1 text-xs">{recommendations.length}</Badge>
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-4 space-y-3">
              {recommendations.map((r, i) => (
                <div key={i} className="p-4 rounded-lg border border-border/50 bg-background/50 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5">
                      <span className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex-shrink-0 mt-0.5">{i + 1}</span>
                      <h4 className="text-sm font-medium text-foreground leading-snug">{r?.recommendation ?? ''}</h4>
                    </div>
                    <Badge variant={getSeverityVariant(r?.priority ?? '')} className="text-xs flex-shrink-0">{r?.priority ?? ''}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground leading-relaxed ml-8">{r?.rationale ?? ''}</p>
                  <div className="flex gap-4 ml-8">
                    <span className="text-xs text-muted-foreground">Effort: <span className="font-medium text-foreground">{r?.effort ?? '--'}</span></span>
                    <span className="text-xs text-muted-foreground">Impact: <span className="font-medium text-foreground">{r?.impact ?? '--'}</span></span>
                  </div>
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        )}

        {/* Metadata */}
        {metadata && (
          <AccordionItem value="metadata" className="border rounded-xl px-4 backdrop-blur-[16px] bg-white/75 border-white/[0.18]">
            <AccordionTrigger className="text-sm font-semibold py-3 hover:no-underline">
              <span className="flex items-center gap-2">
                <FiHash className="w-4 h-4 text-muted-foreground" />
                Analysis Metadata
              </span>
            </AccordionTrigger>
            <AccordionContent className="pb-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground">Total Transcripts</p>
                  <p className="text-sm font-semibold">{metadata?.total_transcripts ?? '--'}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/30">
                  <p className="text-xs text-muted-foreground">Analysis Date</p>
                  <p className="text-sm font-semibold">{metadata?.analysis_date ?? '--'}</p>
                </div>
                {metadata?.key_statistics && typeof metadata.key_statistics === 'object' && Object.entries(metadata.key_statistics).map(([key, val], i) => (
                  <div key={i} className="p-3 rounded-lg bg-muted/30">
                    <p className="text-xs text-muted-foreground">{key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
                    <p className="text-sm font-semibold">{String(val ?? '--')}</p>
                  </div>
                ))}
              </div>
            </AccordionContent>
          </AccordionItem>
        )}
      </Accordion>
    </div>
  )
}

function ReportDetailView({
  session,
  onBack,
  onDownload,
}: {
  session: AnalysisSession
  onBack: () => void
  onDownload: () => void
}) {
  return (
    <div className="min-h-full">
      <div className="sticky top-16 z-10 bg-white/90 backdrop-blur-[16px] border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={onBack} className="gap-1.5">
            <FiChevronLeft className="w-4 h-4" />
            Back
          </Button>
          <Separator orientation="vertical" className="h-5" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold truncate">{session?.title ?? 'Report'}</h2>
            <p className="text-xs text-muted-foreground">{session?.date ?? ''}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="gap-2" onClick={onDownload}>
          <FiDownload className="w-3.5 h-3.5" />
          Download PDF
        </Button>
      </div>
      <ScrollArea className="h-[calc(100vh-8.5rem)]">
        <div className="max-w-3xl mx-auto px-6 py-8">
          {session?.result && <ReportOutput data={session.result} pdfUrl={session?.pdfUrl ?? null} onDownload={onDownload} />}
        </div>
      </ScrollArea>
    </div>
  )
}

function AgentInfoPanel({ activeAgentId, isAnalyzing }: { activeAgentId: string | null; isAnalyzing: boolean }) {
  return (
    <Card className="border-muted/50 bg-muted/20">
      <CardContent className="py-3 px-4">
        <p className="text-xs font-semibold text-muted-foreground mb-2 flex items-center gap-1.5">
          <FiActivity className="w-3 h-3" />
          Agent Info
        </p>
        <div className="flex items-center gap-2">
          <div className={cn("w-2 h-2 rounded-full flex-shrink-0", isAnalyzing && activeAgentId === AGENT_ID ? 'bg-emerald-500 animate-pulse' : 'bg-muted-foreground/30')} />
          <div>
            <p className="text-xs font-medium text-foreground">Research Analysis Coordinator</p>
            <p className="text-xs text-muted-foreground">Orchestrates summarization, theme extraction, and report aggregation via 3 sub-agents</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

// ============================================================
// Main Page Component
// ============================================================

export default function Page() {
  const [currentView, setCurrentView] = useState<'dashboard' | 'workspace' | 'report-detail'>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const [sessions, setSessions] = useState<AnalysisSession[]>([])
  const [currentSession, setCurrentSession] = useState<AnalysisSession | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const [transcriptInput, setTranscriptInput] = useState('')
  const [contextInput, setContextInput] = useState('')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [pdfUrl, setPdfUrl] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const [showSample, setShowSample] = useState(false)

  const [sessionId, setSessionId] = useState<string>('')
  const agentActivity = useLyzrAgentEvents(sessionId)

  // Load sessions from localStorage
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)
      if (stored) {
        const parsed = JSON.parse(stored)
        if (Array.isArray(parsed)) {
          setSessions(parsed)
        }
      }
    } catch {
      // ignore
    }
  }, [])

  const saveSessions = useCallback((updatedSessions: AnalysisSession[]) => {
    setSessions(updatedSessions)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updatedSessions))
    } catch {
      // ignore
    }
  }, [])

  // Handle sample data toggle
  const sampleResultRef = useRef(SAMPLE_RESULT)
  const sampleTranscriptRef = useRef(SAMPLE_TRANSCRIPT)

  useEffect(() => {
    if (showSample) {
      setTranscriptInput(sampleTranscriptRef.current)
      setContextInput('Mobile banking app usability evaluation')
      setAnalysisResult(sampleResultRef.current)
      setPdfUrl(null)
    } else {
      setTranscriptInput(prev => prev === sampleTranscriptRef.current ? '' : prev)
      setContextInput(prev => prev === 'Mobile banking app usability evaluation' ? '' : prev)
      setAnalysisResult(prev => prev === sampleResultRef.current ? null : prev)
    }
  }, [showSample])

  const handleAnalyze = async () => {
    if (!transcriptInput.trim()) {
      setError('Please paste at least one interview transcript to analyze.')
      return
    }

    setError(null)
    setIsAnalyzing(true)
    setAnalysisResult(null)
    setPdfUrl(null)
    setActiveAgentId(AGENT_ID)

    const newSessionId = generateId()
    setSessionId(newSessionId)

    const message = `Analyze the following interview transcript(s):\n\n${transcriptInput}${contextInput.trim() ? `\n\nResearch Context: ${contextInput.trim()}` : ''}`

    try {
      const result = await callAIAgent(message, AGENT_ID, { session_id: newSessionId })

      if (result.success) {
        let analysisData: any = null

        // Case 1: Standard structured response
        if (result?.response?.result && typeof result.response.result === 'object') {
          analysisData = result.response.result
        }

        // Case 2: String response needing parsing
        if (!analysisData && result?.response?.result && typeof result.response.result === 'string') {
          try {
            analysisData = JSON.parse(result.response.result)
          } catch {
            const parseLLMJson = (await import('@/lib/jsonParser')).default
            analysisData = parseLLMJson(result.response.result)
          }
        }

        // Case 3: Nested result
        if (analysisData?.result && typeof analysisData.result === 'object') {
          analysisData = analysisData.result
        }

        // Case 4: raw_response fallback
        if (!analysisData && result?.raw_response) {
          try {
            const parsed = JSON.parse(result.raw_response)
            analysisData = parsed?.result || parsed
          } catch {
            const parseLLMJson = (await import('@/lib/jsonParser')).default
            analysisData = parseLLMJson(result.raw_response)
          }
        }

        // Extract PDF
        const artifactFiles = result?.module_outputs?.artifact_files
        let extractedPdfUrl: string | null = null
        if (Array.isArray(artifactFiles) && artifactFiles.length > 0) {
          extractedPdfUrl = artifactFiles[0]?.file_url ?? null
        }

        if (analysisData) {
          setAnalysisResult(analysisData as AnalysisResult)
          setPdfUrl(extractedPdfUrl)

          const themes: string[] = []
          const ppItems = Array.isArray(analysisData?.theme_breakdown?.pain_points?.items) ? analysisData.theme_breakdown.pain_points.items : []
          const frItems = Array.isArray(analysisData?.theme_breakdown?.feature_requests?.items) ? analysisData.theme_breakdown.feature_requests.items : []
          ppItems.slice(0, 2).forEach((item: any) => { if (item?.theme) themes.push(item.theme) })
          frItems.slice(0, 1).forEach((item: any) => { if (item?.feature) themes.push(item.feature) })

          const transcriptCount = Array.isArray(analysisData?.transcript_summaries)
            ? analysisData.transcript_summaries.length
            : (analysisData?.metadata?.total_transcripts ?? 1)

          const session: AnalysisSession = {
            id: newSessionId,
            title: analysisData?.report_title ?? 'Untitled Analysis',
            date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }),
            transcriptCount,
            transcripts: transcriptInput,
            context: contextInput,
            result: analysisData as AnalysisResult,
            pdfUrl: extractedPdfUrl ?? undefined,
            themes,
          }

          saveSessions([session, ...sessions])
        } else {
          setError('Could not parse the analysis response. Please try again.')
        }
      } else {
        setError(result?.error ?? 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred.')
    } finally {
      setIsAnalyzing(false)
      setActiveAgentId(null)
    }
  }

  const handleDownload = useCallback((url?: string | null) => {
    const targetUrl = url ?? pdfUrl
    if (targetUrl) {
      window.open(targetUrl, '_blank')
    } else if (analysisResult) {
      const textLines = [
        analysisResult?.report_title ?? 'Analysis Report',
        '='.repeat(60),
        '',
        'Executive Summary:',
        analysisResult?.executive_summary ?? '',
        '',
        'Analysis Context:',
        analysisResult?.analysis_context ?? '',
        '',
        '--- Pain Points ---',
        ...(Array.isArray(analysisResult?.theme_breakdown?.pain_points?.items) ? analysisResult.theme_breakdown.pain_points.items.map((pp, i) => `${i + 1}. ${pp?.theme ?? ''} [${pp?.severity ?? ''}] - ${pp?.description ?? ''}`) : []),
        '',
        '--- Feature Requests ---',
        ...(Array.isArray(analysisResult?.theme_breakdown?.feature_requests?.items) ? analysisResult.theme_breakdown.feature_requests.items.map((fr, i) => `${i + 1}. ${fr?.feature ?? ''} [${fr?.priority ?? ''}] - ${fr?.description ?? ''}`) : []),
        '',
        '--- Recommendations ---',
        ...(Array.isArray(analysisResult?.actionable_recommendations) ? analysisResult.actionable_recommendations.map((r, i) => `${i + 1}. [${r?.priority ?? ''}] ${r?.recommendation ?? ''}\n   Rationale: ${r?.rationale ?? ''}\n   Effort: ${r?.effort ?? ''} | Impact: ${r?.impact ?? ''}`) : []),
      ]

      const blob = new Blob([textLines.join('\n')], { type: 'text/plain' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${(analysisResult?.report_title ?? 'analysis').replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`
      a.click()
      URL.revokeObjectURL(a.href)
    }
  }, [pdfUrl, analysisResult])

  const handleDeleteSession = useCallback((id: string) => {
    const updated = sessions.filter(s => s.id !== id)
    saveSessions(updated)
    if (currentSession?.id === id) {
      setCurrentSession(null)
      setCurrentView('dashboard')
    }
  }, [sessions, saveSessions, currentSession])

  const handleViewSession = useCallback((session: AnalysisSession) => {
    setCurrentSession(session)
    setCurrentView('report-detail')
  }, [])

  const filteredSessions = sessions.filter(s => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (s?.title ?? '').toLowerCase().includes(q) || (s?.context ?? '').toLowerCase().includes(q) || (Array.isArray(s?.themes) && s.themes.some(t => (t ?? '').toLowerCase().includes(q)))
  })

  const handleNavigate = useCallback((view: 'dashboard' | 'workspace') => {
    setCurrentView(view)
    if (view === 'workspace') {
      setError(null)
    }
  }, [])

  return (
    <TooltipProvider>
      <div className="min-h-screen" style={{ background: 'linear-gradient(135deg, hsl(210, 20%, 97%) 0%, hsl(220, 25%, 95%) 35%, hsl(200, 20%, 96%) 70%, hsl(230, 15%, 97%) 100%)' }}>
        <AppHeader onToggleSidebar={() => setSidebarCollapsed(prev => !prev)} />

        <div className="flex">
          <div className="hidden lg:block">
            <AppSidebar collapsed={sidebarCollapsed} currentView={currentView} onNavigate={handleNavigate} onToggle={() => setSidebarCollapsed(prev => !prev)} />
          </div>

          <main className={cn("flex-1 min-h-[calc(100vh-4rem)] transition-all duration-300", sidebarCollapsed ? 'lg:ml-16' : 'lg:ml-60')}>
            {/* ================================ */}
            {/* DASHBOARD VIEW                   */}
            {/* ================================ */}
            {currentView === 'dashboard' && (
              <div className="p-6 max-w-6xl mx-auto">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-2xl font-bold tracking-tight">Analysis Dashboard</h2>
                    <p className="text-sm text-muted-foreground mt-1">Manage and review your user research analyses</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                      <Switch id="sample-toggle" checked={showSample} onCheckedChange={setShowSample} />
                    </div>
                    <Button className="gap-2" onClick={() => { setCurrentView('workspace'); setAnalysisResult(null); setError(null); }}>
                      <FiPlus className="w-4 h-4" />
                      New Analysis
                    </Button>
                  </div>
                </div>

                {sessions.length > 0 && (
                  <div className="relative mb-6">
                    <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input placeholder="Search analyses by title, context, or theme..." className="pl-10" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} />
                  </div>
                )}

                {sessions.length === 0 && !showSample ? (
                  <EmptyState onNewAnalysis={() => { setCurrentView('workspace'); setError(null); }} />
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {showSample && sessions.length === 0 && (
                      <SessionCard
                        session={{
                          id: 'sample',
                          title: SAMPLE_RESULT.report_title,
                          date: 'December 15, 2024',
                          transcriptCount: 8,
                          transcripts: SAMPLE_TRANSCRIPT,
                          context: 'Mobile banking usability',
                          result: SAMPLE_RESULT,
                          themes: ['Bill Payment Search Friction', 'Fee Transparency Issues', 'Smart Payment Templates'],
                        }}
                        onView={() => {
                          setCurrentSession({
                            id: 'sample',
                            title: SAMPLE_RESULT.report_title,
                            date: 'December 15, 2024',
                            transcriptCount: 8,
                            transcripts: SAMPLE_TRANSCRIPT,
                            context: 'Mobile banking usability',
                            result: SAMPLE_RESULT,
                            themes: ['Bill Payment Search Friction', 'Fee Transparency Issues', 'Smart Payment Templates'],
                          })
                          setCurrentView('report-detail')
                        }}
                        onDelete={() => {}}
                      />
                    )}
                    {filteredSessions.map(session => (
                      <SessionCard key={session.id} session={session} onView={() => handleViewSession(session)} onDelete={() => handleDeleteSession(session.id)} />
                    ))}
                  </div>
                )}

                <div className="mt-8">
                  <AgentInfoPanel activeAgentId={activeAgentId} isAnalyzing={isAnalyzing} />
                </div>
              </div>
            )}

            {/* ================================ */}
            {/* WORKSPACE VIEW                   */}
            {/* ================================ */}
            {currentView === 'workspace' && (
              <div className="p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <Button variant="ghost" size="sm" onClick={() => setCurrentView('dashboard')} className="gap-1.5">
                      <FiChevronLeft className="w-4 h-4" />
                      Dashboard
                    </Button>
                    <Separator orientation="vertical" className="h-5" />
                    <h2 className="text-lg font-semibold">New Analysis</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="sample-toggle-ws" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                    <Switch id="sample-toggle-ws" checked={showSample} onCheckedChange={setShowSample} />
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-6" style={{ minHeight: 'calc(100vh - 10rem)' }}>
                  {/* Left Panel - Input (40%) */}
                  <div className="lg:col-span-2 flex flex-col gap-4">
                    <Card className="flex-1 flex flex-col backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm flex items-center gap-2">
                          <HiOutlineDocumentText className="w-4 h-4" />
                          Interview Transcript(s)
                        </CardTitle>
                        <CardDescription className="text-xs leading-relaxed">Paste one or more interview transcripts below. Separate multiple transcripts with a blank line.</CardDescription>
                      </CardHeader>
                      <CardContent className="flex-1 flex flex-col gap-4 pb-4">
                        <Textarea
                          placeholder={"Paste interview transcript(s) here...\n\nExample format:\nInterviewer: How do you typically use our product?\nParticipant: I mainly use it for..."}
                          className="flex-1 min-h-[200px] resize-none text-sm leading-relaxed"
                          value={transcriptInput}
                          onChange={(e) => setTranscriptInput(e.target.value)}
                        />
                        <div>
                          <Label htmlFor="context-input" className="text-xs text-muted-foreground mb-1.5 block">Research Goal / Product Area (optional)</Label>
                          <Input
                            id="context-input"
                            placeholder="e.g., Mobile app onboarding experience"
                            value={contextInput}
                            onChange={(e) => setContextInput(e.target.value)}
                          />
                        </div>
                      </CardContent>
                      <CardFooter className="pt-0 flex flex-col gap-3">
                        <Button className="w-full gap-2" onClick={handleAnalyze} disabled={isAnalyzing || !transcriptInput.trim()}>
                          {isAnalyzing ? (
                            <>
                              <div className="w-4 h-4 border-2 border-primary-foreground border-t-transparent rounded-full animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <FiTarget className="w-4 h-4" />
                              Analyze Transcripts
                            </>
                          )}
                        </Button>
                        {error && (
                          <div className="w-full p-3 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-2">
                            <FiAlertTriangle className="w-4 h-4 text-destructive flex-shrink-0 mt-0.5" />
                            <div>
                              <p className="text-xs text-destructive font-medium">{error}</p>
                              <button className="text-xs text-destructive mt-1 hover:underline cursor-pointer bg-transparent border-none p-0" onClick={handleAnalyze}>
                                Try again
                              </button>
                            </div>
                          </div>
                        )}
                      </CardFooter>
                    </Card>

                    <AgentInfoPanel activeAgentId={activeAgentId} isAnalyzing={isAnalyzing} />

                    {sessionId && (
                      <AgentActivityPanel {...agentActivity} className="max-h-48" />
                    )}
                  </div>

                  {/* Right Panel - Output (60%) */}
                  <div className="lg:col-span-3">
                    <Card className="backdrop-blur-[16px] bg-white/75 border border-white/[0.18] shadow-sm h-full">
                      <ScrollArea className="h-full max-h-[calc(100vh-10rem)]">
                        <CardContent className="p-6">
                          {isAnalyzing && <AnalysisSkeletonLoader />}

                          {!isAnalyzing && !analysisResult && (
                            <div className="flex flex-col items-center justify-center py-20 text-center">
                              <div className="w-20 h-20 rounded-2xl bg-muted/30 flex items-center justify-center mb-5">
                                <HiOutlineChartBar className="w-10 h-10 text-muted-foreground/40" />
                              </div>
                              <h3 className="text-base font-semibold text-foreground mb-2">Analysis results will appear here</h3>
                              <p className="text-sm text-muted-foreground max-w-sm leading-relaxed">Paste your interview transcript(s) in the left panel and click &quot;Analyze Transcripts&quot; to generate a comprehensive research report.</p>
                            </div>
                          )}

                          {!isAnalyzing && analysisResult && (
                            <ReportOutput data={analysisResult} pdfUrl={pdfUrl} onDownload={() => handleDownload()} />
                          )}
                        </CardContent>
                      </ScrollArea>
                    </Card>
                  </div>
                </div>
              </div>
            )}

            {/* ================================ */}
            {/* REPORT DETAIL VIEW               */}
            {/* ================================ */}
            {currentView === 'report-detail' && currentSession && (
              <ReportDetailView
                session={currentSession}
                onBack={() => setCurrentView('dashboard')}
                onDownload={() => handleDownload(currentSession?.pdfUrl)}
              />
            )}

            {currentView === 'report-detail' && !currentSession && (
              <div className="flex flex-col items-center justify-center h-[calc(100vh-4rem)] text-center">
                <p className="text-muted-foreground mb-4">No report selected</p>
                <Button variant="outline" onClick={() => setCurrentView('dashboard')}>
                  Return to Dashboard
                </Button>
              </div>
            )}
          </main>
        </div>
      </div>
    </TooltipProvider>
  )
}
