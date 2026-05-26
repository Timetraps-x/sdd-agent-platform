import { createHash } from 'node:crypto';

const TASK_CONTRACT_METADATA_KEYS = [
  'id',
  'wave',
  'depends_on',
  'acceptance_refs',
  'plan_refs',
  'affected_files',
  'change_surface',
  'implementation_wave',
  'validation_batch',
  'validation_timing',
  'requires_verify_before_next',
  'validation',
  'risk',
  'required_artifacts',
  'allowed_agents',
  'verification_availability',
  'autonomy',
  'validation_wave',
  'review_gate'
];

const TASK_CONTRACT_SECTION_TITLES = [
  'Boundary',
  'Acceptance',
  'Definition of Done',
  'Evidence Expectations'
];

const TOP_LEVEL_CONTRACT_SECTION_TITLES = [
  'Delivery Map',
  'Wave Plan',
  'Implementation Waves',
  'Validation Waves',
  'Review Gate',
  'Review Gates',
  'Review Gate Declarations',
  'Phase Gate Checkpoint'
];

export function hashDocumentContent(raw: string): string {
  return sha256(raw.replace(/\r\n/g, '\n'));
}

export function hashSemanticDocument(raw: string | null): string | null {
  return raw === null ? null : sha256(normalizeSemanticMarkdown(raw));
}

export function hashTasksContract(raw: string | null): string | null {
  if (raw === null) {
    return null;
  }
  return sha256(stableJson({
    tasks: parseTaskContracts(raw),
    declarations: TOP_LEVEL_CONTRACT_SECTION_TITLES.map((title) => [title, normalizeSectionText(sectionText(raw, title))]).filter(([, value]) => value !== null)
  }));
}

export function documentHashMatches(expected: string, actual: string): boolean {
  return expected.replace(/^sha256:/, '') === actual;
}

function parseTaskContracts(raw: string): unknown[] {
  const fencedBlocks = Array.from(raw.matchAll(/^\s*```sdd-task\s*\r?\n([\s\S]*?)\r?^\s*```\s*$/gm));
  return fencedBlocks.map((blockMatch, index) => {
    const block = blockMatch[1] ?? '';
    const blockStart = blockMatch.index ?? 0;
    const blockEnd = blockStart + blockMatch[0].length;
    const nextBlockStart = fencedBlocks[index + 1]?.index ?? raw.length;
    const section = raw.slice(blockEnd, nextTaskStart(raw, blockEnd, nextBlockStart));
    const metadata = parseSimpleYamlBlock(block);
    const heading = nearestTaskHeading(raw.slice(0, blockStart));
    const id = scalarValue(metadata.id) ?? heading?.id ?? null;
    return {
      id,
      title: heading?.title ?? null,
      metadata: Object.fromEntries(TASK_CONTRACT_METADATA_KEYS.map((key) => [key, normalizedMetadataValue(metadata[key])])),
      sections: Object.fromEntries(TASK_CONTRACT_SECTION_TITLES.map((title) => [title, normalizeSectionText(sectionText(section, title))]))
    };
  }).sort((left, right) => String((left as { id: string | null }).id ?? '').localeCompare(String((right as { id: string | null }).id ?? '')));
}

function normalizeSemanticMarkdown(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((line) => !/^\s*(created_at|updated_at|generatedAt|generated_at|run_id):/i.test(line))
    .map((line) => line.trim())
    .filter(Boolean)
    .join('\n');
}

function normalizeSectionText(value: string | null): string | null {
  if (!value) {
    return null;
  }
  return value.replace(/\r\n/g, '\n').split('\n').map((line) => line.trim()).filter((line) => line && !/^<!--.*-->$/.test(line)).join('\n');
}

function sectionText(raw: string, title: string): string | null {
  const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const sectionPattern = `^\\s*#{2,4}\\s+${escaped}\\s*$([\\s\\S]*?)(?=^\\s*#{2,4}\\s+|$(?![\\s\\S]))`;
  const match = raw.match(new RegExp(sectionPattern, 'im'));
  const text = match?.[1]?.trim() ?? '';
  return text.length > 0 ? text : null;
}

function parseSimpleYamlBlock(raw: string): Record<string, string | string[]> {
  const result: Record<string, string | string[]> = {};
  const lines = raw.split(/\r?\n/);
  let currentListKey: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }
    if (currentListKey && /^-\s+/.test(trimmed)) {
      const current = result[currentListKey];
      const items = Array.isArray(current) ? current : [];
      items.push(unquoteSimpleYamlValue(trimmed.slice(2).trim()));
      result[currentListKey] = items;
      continue;
    }

    const scalarMatch = trimmed.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
    if (!scalarMatch) {
      currentListKey = null;
      continue;
    }
    const key = scalarMatch[1];
    const value = scalarMatch[2].trim();
    if (value === '') {
      result[key] = [];
      currentListKey = key;
    } else if (value === '[]') {
      result[key] = [];
      currentListKey = null;
    } else if (value.startsWith('[') && value.endsWith(']')) {
      result[key] = value.slice(1, -1).split(',').map((item) => unquoteSimpleYamlValue(item.trim())).filter(Boolean);
      currentListKey = null;
    } else {
      result[key] = unquoteSimpleYamlValue(value);
      currentListKey = null;
    }
  }

  return result;
}

function normalizedMetadataValue(value: string | string[] | undefined): string | string[] | null {
  if (Array.isArray(value)) {
    return [...value].filter(Boolean).sort();
  }
  return value && value !== '[]' ? value : null;
}

function scalarValue(value: string | string[] | undefined): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function unquoteSimpleYamlValue(value: string): string {
  if (value.length >= 2) {
    const first = value[0];
    const last = value[value.length - 1];
    if ((first === '"' && last === '"') || (first === "'" && last === "'")) {
      return value.slice(1, -1);
    }
  }
  return value;
}

function nearestTaskHeading(prefix: string): { raw: string; id: string | null; title: string | null } | null {
  const matches = Array.from(prefix.matchAll(/^\s*###\s+(.+)$/gm));
  const last = matches.at(-1);
  if (!last) {
    return null;
  }
  const raw = last[1].trim();
  const parsed = raw.match(/^([^:：\s]+)\s*[:：]\s*(.+)$/);
  return {
    raw,
    id: parsed?.[1]?.trim() ?? null,
    title: parsed?.[2]?.trim() ?? raw
  };
}

function nextTaskStart(raw: string, offset: number, limit = raw.length): number {
  const next = raw.slice(offset, limit).search(/^\s*###\s+/m);
  return next < 0 ? limit : offset + next;
}

function stableJson(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableJson).join(',')}]`;
  }
  if (value && typeof value === 'object') {
    return `{${Object.entries(value as Record<string, unknown>).sort(([left], [right]) => left.localeCompare(right)).map(([key, item]) => `${JSON.stringify(key)}:${stableJson(item)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

function sha256(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}
