import {
  BookOpen,
  Bot,
  Brain,
  Bug,
  Code2,
  Database,
  FileText,
  FlaskConical,
  Folder,
  FolderOpen,
  Globe,
  History,
  LayoutDashboard,
  Library,
  Monitor,
  Network,
  Palette,
  Plug,
  PlusCircle,
  Rocket,
  Settings,
  Shield,
  SquareTerminal,
  Workflow,
  type LucideIcon,
} from 'lucide-react'

export interface TabDef {
  id: string
  label: string
  path: string
  icon: LucideIcon
}

export const tabs: TabDef[] = [
  { id: 'dashboard', label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { id: 'new-project', label: 'New Project', path: '/projects/new', icon: PlusCircle },
  { id: 'my-projects', label: 'My Projects', path: '/projects', icon: FolderOpen },
  { id: 'ai-architect', label: 'AI Architect', path: '/architect', icon: Brain },
  { id: 'requirements', label: 'Requirements', path: '/requirements', icon: FileText },
  { id: 'system-architecture', label: 'System Architecture', path: '/architecture', icon: Network },
  { id: 'ui-ux-designer', label: 'UI/UX Designer', path: '/designer', icon: Palette },
  { id: 'code-studio', label: 'Code Studio', path: '/code', icon: Code2 },
  { id: 'file-explorer', label: 'File Explorer', path: '/files', icon: Folder },
  { id: 'database-studio', label: 'Database Studio', path: '/database', icon: Database },
  { id: 'api-center', label: 'API Center', path: '/api-center', icon: Globe },
  { id: 'terminal', label: 'Terminal', path: '/terminal', icon: SquareTerminal },
  { id: 'live-preview', label: 'Live Preview', path: '/preview', icon: Monitor },
  { id: 'testing-center', label: 'Testing Center', path: '/testing', icon: FlaskConical },
  { id: 'debug-center', label: 'Debug Center', path: '/debug', icon: Bug },
  { id: 'security-center', label: 'Security Center', path: '/security', icon: Shield },
  { id: 'deployment', label: 'Deployment', path: '/deployment', icon: Rocket },
  { id: 'documentation', label: 'Documentation', path: '/docs', icon: BookOpen },
  { id: 'ai-agents', label: 'AI Agents', path: '/agents', icon: Bot },
  { id: 'workflow-automation', label: 'Workflow Automation', path: '/workflows', icon: Workflow },
  { id: 'project-history', label: 'Project History', path: '/history', icon: History },
  { id: 'knowledge-base', label: 'Knowledge Base', path: '/knowledge', icon: Library },
  { id: 'integrations', label: 'Integrations', path: '/integrations', icon: Plug },
  { id: 'settings', label: 'Settings', path: '/settings', icon: Settings },
]
