import { BankOutlined, CalendarOutlined, ClockCircleOutlined, WalletOutlined } from "@ant-design/icons";
import { Card, Empty, Skeleton } from "antd";
import { Link } from "react-router-dom";
import { formatTime, phoneOf, plural, profileCode } from "../format";
import useLoad from "../useLoad";
import { MemberCell, Pill, StatCard } from "./bits";

// "₹0", never "Free": these are sums of money
const money = (amount, currency) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: currency || "INR", maximumFractionDigits: 2, minimumFractionDigits: 0 }).format(amount || 0);
const NAMES = { INR: "₹ (India)", USD: "$ (abroad)" };

/** What a payment was for: a plan or a mini pack. */
export const PaidFor = ({ row }) => (
  <span className="nowrap">
    {row.notes?.plan_name || "Plan"} <Pill tone={row.notes?.addon_pack_id ? "neutral" : "brand"}>{row.notes?.addon_pack_id ? "Mini pack" : "Plan"}</Pill>
  </span>
);

/**
 * Money at a glance, per currency: received, this month, on the way to the bank and payments members did not finish.
 * `withRecent` also lists the last payments with the member who paid.
 */
export default function MoneySummary({ withRecent = false }) {
  const { data, loading } = useLoad("money");
  if (!data && loading) return <Skeleton active paragraph={{ rows: 2 }} />;
  if (!data) return null;

  const { currencies = [], waiting = [], recent = [] } = data;
  const shown = currencies.length ? currencies : [{ currency: "INR", received: 0, payments: 0, month: 0, today: 0, onTheWay: 0, packs: 0 }];
  const many = shown.length > 1 || waiting.some(({ currency }) => !shown.find((c) => c.currency === currency));

  return (
    <div className="stack">
      {shown.map(({ currency, received, payments, month, today, onTheWay, packs }) => {
        const open = waiting.find((w) => w.currency === currency);
        const label = (text) => (many ? `${text} ${NAMES[currency] || currency}` : text);
        return (
          <div className="grid grid-4" key={currency}>
            <StatCard
              icon={<WalletOutlined />}
              tone="green"
              label={label("Money received")}
              value={money(received, currency)}
              hint={`${plural(payments, "payment")} · ${money(packs, currency)} from mini packs`}
              to="/payments?type=paid"
            />
            <StatCard icon={<CalendarOutlined />} label={label("This month")} value={money(month, currency)} hint={`Today: ${money(today, currency)}`} to="/payments?type=paid" />
            <StatCard
              icon={<BankOutlined />}
              tone="violet"
              label={label("Coming to your bank")}
              value={money(onTheWay, currency)}
              hint="Paid in the last 3 days. Razorpay sends it to the bank in about 2 working days."
            />
            <StatCard
              icon={<ClockCircleOutlined />}
              tone="amber"
              label={label("Payments not finished")}
              value={money(open?.amount, currency)}
              hint={open?.count ? `${plural(open.count, "member")} opened a mini pack payment in the last 2 days` : "Nobody left a payment open in the last 2 days"}
              to="/addon-packs?status=created"
            />
          </div>
        );
      })}

      {withRecent && (
        <Card className="panel" title="Latest payments" extra={<Link to="/payments?type=paid">See all</Link>}>
          {!recent.length ? (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="No payments yet. Paid mini packs and plans show here." />
          ) : (
            <ul className="mini-list">
              {recent.map((row) => (
                <li key={row._id}>
                  {row.member ? (
                    <MemberCell member={row.member} sub={`${profileCode(row.member.heartsId)} · ${phoneOf(row.member)}`} />
                  ) : (
                    <span className="faint">Deleted member</span>
                  )}
                  <div style={{ textAlign: "right" }}>
                    <b className="nowrap">{money(row.order_amount, row.order_currency)}</b>
                    <div className="muted small">
                      <PaidFor row={row} /> · {formatTime(row.timeStamp)}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
