from pathlib import Path
s = Path('src/components/SummaryView.jsx').read_text(encoding='utf-8')
old = "import { ArrowLeft, Check, ChevronLeft, ChevronRight, Share2 } from 'lucide-react'"
new = "import { ArrowLeft, Check, ChevronLeft, ChevronRight, Copy, Share2 } from 'lucide-react'"
if old in s: s=s.replace(old,new)
old2 = """import {
  formatKg,
  formatPeriodLabel,
  getComparisonLabel,
  getPeriodBestDay,
  getPeriodSets,
  getPeriodSessions,
  getPeriodTitle,
  getPeriodTonnage,
  getPreviousPeriodTonnage,
  getStreak,
  getStrengthComparison,
} from '../lib/atlasData'"""
new2 = """import {
  buildShareReport,
  formatKg,
  formatPeriodLabel,
  getComparisonLabel,
  getPeriodBestDay,
  getPeriodSets,
  getPeriodSessions,
  getPeriodTitle,
  getPeriodTonnage,
  getPreviousPeriodTonnage,
  getStreak,
  getStrengthComparison,
} from '../lib/atlasData'"""
if old2 in s: s=s.replace(old2,new2)
Path('src/components/SummaryView.jsx').write_text(s, encoding='utf-8')
print('ok', "buildShareReport" in s)
