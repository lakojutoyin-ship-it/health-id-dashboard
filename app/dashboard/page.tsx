"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";

/* ========== Palette (no white text) ========== */
const BRAND = {
  navy: "#39559e",
  blue: "#2a5bd7",
  green: "#198754",
  red: "#d63333",
  burgundy: "#800020",
  burgundySoft: "#80002022",
  accent: "#e1395f",
  bgLight: "linear-gradient(180deg, #d9ecff 0%, #f6faff 50%, #ffffff 100%)",
  cardLight: "linear-gradient(180deg, #ffffff 0%, #f7fbff 100%)",
  bgDark: "#0c1222",
  cardDark: "#0f162a",
  sidebarText: "#f5d7e3",
  btnBg: "#eaf1ff",
  toastBg: "#eaf1ff",
};

/* ========== Fake Patient Data (SCD) ========== */
const BASE = {
  name: "Jane Doe",
  id: "TY001TY",
  medicalCondition: "HbSS",
  genotype: "SS",
  bloodType: "O+",
  stablePCV: 28,
  lastPCV: 22,
  lastPCVDate: "2025-08-27",
  emergency: "+234 801 234 5678 (Mother)",
  allergy: "Chloroquine",
  specialNeeds: "Avoid dehydration; rapid analgesia during VOC; alert hematology.",
  conditions: ["HbSS (Sickle Cell Disease)", "Avascular Necrosis (hip)"],
  plan: [
    "Hydroxyurea 500mg OD",
    "Folic Acid 5mg OD",
    "Daily hydration ≥ 3L",
    "Avoid extreme cold & high altitude",
    "Analgesic plan for crises (NSAID → opioid step-up)",
  ],
  notes:
    "History of vaso-occlusive crises; prior acute chest syndrome (2023). Vaccinations up to date. Counsel on hydration and early fever review.",
  vitals: {
    heartRate: 96,
    temperature: 37.6,
    glucose: 92,
    spo2: 97,
    bloodPressure: "110/70",
    pulse: 92,
  },
  pcvTrend: [27, 29, 28, 26, 25, 24, 23, 22],
  treatments: [
    { name: "Blood transfusion", date: "2024-11-14" },
    { name: "Vaso-occlusive crisis (VOC)", date: "2025-02-03" },
    { name: "Malaria (treated)", date: "2025-06-19" },
  ],
  hrSpo2History: [
    { ts: "2025-08-27 09:10", hr: 92, spo2: 96 },
    { ts: "2025-08-28 10:32", hr: 94, spo2: 97 },
    { ts: "2025-08-29 14:05", hr: 95, spo2: 95 },
    { ts: "2025-08-30 08:20", hr: 90, spo2: 98 },
    { ts: "2025-08-31 07:55", hr: 96, spo2: 97 },
  ],
  labs: {
    fbcDate: "2025-08-30",
    fbc: [
      { k: "Hb", v: "8.2 g/dL" },
      { k: "PCV/Hct", v: "22%" },
      { k: "WBC", v: "9.8 ×10⁹/L" },
      { k: "Platelets", v: "420 ×10⁹/L" },
      { k: "Retic Count", v: "6.5%" },
      { k: "MCH/MCHC", v: "Low" },
    ],
    uaDate: "2025-08-30",
    urinalysis: [
      { k: "Protein", v: "Trace" },
      { k: "Glucose", v: "Negative" },
      { k: "Ketones", v: "Negative" },
      { k: "Nitrite", v: "Negative" },
      { k: "pH", v: "6.0" },
      { k: "Specific Gravity", v: "1.020" },
    ],
  },
};

/* ========== Theme hook ========== */
function useTheme() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    if (typeof window === "undefined") return "light";
    return (localStorage.getItem("theme") as "light" | "dark") || "light";
  });
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--page-bg", theme === "dark" ? BRAND.bgDark : BRAND.bgLight);
    root.style.setProperty("--card-bg", theme === "dark" ? BRAND.cardDark : BRAND.cardLight);
    const style = document.createElement("style");
    style.id = "cursor-style";
    style.innerHTML = `
      * { cursor: auto; }
      a, button, [role="button"], input[type="button"], input[type="submit"] {
        cursor: url('/hand.cur'), pointer;
      }
      .cute-font { font-family: "Nunito", "Poppins", ui-rounded, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, "Apple Color Emoji", "Segoe UI Emoji"; }
    `;
    document.head.querySelector("#cursor-style")?.remove();
    document.head.appendChild(style);
    return () => style.remove();
  }, [theme]);
  return { theme, setTheme };
}

/* ========== Sparkline (PCV) ========== */
function Sparkline({
  values,
  width = 180,
  height = 48,
  stroke = BRAND.accent,
  fill = `${BRAND.blue}30`,
}: {
  values: number[];
  width?: number;
  height?: number;
  stroke?: string;
  fill?: string;
}) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const pts = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * width;
      const y = height - ((v - min) / (max - min || 1)) * height;
      return `${x},${y}`;
    })
    .join(" ");
  const area = `${pts} ${width},${height} 0,${height}`;
  return (
    <svg width={width} height={height} className="block">
      <polyline points={area} fill={fill} stroke="none" />
      <polyline points={pts} fill="none" stroke={stroke} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

/* ========== Bar+Line chart for last 5 HR & SpO2 ========== */
function BarlineChart({
  data,
  w = 560,
  h = 160,
}: {
  data: { ts: string; hr: number; spo2: number }[];
  w?: number;
  h?: number;
}) {
  const pad = 28;
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const hrMin = Math.min(...data.map((d) => d.hr), 80);
  const hrMax = Math.max(...data.map((d) => d.hr), 110);
  const spoMin = Math.min(...data.map((d) => d.spo2), 90);
  const spoMax = Math.max(...data.map((d) => d.spo2), 100);

  const x = (i: number) => pad + (i / (data.length - 1)) * innerW;
  const yHR = (v: number) => pad + innerH - ((v - hrMin) / (hrMax - hrMin || 1)) * innerH;
  const ySPO = (v: number) => pad + innerH - ((v - spoMin) / (spoMax - spoMin || 1)) * innerH;

  const hrPts = data.map((d, i) => `${x(i)},${yHR(d.hr)}`).join(" ");
  const spoPts = data.map((d, i) => `${x(i)},${ySPO(d.spo2)}`).join(" ");

  const barW = innerW / data.length / 2.4;

  return (
    <svg width={w} height={h} className="block">
      <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke={BRAND.navy} strokeWidth="1" />
      <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke={BRAND.navy} strokeWidth="1" />

      {data.map((d, i) => {
        const xBar = x(i) - barW * 0.75;
        const yBar = yHR(d.hr);
        const barH = h - pad - yBar;
        return <rect key={`hrbar-${i}`} x={xBar} y={yBar} width={barW} height={barH} fill={`${BRAND.green}88`} rx="4" />;
      })}

      {data.map((d, i) => {
        const xBar = x(i) + barW * 0.05;
        const yBar = ySPO(d.spo2);
        const barH = h - pad - yBar;
        return <rect key={`spbar-${i}`} x={xBar} y={yBar} width={barW} height={barH} fill={`${BRAND.blue}66`} rx="4" />;
      })}

      <polyline points={hrPts} fill="none" stroke={BRAND.green} strokeWidth="2.2" strokeLinecap="round" />
      <polyline points={spoPts} fill="none" stroke={BRAND.blue} strokeWidth="2.2" strokeLinecap="round" />

      {data.map((d, i) => (
        <circle key={`hrdot-${i}`} cx={x(i)} cy={yHR(d.hr)} r="3" fill={BRAND.green} />
      ))}
      {data.map((d, i) => (
        <circle key={`spdot-${i}`} cx={x(i)} cy={ySPO(d.spo2)} r="3" fill={BRAND.blue} />
      ))}

      {data.map((d, i) => (
        <text
          key={`xlabel-${i}`}
          x={x(i)}
          y={h - pad + 16}
          textAnchor="middle"
          fontSize="10"
          fill={BRAND.navy}
          className="cute-font"
        >
          {d.ts.split(" ")[0].replace("2025-", "")}
        </text>
      ))}
    </svg>
  );
}

/* ========== UI helpers ========== */
function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="text-lg font-bold mb-4 cute-font" style={{ color: BRAND.navy }}>
      {children}
    </h3>
  );
}
function Label({ children }: { children: React.ReactNode }) {
  return <span className="cute-font" style={{ color: BRAND.navy }}>{children}</span>;
}
function InfoRow({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="flex justify-between py-2 border-b border-black/10 dark:border-white/10 last:border-b-0">
      <span className="cute-font" style={{ color: BRAND.navy }}>{k}</span>
      <span className="font-semibold cute-font" style={{ color: BRAND.navy }}>
        {v}
      </span>
    </div>
  );
}
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <section
      className={`rounded-2xl shadow-[0_10px_30px_-10px_rgba(25,40,125,0.25)] border border-black/5 dark:border-white/10 ${className}`}
      style={{ background: "var(--card-bg)" }}
    >
      {children}
    </section>
  );
}

/* Value color by metric */
function valueColor(metric: "hr" | "temp" | "glu" | "spo2", v: number) {
  if (metric === "hr") return v > 100 ? BRAND.red : BRAND.green;
  if (metric === "temp") return v > 37.8 ? BRAND.burgundy : BRAND.green;
  if (metric === "glu") return v > 100 ? BRAND.red : BRAND.green;
  if (metric === "spo2") return v < 95 ? BRAND.red : BRAND.green;
  return BRAND.navy;
}

/* ========== Types ========== */
type Log = { id: string; ts: string; action: string; meta?: string };

/* ========== Dashboard ========== */
export default function Dashboard() {
  const { theme, setTheme } = useTheme();

  const [hr] = useState(BASE.vitals.heartRate);
  const [temp] = useState(BASE.vitals.temperature);
  const [glu] = useState(BASE.vitals.glucose);
  const [spo2] = useState(BASE.vitals.spo2);
  const [trend] = useState<number[]>(BASE.pcvTrend);

  const [logs, setLogs] = useState<Log[]>([
    { id: "L1", ts: "8/31/2025, 4:12:16 AM", action: "Wristband scanned", meta: "NFC-WB-33019" },
    { id: "L2", ts: "8/31/2025, 2:47:16 AM", action: "Accessed dashboard", meta: "Nurse (triage)" },
  ]);
  const [toast, setToast] = useState<string | null>(null);

  const P = useMemo(() => BASE, []);

  return (
    <div className="min-h-screen" style={{ background: "var(--page-bg)" }}>
      {/* Banner */}
      <div
        className="w-full py-10 text-center shadow-[0_12px_40px_-16px_rgba(0,0,0,0.35)]"
        style={{
          background: `linear-gradient(135deg, ${BRAND.navy}CC, ${BRAND.blue}CC)`,
          backdropFilter: "saturate(120%) blur(2px)",
        }}
      >
        <h1
          className="cute-font text-3xl md:text-4xl font-extrabold tracking-wide"
          style={{
            color: BRAND.sidebarText,
            textShadow: "0px 6px 14px rgba(0,0,0,0.35)",
            letterSpacing: "0.6px",
          }}
        >
          NFC BASED PATIENT IDENTIFICATION SYSTEM
        </h1>
      </div>

      {/* Top bar */}
      <header
        className="sticky top-0 z-20 backdrop-blur border-b border-black/5 dark:border-white/10"
        style={{ background: "color-mix(in lab, var(--card-bg) 90%, transparent)" }}
      >
        <div className="mx-auto max-w-7xl px-4 py-3 flex items-center justify-between">
          <h2 className="text-xl font-bold cute-font" style={{ color: BRAND.navy }}>
            Patient Record
          </h2>
          <button
            role="button"
            onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            className="px-3 py-1.5 rounded-lg text-sm font-semibold border border-black/10 dark:border-white/10 shadow-sm"
            style={{ background: BRAND.btnBg, color: BRAND.navy }}
          >
            {theme === "dark" ? "☀️ Light" : "🌙 Dark"}
          </button>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 grid grid-cols-12 gap-6">
        {/* Sidebar */}
        <aside
          className="hidden md:block md:col-span-2 p-4 rounded-2xl"
          style={{ background: BRAND.burgundy, color: BRAND.sidebarText }}
        >
          <nav>
            <ul className="space-y-2">
              {[
                ["🏠", "Overview"],
                ["🫀", "Vitals"],
                ["🧪", "Labs"],
                ["💊", "Prescriptions"],
                ["🧠", "Care Plan"],
                ["📜", "Patient History"],
                ["✍️", "Doctor Update"],
              ].map(([icon, label]) => (
                <li key={label}>
                  <a
                    href="#"
                    className="flex items-center gap-3 px-3 py-2 rounded-lg"
                    style={{ color: BRAND.sidebarText }}
                  >
                    <span>{icon}</span>
                    <span className="font-medium">{label}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        {/* Main */}
        <main className="col-span-12 md:col-span-10 space-y-6">
          {/* Top Row: Patient | Vitals | Labs */}
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Patient card */}
            <Card className="lg:col-span-1 p-6">
              <div className="flex items-center gap-4">
                <div className="h-16 w-16 rounded-2xl overflow-hidden shadow-md">
                  <Image
                    src="/oluwatoyin.jpg"
                    alt="Jane Doe"
                    width={64}
                    height={64}
                    className="h-16 w-16 object-cover"
                  />
                </div>
                <div>
                  <div className="text-lg font-bold cute-font" style={{ color: BRAND.navy }}>
                    {P.name}
                  </div>
                  <div style={{ color: BRAND.navy }} className="text-sm cute-font">
                    Patient ID: {P.id}
                  </div>
                </div>
              </div>

              <div className="mt-6 rounded-xl p-4 space-y-2" style={{ background: `linear-gradient(180deg, #eef3ff, #ffffff)` }}>
                <InfoRow k="Genotype" v={P.genotype} />
                <InfoRow k="Blood Type" v={P.bloodType} />
                <InfoRow k="Stable PCV" v={`${P.stablePCV}%`} />
                <InfoRow k="Last PCV" v={`${P.lastPCV}% (${P.lastPCVDate})`} />
                <InfoRow k="Allergy" v={P.allergy} />
                <InfoRow k="Medical Condition" v={P.medicalCondition} />
                <InfoRow k="Special Needs" v={P.specialNeeds} />
                <InfoRow k="Emergency" v={P.emergency} />
              </div>
            </Card>

            {/* Vitals card: 4 small stats */}
            <Card className="lg:col-span-1 p-3">
              <div className="grid grid-cols-2 gap-3">
                {/* Heart Rate */}
                <section className="text-xs">
                  <div className="flex items-center gap-2">
                    <Image src="/heart-badge.png" alt="Heart" width={36} height={36} />
                    <Label>Heart Rate</Label>
                  </div>
                  <div className="mt-1 text-lg font-extrabold cute-font" style={{ color: valueColor("hr", P.vitals.heartRate) }}>
                    {Math.round(P.vitals.heartRate)}
                    <span className="ml-1 font-semibold" style={{ color: BRAND.navy }}>bpm</span>
                  </div>
                  <div className="mt-1 cute-font">
                    <Label>Range:</Label> <b style={{ color: BRAND.green }}>90–96 bpm</b>
                  </div>
                </section>

                {/* SpO₂ */}
                <section className="text-xs">
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: 28 }}>🫁</span>
                    <Label>SpO₂</Label>
                  </div>
                  <div className="mt-1 text-lg font-extrabold cute-font" style={{ color: valueColor("spo2", P.vitals.spo2) }}>
                    {Math.round(P.vitals.spo2)}
                    <span className="ml-1 font-semibold" style={{ color: BRAND.navy }}>%</span>
                  </div>
                  <div className="mt-1 cute-font">
                    <Label>Target:</Label> <b style={{ color: valueColor("spo2", P.vitals.spo2) }}>≥ 95%</b>
                  </div>
                </section>

                {/* Blood Pressure */}
                <section className="text-xs">
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: 24 }}>🩺</span>
                    <Label>Blood Pressure</Label>
                  </div>
                  <div className="mt-1 text-lg font-extrabold cute-font" style={{ color: BRAND.navy }}>
                    {P.vitals.bloodPressure}
                  </div>
                </section>

                {/* Pulse */}
                <section className="text-xs">
                  <div className="flex items-center gap-2">
                    <span style={{ fontSize: 24 }}>💓</span>
                    <Label>Pulse</Label>
                  </div>
                  <div className="mt-1 text-lg font-extrabold cute-font" style={{ color: BRAND.navy }}>
                    {P.vitals.pulse}
                  </div>
                </section>
              </div>
            </Card>

            {/* Labs card (FBC + Urinalysis) */}
            <Card className="lg:col-span-1 p-6">
              <div className="flex items-center justify-between mb-3">
                <SectionTitle>Labs</SectionTitle>
                <span className="text-xs cute-font" style={{ color: BRAND.navy }}>
                  Updated: {BASE.labs.fbcDate}
                </span>
              </div>

              <div className="rounded-xl p-3 mb-4" style={{ background: `linear-gradient(180deg, #eef3ff, #ffffff)` }}>
                <div className="mb-2 font-semibold cute-font" style={{ color: BRAND.navy }}>Full Blood Count (FBC)</div>
                <ul className="space-y-1 text-sm">
                  {BASE.labs.fbc.map((r) => (
                    <li key={r.k} className="flex justify-between">
                      <span className="cute-font" style={{ color: BRAND.navy }}>{r.k}</span>
                      <span className="font-semibold cute-font" style={{ color: BRAND.navy }}>{r.v}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl p-3" style={{ background: `linear-gradient(180deg, #eef3ff, #ffffff)` }}>
                <div className="mb-2 font-semibold cute-font" style={{ color: BRAND.navy }}>
                  Urinalysis <span className="text-xs">({BASE.labs.uaDate})</span>
                </div>
                <ul className="space-y-1 text-sm">
                  {BASE.labs.urinalysis.map((r) => (
                    <li key={r.k} className="flex justify-between">
                      <span className="cute-font" style={{ color: BRAND.navy }}>{r.k}</span>
                      <span className="font-semibold cute-font" style={{ color: BRAND.navy }}>{r.v}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Card>
          </div>

          {/* Last 5 HR & SpO₂ */}
          <Card className="p-6">
            <SectionTitle>Last 5 Vitals (Heart Rate & SpO₂)</SectionTitle>
            <div className="grid md:grid-cols-5 gap-6 items-center">
              <div className="md:col-span-3">
                <BarlineChart data={P.hrSpo2History} w={560} h={180} />
              </div>
              <div className="md:col-span-2">
                <ul className="space-y-2">
                  {P.hrSpo2History.map((d) => (
                    <li key={d.ts} className="flex items-center justify-between rounded-lg px-3 py-2"
                        style={{ background: `linear-gradient(135deg, ${BRAND.burgundySoft}, transparent)` }}>
                      <span className="cute-font" style={{ color: BRAND.navy }}>{d.ts}</span>
                      <span className="cute-font">
                        <b style={{ color: BRAND.green }}>{d.hr} bpm</b>
                        <span className="mx-2" style={{ color: BRAND.navy }}>·</span>
                        <b style={{ color: BRAND.blue }}>{d.spo2}% SpO₂</b>
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>

          {/* PCV + Temp + Glucose */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="p-6">
              <SectionTitle>PCV Trend</SectionTitle>
              <Sparkline values={trend} />
              <div className="mt-3 text-sm cute-font">
                <span style={{ color: BRAND.navy }}>Latest:</span>{" "}
                <b style={{ color: BRAND.red }}>{trend[trend.length - 1].toFixed(0)}%</b>{" "}
                · <span style={{ color: BRAND.navy }}>Target ≥ {BASE.stablePCV}%</span>
              </div>
            </Card>

            <Card className="p-6">
              <div className="text-sm"><span className="cute-font" style={{ color: BRAND.navy }}>Body Temp</span></div>
              <div className="mt-2 text-2xl font-extrabold cute-font" style={{ color: valueColor("temp", P.vitals.temperature) }}>
                {P.vitals.temperature.toFixed(1)}
                <span className="ml-1 text-sm font-semibold" style={{ color: BRAND.navy }}>
                  °C
                </span>
              </div>
            </Card>

            <Card className="p-6">
              <div className="text-sm"><span className="cute-font" style={{ color: BRAND.navy }}>Glucose</span></div>
              <div className="mt-2 text-2xl font-extrabold cute-font" style={{ color: valueColor("glu", P.vitals.glucose) }}>
                {Math.round(P.vitals.glucose)}
                <span className="ml-1 text-sm font-semibold" style={{ color: BRAND.navy }}>
                  mg/dL
                </span>
              </div>
            </Card>
          </div>

          {/* Past Treatments */}
          <Card className="p-6">
            <SectionTitle>Past Treatments</SectionTitle>
            <ul className="space-y-2">
              {BASE.treatments.map((t) => (
                <li key={t.name} className="flex items-center justify-between rounded-lg px-3 py-2"
                    style={{ background: `linear-gradient(135deg, ${BRAND.burgundySoft}, transparent)` }}>
                  <span className="cute-font" style={{ color: BRAND.burgundy }}>{t.name}</span>
                  <span className="cute-font" style={{ color: BRAND.navy }}>{t.date}</span>
                </li>
              ))}
            </ul>
          </Card>

          {/* Conditions / Plan */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="p-6">
              <SectionTitle>Health Conditions</SectionTitle>
              <ul className="space-y-2">
                {P.conditions.map((c) => (
                  <li
                    key={c}
                    className="px-3 py-2 rounded-lg text-sm font-medium cute-font"
                    style={{ background: BRAND.burgundySoft, color: BRAND.burgundy }}
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="lg:col-span-2 p-6">
              <SectionTitle>Treatment Plan</SectionTitle>
              <ol className="grid md:grid-cols-2 gap-2 list-decimal pl-5">
                {P.plan.map((step) => (
                  <li key={step} className="text-sm font-medium cute-font" style={{ color: BRAND.navy }}>
                    {step}
                  </li>
                ))}
              </ol>
            </Card>
          </div>

          {/* Notes + Project Annotations */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2 p-6">
              <SectionTitle>Notes</SectionTitle>
              <div
                className="rounded-xl p-4 min-h-[96px] text-sm leading-relaxed cute-font"
                style={{ background: `linear-gradient(180deg, #eef3ff, #ffffff)`, color: BRAND.navy }}
              >
                {P.notes}
              </div>
            </Card>

            <Card className="p-6">
              <SectionTitle>Project Annotations</SectionTitle>
              <div className="space-y-2 text-sm cute-font" style={{ color: BRAND.green }}>
                <div><Label>Consent:</Label> Granted (2025-08-20)</div>
                <div><Label>De-identification:</Label> Active (Anon ID: HX-9F2K7)</div>
                <div><Label>NFC Tag UID:</Label> 04:A2:7B:91:3C:5F</div>
                <div><Label>Tag Type:</Label> NTAG215 (NFC Forum Type 2)</div>
                <div><Label>Last Scan RSSI:</Label> -46 dBm</div>
                <div><Label>Offline Fallback:</Label> Embedded QR mirrors tag payload</div>
              </div>
            </Card>
          </div>

          {/* NFC + Access Log */}
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <SectionTitle>NFC Wristband & Access Log</SectionTitle>
              <button
                role="button"
                onClick={() => {
                  const code = `NFC-WB-${Math.floor(10000 + Math.random() * 89999)}`;
                  const entry: Log = { id: cryptoId(), ts: new Date().toLocaleString(), action: "Wristband scanned", meta: code };
                  setLogs((l) => [entry, ...l].slice(0, 8));
                  flash(`Scanned wristband • ${code}`);
                }}
                className="px-3 py-2 rounded-xl text-sm font-semibold shadow border cute-font"
                style={{ background: BRAND.btnBg, color: BRAND.navy, borderColor: BRAND.navy }}
              >
                Scan Wristband
              </button>
            </div>
            <div className="overflow-x-auto mt-3">
              <table className="w-full text-sm" style={{ color: BRAND.burgundy }}>
                <thead>
                  <tr className="border-b border-black/10 dark:border-white/10">
                    <th className="py-2">Time</th>
                    <th className="py-2">Action</th>
                    <th className="py-2">Meta</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id} className="border-b border-black/5 dark:border-white/10">
                      <td className="py-2">{l.ts}</td>
                      <td className="py-2">{l.action}</td>
                      <td className="py-2">{l.meta ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </main>
      </div>

      {/* Footer stripe */}
      <footer
        className="mt-6 h-2 w-full"
        style={{ background: `linear-gradient(90deg, ${BRAND.navy}, ${BRAND.blue}, ${BRAND.accent})` }}
      />

      {/* Toast */}
      {toast && (
        <div
          className="fixed bottom-6 right-6 px-4 py-2 rounded-xl shadow-lg border cute-font"
          style={{ background: BRAND.toastBg, color: BRAND.navy, borderColor: BRAND.navy }}
        >
          {toast}
        </div>
      )}
    </div>
  );

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }
}

/* ========== tiny helpers ========== */
function cryptoId() {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}

