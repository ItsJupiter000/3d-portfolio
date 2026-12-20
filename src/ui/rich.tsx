import { Fragment, type ReactNode } from 'react';
import { allSkills } from '../data/derived';
import { allPlaces } from '../data/resume';

/** Tech words worth highlighting: every skill plus a few common terms. */
const TECH = [...new Set([
  ...allSkills.flatMap((s) => s.split(/\s*[/(),]\s*/)),
  ...allPlaces.flatMap((p) => p.skills),
  'Next.js', 'PostgreSQL', 'Hasura', 'GraphQL', 'Keycloak', 'RBAC', 'Docker', 'Kubernetes', 'Helm', 'ArgoCD', 'Argo Rollouts', 'GitHub Actions',
  'GitLab', 'CI/CD', 'SonarQube', 'Airflow', 'Superset', 'Kibana', 'Odoo', '.NET', 'ASP.NET Core MVC', 'Web APIs', 'microservices', 'AWS S3',
  'presigned', 'Node.js', 'Express.js', 'TypeScript', 'Python', 'NGINX', 'HPA', 'Prometheus', 'Grafana', 'ELK', 'JUnit', 'NUnit', 'ETL',
  'Google Calendar API', 'REST APIs', 'Indian Navy', 'INS Angre',
].map((s) => s.trim()).filter((s) => s.length > 1))].sort((a, b) => b.length - a.length);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const RE = new RegExp(
  `(${TECH.map(esc).join('|')})|((?:[−-]|\\+)?\\d[\\d,.]*\\s?(?:\\+|%|x|×|k|K)?(?:\\s?(?:→|->|to)\\s?\\d[\\d,.]*\\s?%?)?(?:\\s?(?:properties|users|stages|stage|%|ms|seconds|hours|days|months|years|CGPA))?)`,
  'g',
);

/** Renders plain text with numbers and tech names in bold colour. */
export function rich(text: string): ReactNode {
  const out: ReactNode[] = [];
  let last = 0, k = 0;
  for (const m of text.matchAll(RE)) {
    const i = m.index ?? 0;
    // skip matches glued inside other words (e.g. "L1" in "L1–L3" is fine, "node" in "nodes" is not)
    const before = text[i - 1], after = text[i + m[0].length];
    if (m[1] && ((before && /\w/.test(before)) || (after && /[a-z]/i.test(after)))) continue;
    if (m[2] && !/\d/.test(m[2])) continue;
    if (i > last) out.push(<Fragment key={k++}>{text.slice(last, i)}</Fragment>);
    out.push(<b key={k++} className={m[1] ? 'hl-tech' : 'hl-num'}>{m[0]}</b>);
    last = i + m[0].length;
  }
  if (last < text.length) out.push(<Fragment key={k++}>{text.slice(last)}</Fragment>);
  return out;
}
