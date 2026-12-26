export const categories = [
  "tokens",
  "servers",
  "memberships",
  "domains",
] as const;
export type Category = (typeof categories)[number];
export type Period = "month" | "quarter";

type Payment = {
  category: Category;
  cents: number;
  date: string;
  label: { en: string; zh: string };
};

export type Summary = {
  breakdown: {
    category: Category;
    cents: number;
    count: number;
    share: number;
  }[];
  change: number;
  end: string;
  entries: (Payment & { scheduled: boolean })[];
  recurring: number;
  reserve: number;
  runway: number;
  start: string;
  total: number;
  trend: { date: string; fraction: number; paid: number }[];
};

// 固定的示例账本，所有日期和金额都与设备时区、当前日期及用户账户无关。
const monthly = [
  { batch: 2000, credits: 4500, month: "2026-07" },
  { batch: 3100, credits: 6100, month: "2026-08" },
  { batch: 2700, credits: 5300, month: "2026-09" },
  { batch: 1800, credits: 4800, month: "2026-10" },
  { batch: 3600, credits: 6500, month: "2026-11" },
  { batch: 2400, credits: 5800, month: "2026-12" },
];

const renewals = (month: string): Payment[] => [
  {
    category: "servers",
    cents: 2900,
    date: `${month}-15`,
    label: { en: "Cloud instance", zh: "云主机月租" },
  },
  {
    category: "memberships",
    cents: 1600,
    date: `${month}-10`,
    label: { en: "Design subscription", zh: "设计工具订阅" },
  },
];

const payments = (
  [
    ...monthly.flatMap<Payment>(({ batch, credits, month }) => [
      ...renewals(month),
      {
        category: "tokens",
        cents: batch,
        date: `${month}-06`,
        label: { en: "Batch inference", zh: "批量推理" },
      },
      {
        category: "tokens",
        cents: credits,
        date: `${month}-18`,
        label: { en: "Model credits", zh: "模型积分充值" },
      },
    ]),
    {
      category: "domains",
      cents: 1200,
      date: "2026-12-12",
      label: { en: "Domain renewal", zh: "域名续费" },
    },
  ] satisfies Payment[]
).sort((a, b) => a.date.localeCompare(b.date));

const upcoming = renewals("2027-01");
const reserve = 66720;
const sum = (records: Payment[]): number =>
  records.reduce((total, entry) => total + entry.cents, 0);

export const money = (cents: number): string => `$${(cents / 100).toFixed(2)}`;

export const spending = (period: Period): Summary => {
  const quarterly = period === "quarter";
  const start = quarterly ? "2026-10-01" : "2026-12-01";
  const previous = quarterly ? "2026-07-01" : "2026-11-01";
  const end = "2026-12-31";
  const paid = payments.filter(({ date }) => date >= start && date <= end);
  const total = sum(paid);
  const comparison = sum(
    payments.filter(({ date }) => date >= previous && date < start)
  );
  const breakdown = categories.map((category) => {
    const records = paid.filter((entry) => entry.category === category);
    const cents = sum(records);
    return {
      category,
      cents,
      count: records.length,
      share: cents / total,
    };
  });
  const span = Date.parse(end) - Date.parse(start);
  let running = 0;
  const trend = paid.map(({ cents, date }) => {
    running += cents;
    return {
      date,
      fraction: (Date.parse(date) - Date.parse(start)) / span,
      paid: running,
    };
  });

  return {
    breakdown,
    change: (total - comparison) / comparison,
    end,
    entries: [
      ...upcoming.map((entry) => ({ ...entry, scheduled: true })),
      ...paid.map((entry) => ({ ...entry, scheduled: false })).reverse(),
    ],
    recurring: sum(upcoming),
    reserve,
    runway: (reserve * (quarterly ? 3 : 1)) / total,
    start,
    total,
    trend,
  };
};
