// The catalog facts a provider page at /earners/<slug>/ shows, read from one
// service YAML of GeiserX/CashPilot (services/<category>/<slug>.yml). Pure:
// no network, no page code. fetch.ts calls toEarnerDetail for every service,
// so the facts come from the catalog at build time and cannot drift.

export type Verdict = "good" | "fair" | "poor" | "unknown";

export interface EnvVar {
  key: string;
  label: string;
  required: boolean;
  secret: boolean;
  description: string | null;
  default: string | null;
}

export interface Evidence {
  text: string;
  criterion: string;
  kind: string;
  source: string;
  checkedOn: string | null;
}

export interface Incident {
  date: string;
  title: string;
  sourceUrl: string;
  summary: string;
}

export interface Disclosure {
  sells: string | null;
  thirdPartyTraffic: string | null;
  dataCollected: string | null;
  ispRisk: string | null;
  accountRules: string | null;
}

export interface EarnerDetail {
  description: string;
  /** The Docker Hub image as the catalog pins it, digest included, or null. */
  image: string | null;
  /** False when a third party, not the provider or CashPilot, maintains the image. */
  imageOfficial: boolean;
  /** The CPU families the image is published for (linux/amd64, linux/arm64, ...). */
  imagePlatforms: string[];
  env: EnvVar[];
  ports: string[];
  volumes: string[];
  command: string | null;
  entrypoint: string[] | null;
  networkMode: string | null;
  capAdd: string[];
  devices: string[];
  /** The service needs a GPU passed in (docker.gpu). */
  gpuVendor: string | null;
  setup: string | null;
  /** False when there is no account to sign up for (a permissionless node). */
  account: boolean;
  /** Whether the provider runs a referral programme: true, false, or null (not checked). */
  program: boolean | null;
  devicesPerAccount: number | null;
  containerProhibited: boolean;
  proxyProhibited: boolean;
  proxyRisk: boolean;
  hostingNote: string | null;
  minBandwidth: string | null;
  minStorage: string | null;
  payFrequency: string | null;
  payoutUnverified: boolean;
  miningDevFee: number | null;
  miningDevFeeSource: string | null;
  disclosure: Disclosure | null;
  incidents: Incident[];
  rating: {
    reviewedOn: string | null;
    verdicts: Record<string, Verdict>;
    notes: Record<string, string>;
    cons: Evidence[];
    pros: Evidence[];
  } | null;
  /** The collector type the catalog names (api, scrape, auto, manual), or null. */
  collectorType: string | null;
  /**
   * The docker block is plain enough to write out as a compose file by hand:
   * no entrypoint wrapper, GPU grant, generated seed, published UI port, port
   * range or device link that only CashPilot's worker fills in. False means
   * the page links the guide instead of showing a compose file that would not
   * work as written.
   */
  handCompose: boolean;
}

const str = (v: unknown): string | null => (typeof v === "string" && v.trim() ? v.trim() : null);
const num = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const strs = (v: unknown): string[] => (Array.isArray(v) ? v.map(String).filter((s) => s.trim()) : []);
const VERDICTS = new Set(["good", "fair", "poor", "unknown"]);

function evidence(list: unknown): Evidence[] {
  if (!Array.isArray(list)) return [];
  return list
    .filter((e) => e && typeof e === "object" && str(e.text) && str(e.source))
    .map((e: any) => ({
      text: str(e.text)!,
      criterion: String(e.criterion ?? ""),
      kind: String(e.kind ?? ""),
      source: str(e.source)!,
      checkedOn: str(e.checked_on),
    }));
}

export function toEarnerDetail(d: any): EarnerDetail {
  const docker = d.docker ?? {};
  const req = d.requirements ?? {};
  const pay = d.payment ?? {};
  const mining = d.mining ?? {};
  const disc = d.disclosure;
  const rating = d.rating;
  return {
    description: str(d.description) ?? "",
    image: str(docker.image),
    imageOfficial: docker.official !== false,
    imagePlatforms: strs(docker.platforms),
    env: Array.isArray(docker.env)
      ? docker.env
          .filter((e: any) => e && str(e.key))
          .map((e: any) => ({
            key: String(e.key),
            label: str(e.label) ?? String(e.key),
            required: e.required === true,
            secret: e.secret === true,
            description: str(e.description),
            default: e.default == null || e.default === "" ? null : String(e.default),
          }))
      : [],
    ports: strs(docker.ports),
    volumes: strs(docker.volumes),
    command: str(docker.command),
    entrypoint: Array.isArray(docker.entrypoint) ? docker.entrypoint.map(String) : null,
    networkMode: str(docker.network_mode),
    capAdd: strs(docker.cap_add),
    devices: strs(docker.devices),
    gpuVendor: str(docker.gpu?.vendor),
    setup: str(docker.setup),
    account: d.referral?.account !== false,
    program: typeof d.referral?.program === "boolean" ? d.referral.program : null,
    devicesPerAccount: num(req.devices_per_account),
    containerProhibited: req.container_prohibited === true,
    proxyProhibited: Boolean(req.proxy_prohibited),
    proxyRisk: Boolean(req.proxy_risk),
    hostingNote: str(req.hosting_note),
    minBandwidth: str(req.min_bandwidth),
    minStorage: str(req.min_storage),
    payFrequency: str(pay.frequency),
    payoutUnverified: d.payout_unverified === true,
    miningDevFee: num(mining.dev_fee_percent),
    miningDevFeeSource: str(mining.dev_fee_source),
    disclosure:
      disc && typeof disc === "object"
        ? {
            sells: str(disc.sells),
            thirdPartyTraffic: str(disc.third_party_traffic),
            dataCollected: str(disc.data_collected),
            ispRisk: str(disc.isp_risk),
            accountRules: str(disc.account_rules),
          }
        : null,
    incidents: Array.isArray(d.incidents)
      ? d.incidents
          .filter((i: any) => i && str(i.title) && str(i.summary) && str(i.source_url))
          .map((i: any) => ({ date: String(i.date ?? ""), title: str(i.title)!, sourceUrl: str(i.source_url)!, summary: str(i.summary)! }))
          .sort((a: Incident, b: Incident) => b.date.localeCompare(a.date))
      : [],
    rating:
      rating && typeof rating === "object"
        ? {
            reviewedOn: str(rating.reviewed_on),
            verdicts: Object.fromEntries(
              Object.entries(rating.verdicts ?? {}).filter(([, v]) => VERDICTS.has(String(v))) as [string, Verdict][],
            ),
            notes: Object.fromEntries(Object.entries(rating.notes ?? {}).filter(([, v]) => str(v)).map(([k, v]) => [k, str(v)!])),
            cons: evidence(rating.cons),
            pros: evidence(rating.pros),
          }
        : null,
    collectorType: str(d.collector?.type),
    handCompose:
      Boolean(str(docker.image)) &&
      !docker.entrypoint &&
      !docker.gpu &&
      !docker.notes &&
      !docker.ui_port &&
      !docker.udp_port_range &&
      !d.device_link &&
      !(Array.isArray(docker.env) && docker.env.some((e: any) => e?.seed_file)),
  };
}
