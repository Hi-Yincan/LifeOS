import { describe, expect, it } from "@jest/globals";
import { money, spending } from "components/apps/Wallet/ledger";

describe("sample wallet", () => {
  it("keeps upcoming renewals out of the totals and spending trend", () => {
    const month = spending("month");
    const scheduled = month.entries.filter(({ scheduled: due }) => due);

    expect(scheduled).toHaveLength(2);
    expect(scheduled.every(({ date }) => date > month.end)).toBe(true);
    expect(month.recurring).toBe(4500);
    expect(money(month.total)).toBe("$139.00");
    expect(month.trend.map(({ paid }) => paid)).toEqual([
      2400, 4000, 5200, 8100, 13900,
    ]);
    expect(month.runway).toBeCloseTo(4.8);
    expect(month.change).toBeCloseTo((139 - 146) / 146);
  });

  it("calculates the quarter from its transactions and prior three months", () => {
    const quarter = spending("quarter");

    expect(quarter.total).toBe(39600);
    expect(quarter.change).toBeCloseTo((396 - 372) / 372);
    expect(quarter.entries).toHaveLength(15);
    expect(
      quarter.entries.filter(({ category }) => category === "servers")
    ).toHaveLength(4);
    expect(quarter.trend[0]?.date).toBe("2026-10-06");
    expect(quarter.trend.at(-1)?.paid).toBe(quarter.total);
    expect(quarter.runway).toBeCloseTo(667.2 / 132);
  });

  it.each(["month", "quarter"] as const)(
    "reconciles each %s chart segment with its paid rows",
    (period) => {
      const { breakdown, entries, total } = spending(period);

      expect(breakdown).toHaveLength(4);
      expect(breakdown.reduce((sum, item) => sum + item.share, 0)).toBeCloseTo(
        1
      );
      for (const row of breakdown) {
        const paid = entries.filter(
          (entry) => !entry.scheduled && entry.category === row.category
        );

        expect(row.count).toBe(paid.length);
        expect(row.cents).toBe(paid.reduce((sum, item) => sum + item.cents, 0));
        expect(row.share).toBeCloseTo(row.cents / total);
      }
    }
  );
});
