import {
  siApacheairflow, siApachecouchdb, siApachesuperset, siArgo, siDocker, siDotnet, siElasticstack, siExpress, siGit, siGithubactions,
  siGitlab, siGooglecalendar, siGrafana, siGraphql, siHasura, siHelm, siJavascript, siJunit5, siKeycloak, siKibana, siKubernetes,
  siMongodb, siMysql, siNextdotjs, siNginx, siNodedotjs, siOdoo, siOpenapiinitiative, siPostgresql, siPrometheus, siPython,
  siSonarqubeserver, siTypescript, type SimpleIcon,
} from 'simple-icons';

/** Brand logos (Simple Icons, CC0) for the skills, matched by name. */
const BRANDS: [RegExp, SimpleIcon][] = [
  [/typescript/i, siTypescript], [/javascript/i, siJavascript], [/python/i, siPython], [/next\.?js/i, siNextdotjs],
  [/node/i, siNodedotjs], [/express/i, siExpress], [/\.net|asp\.net/i, siDotnet], [/postgres/i, siPostgresql],
  [/mysql/i, siMysql], [/mongo/i, siMongodb], [/couch/i, siApachecouchdb], [/docker/i, siDocker], [/kubernetes/i, siKubernetes],
  [/helm/i, siHelm], [/argo/i, siArgo], [/gitlab/i, siGitlab], [/github actions/i, siGithubactions], [/prometheus/i, siPrometheus],
  [/grafana/i, siGrafana], [/elk|elastic/i, siElasticstack], [/kibana/i, siKibana], [/hasura/i, siHasura], [/graphql/i, siGraphql],
  [/keycloak/i, siKeycloak], [/airflow/i, siApacheairflow], [/superset/i, siApachesuperset], [/sonar/i, siSonarqubeserver],
  [/odoo/i, siOdoo], [/junit/i, siJunit5], [/google calendar/i, siGooglecalendar], [/nginx/i, siNginx], [/rest api|web api/i, siOpenapiinitiative],
  [/^git$/i, siGit],
];
/** Simple glyphs for skills without a brand logo. */
const GLYPHS: [RegExp, string][] = [
  [/aws|s3|ec2|cloud/i, '☁️'], [/sql|dbms|database/i, '🗄️'], [/data structures|algorithm/i, '🧮'], [/oop/i, '🧩'],
  [/operating/i, '💻'], [/network/i, '🌐'], [/ai|ml/i, '🤖'], [/performance/i, '⚡'], [/microservice/i, '🧱'],
  [/nunit|test/i, '🧪'], [/backend|api/i, '🔌'],
];

function readable(hex: string) {
  const n = parseInt(hex, 16);
  const l = (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
  return l < 0.28 ? '#f1f5f9' : `#${hex}`;
}

export function SkillIcon({ name, size = 18 }: { name: string; size?: number }) {
  const brand = BRANDS.find(([re]) => re.test(name))?.[1];
  if (brand) {
    return (
      <svg className="sk-ico" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        <path d={brand.path} fill={readable(brand.hex)} />
      </svg>
    );
  }
  const g = GLYPHS.find(([re]) => re.test(name))?.[1] ?? '◆';
  return <span className="sk-ico glyph" style={{ fontSize: size * 0.85, width: size, height: size }} aria-hidden="true">{g}</span>;
}

/** A skill chip with its logo. */
export function SkillChip({ name, onClick, title, delay }: { name: string; onClick?: () => void; title?: string; delay?: number }) {
  const body = <><SkillIcon name={name} />{name}</>;
  const style = delay !== undefined ? { animationDelay: `${delay}ms` } : undefined;
  return onClick
    ? <button className="sk used" onClick={onClick} title={title} style={style}>{body}<i>✈</i></button>
    : <span className="sk" style={style} title={title}>{body}</span>;
}
