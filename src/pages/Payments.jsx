import { Segmented } from "antd";
import { MemberCell, Pill } from "../components/bits";
import MoneySummary, { PaidFor } from "../components/MoneySummary";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useListParams from "../components/useListParams";
import { formatMoney, formatTime, phoneOf, profileCode } from "../format";
import useLoad from "../useLoad";

const StatusPill = ({ order_status, gateway_type }) =>
  gateway_type === "FREE" ? (
    <Pill tone="brand">Free plan started</Pill>
  ) : (
    <Pill tone={order_status === "PAID" ? "good" : order_status === "FAILED" ? "critical" : "neutral"}>
      {order_status === "PAID" ? "Paid" : order_status === "FAILED" ? "Failed" : "Not completed"}
    </Pill>
  );
const amountOf = ({ order_amount, order_currency }) => formatMoney(order_amount || 0, order_currency);
/** The member who paid, with photo, ID and phone; opens their profile. */
const Payer = ({ member }) =>
  member ? <MemberCell member={member} size={36} sub={`${profileCode(member.heartsId)} · ${phoneOf(member)}`} /> : <span className="faint">Deleted member</span>;

const columns = [
  { title: "Date", dataIndex: "timeStamp", render: (date) => <span className="nowrap">{formatTime(date)}</span> },
  { title: "Member", dataIndex: "member", render: (member) => <Payer member={member} /> },
  { title: "For", render: (_, row) => <PaidFor row={row} /> },
  { title: "Amount", align: "right", render: (_, row) => <b>{amountOf(row)}</b> },
  { title: "Status", render: (_, row) => <StatusPill {...row} /> },
  { title: "Payment ID", render: (_, row) => <span className="muted small">{row.payment_details?.paymentId || row.gateway_order_id || "–"}</span> },
];

export default function Payments() {
  const { values, page, limit, change, setPage } = useListParams({ limit: 20 });
  const { data, error, loading, reload } = useLoad("payments", { type: values.type, page, limit });

  return (
    <Page title="Payments" subtitle="Mini packs and plans members paid for through Razorpay, and free plans they started. Newest first." error={error} onRetry={reload}>
      <MoneySummary />
      <div className="filter-bar">
        <Segmented
          value={values.type || ""}
          onChange={(type) => change({ type })}
          options={[
            { value: "", label: "All" },
            { value: "paid", label: "Paid" },
            { value: "packs", label: "Mini packs" },
            { value: "plans", label: "Paid plans" },
            { value: "free", label: "Free plans" },
          ]}
        />
      </div>
      <DataTable
        columns={columns}
        rows={data?.payments}
        total={data?.total}
        loading={loading}
        page={page}
        limit={limit}
        onPage={setPage}
        empty="No payments yet."
        renderCard={(row) => (
          <>
            <div className="list-card-top">
              <Payer member={row.member} />
              <b>{amountOf(row)}</b>
            </div>
            <div className="list-card-lines">
              <PaidFor row={row} />
              <span>
                <StatusPill {...row} /> · {formatTime(row.timeStamp)}
              </span>
            </div>
          </>
        )}
      />
    </Page>
  );
}
