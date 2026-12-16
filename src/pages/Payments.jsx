import { Segmented, Tag } from "antd";
import { useSearchParams } from "react-router-dom";
import MemberLink from "../components/MemberLink";
import Page from "../components/Page";
import PagedTable from "../components/PagedTable";
import { formatMoney, formatTime } from "../format";
import useLoad from "../useLoad";

const statusColor = { PAID: "green", FAILED: "red" };
const columns = [
  { title: "Date", dataIndex: "timeStamp", render: formatTime },
  { title: "Member", dataIndex: "member", render: (member) => <MemberLink member={member} /> },
  { title: "Plan", dataIndex: ["notes", "plan_name"], render: (name) => name || "–" },
  { title: "Amount", render: (_, { order_amount, order_currency }) => formatMoney(order_amount || 0, order_currency) },
  {
    title: "Status",
    render: (_, { order_status, gateway_type }) =>
      gateway_type === "FREE" ? <Tag color="blue">Free plan started</Tag> : <Tag color={statusColor[order_status] || "default"}>{order_status === "PAID" ? "Paid" : order_status === "FAILED" ? "Failed" : "Not completed"}</Tag>,
  },
  { title: "Payment ID", render: (_, row) => row.payment_details?.paymentId || row.gateway_order_id || "–" },
];

export default function Payments() {
  const [params, setParams] = useSearchParams();
  const type = params.get("type") || "";
  const page = Number(params.get("page")) || 1;
  const { data, error, loading, reload } = useLoad("payments", { type, page, limit: 20 });
  const change = (next) => setParams(Object.fromEntries(Object.entries(next).filter(([, value]) => value)), { replace: true });

  return (
    <Page
      title="Payments"
      error={error}
      onRetry={reload}
      extra={
        <Segmented
          value={type}
          onChange={(value) => change({ type: value })}
          options={[{ value: "", label: "All" }, { value: "paid", label: "Paid plans" }, { value: "free", label: "Free plans" }]}
        />
      }
    >
      <PagedTable columns={columns} dataSource={data?.payments} data={data} loading={loading} page={page} onPage={(next) => change({ type, page: String(next) })} locale={{ emptyText: "No payments yet." }} />
    </Page>
  );
}
