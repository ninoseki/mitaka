import type { Searcher } from '~/types'

import {
  AbuseIPDB,
  AnyRun,
  ArchiveOrg,
  BlockChain,
  BlockCypher,
  BreachHouse,
  Censys,
  CheckPhish,
  Coalition,
  Crtsh,
  DNSCoffee,
  DNSlytics,
  DomainTools,
  EmailRep,
  ExploitDatabase,
  GoogleSafeBrowsing,
  GreyNoise,
  HaveIBeenRansomed,
  Host,
  HurricaneElectric,
  HybridAnalysis,
  InQuest,
  Intezer,
  IPinfo,
  JoeSandbox,
  Maltiverse,
  MalwareBazaar,
  MITRE,
  NVD,
  OCCRP,
  OpenTIP,
  OTX,
  Pulsedive,
  Radar,
  Robtex,
  SecurityTrails,
  Shodan,
  Sploitus,
  SpyOnWeb,
  Talos,
  ThreatBook,
  ThreatConnect,
  TIP,
  Triage,
  URLhaus,
  URLScan,
  URLVoid,
  ViewDNS,
  VirusTotal,
  VMRay,
  Vulmon,
  WebCheck,
  XForceExchange,
  ZoomEye,
} from './index'

export { AbuseIPDB } from './abuseipdb'
export { All } from './all'
export { AnyRun } from './anyrun'
export { ArchiveOrg } from './archiveorg'
export { BlockChain } from './blockchain'
export { BlockCypher } from './blockcypher'
export { Censys } from './censys'
export { CheckPhish } from './checkphish'
export { Coalition } from './coalition'
export { Crtsh } from './crtsh'
export { CVE as MITRE } from './cve'
export { BreachHouse, HaveIBeenRansomed } from './darkeye'
export { DNSCoffee } from './dnsCoffee'
export { DNSlytics } from './dnslytics'
export { DomainTools } from './domaintools'
export { EmailRep } from './emailrep'
export { ExploitDatabase } from './exploitdatabase'
export { GoogleSafeBrowsing } from './googlesafebrowsing'
export { GreyNoise } from './greynoise'
export { Host } from './host'
export { HurricaneElectric } from './hurricaneelectric'
export { HybridAnalysis } from './hybridanalysis'
export { InQuest } from './inquest'
export { Intezer } from './intezer'
export { IPinfo } from './ipinfo'
export { JoeSandbox } from './joesandbox'
export { Maltiverse } from './maltiverse'
export { MalwareBazaar } from './malwarebazaar'
export { NVD } from './nvd'
export { OCCRP } from './occrp'
export { OpenTIP } from './opentip'
export { OTX } from './otx'
export { Pulsedive } from './pulsedive'
export { Radar } from './radar'
export { Robtex } from './robtex'
export { SecurityTrails } from './securitytrails'
export { Shodan } from './shodan'
export { Sploitus } from './sploitus'
export { SpyOnWeb } from './spyonweb'
export { Talos } from './talos'
export { ThreatBook } from './threatbook'
export { ThreatConnect } from './threatconnect'
export { TIP } from './tip'
export { Triage } from './triage'
export { URLhaus } from './urlhaus'
export { URLScan } from './urlscan'
export { URLVoid } from './urlvoid'
export { ViewDNS } from './viewdns'
export { VirusTotal } from './virustotal'
export { VMRay } from './vmray'
export { Vulmon } from './vulmon'
export { WebCheck } from './webcheck'
export { XForceExchange } from './xforceExchange'
export { ZoomEye } from './zoomeye'

export const Searchers: Searcher[] = [
  new AbuseIPDB(),
  new AnyRun(),
  new ArchiveOrg(),
  new BlockChain(),
  new BlockCypher(),
  new BreachHouse(),
  new Censys(),
  new CheckPhish(),
  new Coalition(),
  new Crtsh(),
  new DNSCoffee(),
  new DNSlytics(),
  new DomainTools(),
  new EmailRep(),
  new ExploitDatabase(),
  new GoogleSafeBrowsing(),
  new GreyNoise(),
  new HaveIBeenRansomed(),
  new Host(),
  new HurricaneElectric(),
  new HybridAnalysis(),
  new InQuest(),
  new Intezer(),
  new IPinfo(),
  new JoeSandbox(),
  new Maltiverse(),
  new MalwareBazaar(),
  new MITRE(),
  new NVD(),
  new OCCRP(),
  new OpenTIP(),
  new OTX(),
  new Pulsedive(),
  new Radar(),
  new Robtex(),
  new SecurityTrails(),
  new Shodan(),
  new Sploitus(),
  new SpyOnWeb(),
  new Talos(),
  new ThreatBook(),
  new ThreatConnect(),
  new TIP(),
  new Triage(),
  new URLhaus(),
  new URLScan(),
  new URLVoid(),
  new ViewDNS(),
  new VirusTotal(),
  new VMRay(),
  new Vulmon(),
  new WebCheck(),
  new XForceExchange(),
  new ZoomEye(),
]
