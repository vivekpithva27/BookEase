import {
  Activity,
  Bell,
  Copy,
  Download,
  Inbox,
  Layers,
  Lock,
  Mail,
  MoreHorizontal,
  Palette,
  Plus,
  Settings,
  SlidersHorizontal,
  Table2,
  Trash2,
  User,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Dropdown,
  EmptyState,
  Input,
  LoadingBlock,
  Modal,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  ThemeToggle,
  type BadgeVariant,
} from '../components/common/index.ts'
import {
  Breadcrumb,
  Grid,
  PageContainer,
  PageHeader,
} from '../components/layout/index.ts'
import { useTheme } from '../hooks/useTheme.ts'
import { useToast } from '../hooks/useToast.ts'
import { getApiHealth } from '../services/api.ts'
import { themeConfig } from '../theme/themeConfig.ts'
import type { HealthCheckData } from '../types/api.ts'

export type ShowcaseSection =
  | 'overview'
  | 'buttons'
  | 'forms'
  | 'feedback'
  | 'data'

interface ComponentSpecRow {
  id: string
  component: string
  category: string
  accessibility: string
  status: 'Ready' | 'Preview'
}

const COMPONENT_INVENTORY: ComponentSpecRow[] = [
  { id: 'c1', component: 'Button', category: 'Actions', accessibility: 'aria-busy, focus ring', status: 'Ready' },
  { id: 'c2', component: 'Input', category: 'Forms', accessibility: 'aria-invalid, describedby', status: 'Ready' },
  { id: 'c3', component: 'Select', category: 'Forms', accessibility: 'label association', status: 'Ready' },
  { id: 'c4', component: 'SearchInput', category: 'Forms', accessibility: 'clear button label', status: 'Ready' },
  { id: 'c5', component: 'Card', category: 'Surfaces', accessibility: 'semantic headings', status: 'Ready' },
  { id: 'c6', component: 'Badge', category: 'Feedback', accessibility: 'color + text label', status: 'Ready' },
  { id: 'c7', component: 'Modal', category: 'Overlays', accessibility: 'role=dialog, ESC, scroll lock', status: 'Ready' },
  { id: 'c8', component: 'Dropdown', category: 'Overlays', accessibility: 'role=menu, ESC, outside click', status: 'Ready' },
  { id: 'c9', component: 'Table', category: 'Data', accessibility: 'scope=col headers', status: 'Ready' },
  { id: 'c10', component: 'Pagination', category: 'Navigation', accessibility: 'aria-current=page', status: 'Ready' },
  { id: 'c11', component: 'Tabs', category: 'Navigation', accessibility: 'tablist, arrow keys', status: 'Ready' },
  { id: 'c12', component: 'Toast', category: 'Feedback', accessibility: 'aria-live polite', status: 'Ready' },
  { id: 'c13', component: 'LoadingState', category: 'Feedback', accessibility: 'role=status, sr-only', status: 'Ready' },
  { id: 'c14', component: 'EmptyState', category: 'Feedback', accessibility: 'semantic heading + action', status: 'Ready' },
]

const PAGE_SIZE = 5

const SECTION_LABELS: Record<ShowcaseSection, { title: string; description: string }> = {
  overview: {
    title: 'Design System',
    description:
      'Foundational tokens, typography, color palette, theme switching, and live API connectivity for BookEase.',
  },
  buttons: {
    title: 'Buttons & Badges',
    description: 'Action buttons, loading states, sizes, and semantic status indicators.',
  },
  forms: {
    title: 'Form Controls',
    description: 'Accessible inputs, select menus, search fields, validation states, and hints.',
  },
  feedback: {
    title: 'Overlays & Feedback',
    description: 'Modals, dropdown menus, tabs, toast notifications, loading skeletons, and empty states.',
  },
  data: {
    title: 'Data Display & Grid',
    description: 'Responsive tables, client-side filtering, pagination, and layout grid standards.',
  },
}

const BADGE_VARIANTS: Array<{ variant: BadgeVariant; label: string }> = [
  { variant: 'neutral', label: 'Draft' },
  { variant: 'primary', label: 'Scheduled' },
  { variant: 'secondary', label: 'In Review' },
  { variant: 'success', label: 'Confirmed' },
  { variant: 'warning', label: 'Pending' },
  { variant: 'danger', label: 'Cancelled' },
]

type HealthState =
  | { kind: 'loading' }
  | { kind: 'ready'; data: HealthCheckData }
  | { kind: 'error'; message: string }

export interface DesignSystemPageProps {
  activeSection: ShowcaseSection
  onNavigate: (section: ShowcaseSection) => void
}

export function DesignSystemPage({ activeSection, onNavigate }: DesignSystemPageProps) {
  const { theme } = useTheme()
  const { addToast } = useToast()

  const [health, setHealth] = useState<HealthState>({ kind: 'loading' })
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [currentPage, setCurrentPage] = useState(1)
  const [activeUnderlineTab, setActiveUnderlineTab] = useState('details')
  const [activePillTab, setActivePillTab] = useState('all')
  const [modalOpen, setModalOpen] = useState(false)
  const [buttonLoading, setButtonLoading] = useState(false)

  useEffect(() => {
    let mounted = true
    getApiHealth()
      .then((res) => {
        if (mounted) setHealth({ kind: 'ready', data: res.data })
      })
      .catch((err: unknown) => {
        if (mounted) {
          setHealth({
            kind: 'error',
            message: err instanceof Error ? err.message : 'Unable to reach backend API.',
          })
        }
      })
    return () => {
      mounted = false
    }
  }, [])

  const currentPalette = themeConfig.palettes[theme]
  const swatches = useMemo(
    () => [
      { name: 'Primary', hex: currentPalette.primary, className: 'bg-primary' },
      { name: 'Primary Hover', hex: currentPalette.primaryHover, className: 'bg-primary-hover' },
      { name: 'Secondary', hex: currentPalette.secondary, className: 'bg-secondary' },
      { name: 'Background', hex: currentPalette.background, className: 'bg-background border border-border' },
      { name: 'Surface', hex: currentPalette.surface, className: 'bg-surface border border-border' },
      { name: 'Main Text', hex: currentPalette.mainText, className: 'bg-foreground' },
      { name: 'Secondary Text', hex: currentPalette.secondaryText, className: 'bg-text-secondary' },
      { name: 'Border', hex: currentPalette.border, className: 'bg-border' },
      { name: 'Success', hex: currentPalette.success, className: 'bg-success' },
      { name: 'Warning', hex: currentPalette.warning, className: 'bg-warning' },
      { name: 'Danger', hex: currentPalette.danger, className: 'bg-danger' },
    ],
    [currentPalette],
  )

  const filteredInventory = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    return COMPONENT_INVENTORY.filter((item) => {
      const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
      const matchesQuery =
        !query ||
        item.component.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        item.accessibility.toLowerCase().includes(query)
      return matchesCategory && matchesQuery
    })
  }, [searchTerm, categoryFilter])

  const totalPages = Math.max(1, Math.ceil(filteredInventory.length / PAGE_SIZE))
  const safePage = Math.min(currentPage, totalPages)
  const paginatedRows = filteredInventory.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  )

  const meta = SECTION_LABELS[activeSection]

  const simulateAsyncButton = () => {
    setButtonLoading(true)
    setTimeout(() => {
      setButtonLoading(false)
      addToast({
        variant: 'success',
        title: 'Action completed',
        description: 'Button loading state resolved cleanly.',
      })
    }, 900)
  }

  return (
    <PageContainer>
      <PageHeader
        title={meta.title}
        description={meta.description}
        badge={
          <Badge variant="primary" dot>
            Step 02
          </Badge>
        }
        breadcrumb={
          <Breadcrumb
            items={[
              { label: 'BookEase', onClick: () => onNavigate('overview') },
              { label: 'Design System', onClick: () => onNavigate('overview') },
              { label: meta.title },
            ]}
          />
        }
        actions={
          <>
            <ThemeToggle showLabel />
            <Button
              leftIcon={<Bell className="h-4 w-4" />}
              variant="outline"
              onClick={() =>
                addToast({
                  variant: 'info',
                  title: 'Theme preference saved',
                  description: `Active theme: ${theme}. Stored in localStorage.`,
                })
              }
            >
              Test Toast
            </Button>
            <Button
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => setModalOpen(true)}
            >
              Open Modal
            </Button>
          </>
        }
      />

      {activeSection === 'overview' && (
        <div className="space-y-6">
          {/* Live API Connectivity preserved from Step 01 */}
          <Card>
            <CardHeader className="sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
                  Live System Connectivity
                </CardTitle>
                <CardDescription>
                  Status fetched directly from <code className="font-mono text-xs">/api/v1/health</code>
                </CardDescription>
              </div>
              {health.kind === 'ready' && (
                <Badge variant="success" dot>
                  API Online
                </Badge>
              )}
              {health.kind === 'error' && (
                <Badge variant="warning" dot>
                  API Offline
                </Badge>
              )}
            </CardHeader>
            <CardContent>
              {health.kind === 'loading' && (
                <div className="flex items-center gap-3 text-sm text-text-secondary">
                  <Spinner size="sm" />
                  <span>Checking backend API status...</span>
                </div>
              )}
              {health.kind === 'error' && (
                <p className="text-sm text-text-secondary">
                  Backend API is not currently reachable ({health.message}). The design
                  system works independently in Step 02.
                </p>
              )}
              {health.kind === 'ready' && (
                <Grid cols={3} gap="sm">
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-xs font-medium text-text-secondary">Service</p>
                    <p className="mt-1 text-sm font-semibold text-foreground">
                      {health.data.service}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-xs font-medium text-text-secondary">Environment</p>
                    <p className="mt-1 text-sm font-semibold capitalize text-foreground">
                      {health.data.environment}
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-subtle/60 p-3.5">
                    <p className="text-xs font-medium text-text-secondary">MongoDB</p>
                    <p className="mt-1 text-sm font-semibold capitalize text-foreground">
                      {health.data.database.status}
                    </p>
                  </div>
                </Grid>
              )}
            </CardContent>
          </Card>

          {/* Color Palette */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-4 w-4 text-primary" aria-hidden="true" />
                Color Palette ({theme === 'light' ? 'Light' : 'Dark'} Theme)
              </CardTitle>
              <CardDescription>
                Centralized tokens defined in <code className="font-mono text-xs">src/theme/themeConfig.ts</code> and <code className="font-mono text-xs">src/index.css</code>.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Grid cols={4} gap="sm">
                {swatches.map((swatch) => (
                  <div
                    key={swatch.name}
                    className="flex items-center gap-3 rounded-lg border border-border bg-surface p-2.5"
                  >
                    <div
                      className={`h-10 w-10 shrink-0 rounded-md shadow-xs ${swatch.className}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-foreground">
                        {swatch.name}
                      </p>
                      <p className="font-mono text-[11px] uppercase text-text-secondary">
                        {swatch.hex}
                      </p>
                    </div>
                  </div>
                ))}
              </Grid>
            </CardContent>
          </Card>

          {/* Typography Scale */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" aria-hidden="true" />
                Typography Scale — Inter
              </CardTitle>
              <CardDescription>
                Consistent hierarchy for headings, body copy, labels, and captions.
              </CardDescription>
            </CardHeader>
            <CardContent className="divide-y divide-border">
              <div className="py-3 first:pt-0">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  Display
                </p>
                <p className={themeConfig.typography.display}>
                  Effortless scheduling for modern teams
                </p>
              </div>
              <div className="py-3">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  Heading 1
                </p>
                <h1 className={themeConfig.typography.h1}>
                  Manage appointments with clarity
                </h1>
              </div>
              <div className="py-3">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  Heading 2
                </p>
                <h2 className={themeConfig.typography.h2}>
                  Workspace configuration
                </h2>
              </div>
              <div className="py-3">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  Heading 3
                </p>
                <h3 className={themeConfig.typography.h3}>
                  Notification preferences
                </h3>
              </div>
              <div className="py-3">
                <p className="mb-1 text-[11px] font-medium uppercase tracking-wider text-text-muted">
                  Body &amp; Label
                </p>
                <p className={themeConfig.typography.body}>
                  BookEase uses clean spacing, high contrast, and crisp Inter typography
                  inspired by Linear, Stripe, and Calendly to keep complex scheduling
                  workflows calm and readable.
                </p>
                <p className="mt-2 text-xs text-text-secondary">
                  Caption text — 12px secondary color for hints, timestamps, and metadata.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Quick section navigation cards */}
          <Grid cols={3} gap="md">
            {(
              [
                { id: 'buttons', title: 'Buttons & Badges', desc: 'Variants, sizes, icons, loading states, and status pills.' },
                { id: 'forms', title: 'Form Controls', desc: 'Inputs, select dropdowns, search field, and validation.' },
                { id: 'data', title: 'Data & Layouts', desc: 'Responsive table, pagination, filters, and grid system.' },
              ] as const
            ).map((card) => (
              <Card key={card.id} interactive className="flex flex-col">
                <CardContent className="flex flex-1 flex-col">
                  <h3 className="text-base font-semibold text-foreground">{card.title}</h3>
                  <p className="mt-1.5 flex-1 text-sm text-text-secondary">{card.desc}</p>
                  <div className="mt-4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onNavigate(card.id)}
                    >
                      Explore
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </Grid>
        </div>
      )}

      {activeSection === 'buttons' && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Button Variants</CardTitle>
              <CardDescription>
                Primary, secondary, outline, ghost, and danger actions with consistent focus rings.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary">Primary</Button>
                <Button variant="secondary">Secondary</Button>
                <Button variant="outline">Outline</Button>
                <Button variant="ghost">Ghost</Button>
                <Button variant="danger">Danger</Button>
                <Button variant="primary" disabled>
                  Disabled
                </Button>
              </div>

              <div className="border-t border-border pt-5">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-text-muted">
                  Sizes &amp; Icons
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                    Small
                  </Button>
                  <Button size="md" leftIcon={<Download className="h-4 w-4" />}>
                    Medium
                  </Button>
                  <Button size="lg" rightIcon={<Settings className="h-4 w-4" />}>
                    Large
                  </Button>
                  <Button
                    variant="outline"
                    loading={buttonLoading}
                    onClick={simulateAsyncButton}
                  >
                    {buttonLoading ? 'Saving...' : 'Test Loading'}
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Status Badges</CardTitle>
              <CardDescription>
                Semantic pills with optional indicator dots for clear visual scanning.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="flex flex-wrap items-center gap-2.5">
                {BADGE_VARIANTS.map(({ variant, label }) => (
                  <Badge key={variant} variant={variant} dot>
                    {label}
                  </Badge>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 border-t border-border pt-4">
                {BADGE_VARIANTS.map(({ variant, label }) => (
                  <Badge key={`${variant}-sm`} variant={variant} size="sm">
                    {label}
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeSection === 'forms' && (
        <Grid cols={2} gap="lg">
          <Card>
            <CardHeader>
              <CardTitle>Text Inputs &amp; Search</CardTitle>
              <CardDescription>
                Built-in labels, icons, helper hints, and accessible error alerts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Input
                label="Full name"
                placeholder="Jane Doe"
                leftIcon={<User className="h-4 w-4" />}
                required
              />
              <Input
                label="Email address"
                type="email"
                placeholder="name@company.com"
                leftIcon={<Mail className="h-4 w-4" />}
                hint="Used for notifications and account recovery."
              />
              <Input
                label="Password"
                type="password"
                placeholder="Enter password"
                leftIcon={<Lock className="h-4 w-4" />}
                error="Password must be at least 8 characters."
              />
              <SearchInput
                label="Search field"
                placeholder="Filter components..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onClear={() => setSearchTerm('')}
              />
            </CardContent>
          </Card>

          <Card className="flex flex-col">
            <CardHeader>
              <CardTitle>Select Dropdowns &amp; States</CardTitle>
              <CardDescription>
                Native accessible selects styled to match inputs in light and dark themes.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex-1 space-y-4">
              <Select
                label="Timezone"
                defaultValue="utc"
                options={[
                  { value: 'utc', label: 'UTC (Coordinated Universal Time)' },
                  { value: 'ist', label: 'IST (Asia/Kolkata)' },
                  { value: 'est', label: 'EST (America/New_York)' },
                  { value: 'pst', label: 'PST (America/Los_Angeles)' },
                ]}
              />
              <Select
                label="Role"
                placeholder="Select a role..."
                defaultValue=""
                options={[
                  { value: 'business_owner', label: 'Business Owner' },
                  { value: 'customer', label: 'Customer' },
                  { value: 'platform_admin', label: 'Platform Administrator' },
                ]}
                hint="Maps to BookEase's three platform roles."
              />
              <Select
                label="Disabled field"
                defaultValue="locked"
                disabled
                options={[{ value: 'locked', label: 'Managed by administrator' }]}
              />
              <Input
                label="Read-only preview"
                defaultValue="bookease.app/studio"
                disabled
              />
            </CardContent>
            <CardFooter>
              <Button variant="outline">Reset</Button>
              <Button
                onClick={() =>
                  addToast({
                    variant: 'info',
                    title: 'UI Preview Only',
                    description: 'Form submission will be connected in a later step.',
                  })
                }
              >
                Save Preferences
              </Button>
            </CardFooter>
          </Card>
        </Grid>
      )}

      {activeSection === 'feedback' && (
        <div className="space-y-6">
          <Grid cols={2} gap="lg">
            <Card>
              <CardHeader>
                <CardTitle>Modal &amp; Dropdown Menu</CardTitle>
                <CardDescription>
                  Keyboard-accessible overlays with Escape handling and scroll locking.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3">
                <Button onClick={() => setModalOpen(true)}>Open Modal Dialog</Button>
                <Dropdown
                  align="left"
                  trigger={
                    <Button
                      variant="outline"
                      rightIcon={<MoreHorizontal className="h-4 w-4" />}
                    >
                      Dropdown Menu
                    </Button>
                  }
                  items={[
                    {
                      id: 'duplicate',
                      label: 'Duplicate',
                      icon: <Copy className="h-4 w-4" />,
                      onSelect: () => addToast({ title: 'Duplicate selected', variant: 'info' }),
                    },
                    {
                      id: 'configure',
                      label: 'Configure',
                      icon: <SlidersHorizontal className="h-4 w-4" />,
                      onSelect: () => addToast({ title: 'Configure selected', variant: 'info' }),
                    },
                    {
                      id: 'delete',
                      label: 'Delete item',
                      icon: <Trash2 className="h-4 w-4" />,
                      danger: true,
                      dividerBefore: true,
                      onSelect: () => addToast({ title: 'Delete triggered', variant: 'danger' }),
                    },
                  ]}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Toast Notifications</CardTitle>
                <CardDescription>
                  Non-blocking feedback banners with auto-dismiss and live region support.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex flex-wrap items-center gap-2.5">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    addToast({
                      variant: 'info',
                      title: 'Sync started',
                      description: 'Checking latest configuration.',
                    })
                  }
                >
                  Info
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    addToast({
                      variant: 'success',
                      title: 'Changes saved',
                      description: 'Your preferences were updated.',
                    })
                  }
                >
                  Success
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    addToast({
                      variant: 'warning',
                      title: 'Action required',
                      description: 'Verify your environment variables.',
                    })
                  }
                >
                  Warning
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() =>
                    addToast({
                      variant: 'danger',
                      title: 'Request failed',
                      description: 'Please retry in a moment.',
                    })
                  }
                >
                  Danger
                </Button>
              </CardContent>
            </Card>
          </Grid>

          <Card>
            <CardHeader>
              <CardTitle>Tabs</CardTitle>
              <CardDescription>
                Underline and pill tab variants with full keyboard arrow navigation.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Tabs
                  activeTab={activeUnderlineTab}
                  onChange={setActiveUnderlineTab}
                  items={[
                    { id: 'details', label: 'Details' },
                    { id: 'permissions', label: 'Permissions', badge: 3 },
                    { id: 'activity', label: 'Activity' },
                    { id: 'archived', label: 'Archived', disabled: true },
                  ]}
                />
                <div role="tabpanel" className="pt-4 text-sm text-text-secondary">
                  Selected underline tab:{' '}
                  <span className="font-medium capitalize text-foreground">
                    {activeUnderlineTab}
                  </span>
                </div>
              </div>

              <div className="border-t border-border pt-5">
                <Tabs
                  variant="pill"
                  activeTab={activePillTab}
                  onChange={setActivePillTab}
                  items={[
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'paused', label: 'Paused' },
                  ]}
                />
              </div>
            </CardContent>
          </Card>

          <Grid cols={2} gap="lg">
            <Card>
              <CardHeader>
                <CardTitle>Loading States</CardTitle>
                <CardDescription>Spinners, skeletons, and full-block loaders.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex items-center gap-4">
                  <Spinner size="sm" />
                  <Spinner size="md" />
                  <Spinner size="lg" />
                </div>
                <div className="space-y-2.5">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <LoadingBlock
                  title="Loading workspace data"
                  description="Reusable placeholder for async views."
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Empty State</CardTitle>
                <CardDescription>Clear guidance when a list or view has no records.</CardDescription>
              </CardHeader>
              <CardContent>
                <EmptyState
                  icon={<Inbox className="h-6 w-6" />}
                  title="No items to display"
                  description="This reusable empty state guides users toward their next action when a view is empty."
                  action={
                    <>
                      <Button variant="outline" size="sm">
                        Learn More
                      </Button>
                      <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
                        Create Item
                      </Button>
                    </>
                  }
                />
              </CardContent>
            </Card>
          </Grid>
        </div>
      )}

      {activeSection === 'data' && (
        <div className="space-y-6">
          <Card>
            <CardHeader className="gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Table2 className="h-4 w-4 text-primary" aria-hidden="true" />
                  Component Inventory
                </CardTitle>
                <CardDescription>
                  Interactive specimen demonstrating Table, SearchInput, Select, Badge, Dropdown, and Pagination.
                </CardDescription>
              </div>
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <SearchInput
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setCurrentPage(1)
                  }}
                  onClear={() => {
                    setSearchTerm('')
                    setCurrentPage(1)
                  }}
                  placeholder="Search components..."
                  wrapperClassName="sm:w-56"
                />
                <Select
                  value={categoryFilter}
                  onChange={(e) => {
                    setCategoryFilter(e.target.value)
                    setCurrentPage(1)
                  }}
                  wrapperClassName="sm:w-40"
                  aria-label="Filter by category"
                  options={[
                    { value: 'all', label: 'All categories' },
                    { value: 'Actions', label: 'Actions' },
                    { value: 'Forms', label: 'Forms' },
                    { value: 'Surfaces', label: 'Surfaces' },
                    { value: 'Feedback', label: 'Feedback' },
                    { value: 'Overlays', label: 'Overlays' },
                    { value: 'Data', label: 'Data' },
                    { value: 'Navigation', label: 'Navigation' },
                  ]}
                />
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {paginatedRows.length === 0 ? (
                <EmptyState
                  icon={<Inbox className="h-6 w-6" />}
                  title="No matching components"
                  description="Try clearing your search or choosing a different category filter."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSearchTerm('')
                        setCategoryFilter('all')
                        setCurrentPage(1)
                      }}
                    >
                      Clear Filters
                    </Button>
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Component</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Accessibility</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedRows.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell className="font-medium text-foreground">
                          {row.component}
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {row.category}
                        </TableCell>
                        <TableCell className="text-text-secondary">
                          {row.accessibility}
                        </TableCell>
                        <TableCell>
                          <Badge variant="success" size="sm" dot>
                            {row.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Dropdown
                            label={`Actions for ${row.component}`}
                            trigger={
                              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-text-secondary hover:bg-surface-subtle hover:text-foreground">
                                <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
                              </span>
                            }
                            items={[
                              {
                                id: 'copy',
                                label: 'Copy import name',
                                icon: <Copy className="h-4 w-4" />,
                                onSelect: () => {
                                  void navigator.clipboard?.writeText(row.component)
                                  addToast({
                                    variant: 'success',
                                    title: `Copied "${row.component}"`,
                                  })
                                },
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={filteredInventory.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Responsive Grid System</CardTitle>
              <CardDescription>
                Adapts automatically across mobile, tablet, laptop, and desktop viewports.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Grid cols={4} gap="sm">
                {[1, 2, 3, 4].map((num) => (
                  <div
                    key={num}
                    className="rounded-lg border border-dashed border-border-strong bg-surface-subtle/60 px-4 py-6 text-center text-xs font-medium text-text-secondary"
                  >
                    Column {num}
                  </div>
                ))}
              </Grid>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Modal preview */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Reusable Modal Dialog"
        description="Supports Escape key, backdrop click, body scroll lock, and flexible footer actions."
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                setModalOpen(false)
                addToast({
                  variant: 'success',
                  title: 'Modal confirmed',
                  description: 'Dialog closed cleanly.',
                })
              }}
            >
              Confirm
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Input
            label="Specimen label"
            placeholder="Enter a title..."
            hint="No backend request is sent in Step 02."
          />
          <Select
            label="Display priority"
            defaultValue="normal"
            options={[
              { value: 'low', label: 'Low' },
              { value: 'normal', label: 'Normal' },
              { value: 'high', label: 'High' },
            ]}
          />
        </div>
      </Modal>
    </PageContainer>
  )
}
