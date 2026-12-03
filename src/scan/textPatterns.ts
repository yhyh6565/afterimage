import type { EchoKind, RiskLevel } from '../types/scan'

export interface TextFinding {
  kind: EchoKind
  label: string
  detail: string
  risk: RiskLevel
  start: number
  end: number
}

const RULES: Array<{
  kind: EchoKind
  label: string
  detail: string
  risk: RiskLevel
  pattern: RegExp
}> = [
  {
    kind: 'email',
    label: 'Email address',
    detail: 'An email can identify or contact someone.',
    risk: 'high',
    pattern: /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi,
  },
  {
    kind: 'phone',
    label: 'Phone number',
    detail: 'A phone number can identify or contact someone.',
    risk: 'high',
    pattern: /(?<!\d)(?:\+?\d{1,3}[\s.-])?(?:\(?\d{2,4}\)?[\s.-])\d{3,4}[\s.-]\d{4}(?!\d)/g,
  },
  {
    kind: 'location',
    label: 'Coordinates',
    detail: 'Coordinates can reveal an exact place.',
    risk: 'high',
    pattern: /(?<!\d)(?:-?(?:[1-8]?\d(?:\.\d+)?|90(?:\.0+)?))\s*[,/]\s*(?:-?(?:1[0-7]\d(?:\.\d+)?|(?:[1-9]?\d)(?:\.\d+)?|180(?:\.0+)?))(?!\d)/g,
  },
  {
    kind: 'secret',
    label: 'Secret-like text',
    detail: 'This text looks like a private key or access token.',
    risk: 'high',
    pattern: /\b(?:sk-[A-Za-z0-9_-]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[A-Z0-9]{16}|(?:api[_-]?key|token|secret)\s*[:=]\s*[A-Za-z0-9_./+-]{12,})\b/gi,
  },
]

export function detectSensitiveText(text: string): TextFinding[] {
  const findings: TextFinding[] = []

  for (const rule of RULES) {
    rule.pattern.lastIndex = 0
    for (const match of text.matchAll(rule.pattern)) {
      const start = match.index ?? 0
      findings.push({
        kind: rule.kind,
        label: rule.label,
        detail: rule.detail,
        risk: rule.risk,
        start,
        end: start + match[0].length,
      })
    }
  }

  return findings.sort((a, b) => a.start - b.start || a.end - b.end || a.kind.localeCompare(b.kind))
}
