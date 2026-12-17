import { Segmented } from "antd";
import { MemberLink, Pill } from "../components/bits";
import DataTable from "../components/DataTable";
import Page from "../components/Page";
import useListParams from "../components/useListParams";
import { formatMoney, formatTime } from "../format";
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

const columns = [
  { title: "Date", dataIndex: "timeStamp", render: (date) => <span className="nowrap">{formatTime(date)}</span> },
  { title: "Member", dataIndex: "member", render: (member) => <MemberLink member={member} /> },
  { title: "Plan", dataIndex: ["notes", "plan_name"], render: (name) => name || "–" },
  { title: "Amount", align: "right", render: (_, row) => <b>{amountOf(row)}</b> },
  { title: "Status", render: (_, row) => <StatusPill {...row} /> },
  { title: "Payment ID", render: (_, row) => <span className="muted small">{row.payment_details?.paymentId || row.gateway_order_id || "–"}</span> },
];

export default function Payments() {
  const { values, page, limit, change, setPage } = useListParams({ limit: 20 });
  const { data, error, loading, reload } = useLoad("payments", { type: values.type, page, limit });

  return (
    <Page title="Payments" subtitle="Paid plans and free plans that members started, newest first." error={error} onRetry={reload}>
      <div className="filter-bar">
        <Segmented
          value={values.type || ""}
          onChange={(type) => change({ type })}
          options={[
            { value: "", label: "All" },
            { value: "paid", label: "Paid plans" },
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
              <MemberLink member={row.member} />
              <b>{amountOf(row)}</b>
            </div>
            <div className="list-card-lines">
              <span>{row.notes?.plan_name || "Plan"}</span>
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
