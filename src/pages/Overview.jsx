import { Card, Skeleton, Tooltip } from "antd";
import { Link } from "react-router-dom";
import Page from "../components/Page";
import { formatDate, formatMoney } from "../format";
import useLoad from "../useLoad";

const Stat = ({ value, label, to, attention }) => {
  const className = `stat${attention ? " attention" : ""}`;
  const content = (
    <>
      <b>{typeof value === "number" ? value.toLocaleString("en-IN") : value}</b>
      <span>{label}</span>
    </>
  );
  return to ? (
    <Link className={className} to={to}>
      {content}
    </Link>
  ) : (
    <div className={className}>{content}</div>
  );
};

const Signups = ({ days }) => {
  const highest = Math.max(1, ...days.map(({ count }) => count));
  const total = days.reduce((sum, { count }) => sum + count, 0);
  return (
    <Card title="New members in the last 30 days" extra={`${total.toLocaleString("en-IN")} in total`}>
      <div className="bars" role="img" aria-label={`New members per day, at most ${highest} on one day, ${total} in total`}>
        {days.map(({ date, count }) => (
          <Tooltip key={date} title={`${formatDate(date)}: ${count} ${count === 1 ? "member" : "members"}`}>
            <div>{count > 0 && <i style={{ height: `${Math.max(3, (count / highest) * 100)}%` }} />}</div>
          </Tooltip>
        ))}
      </div>
      <div className="bars-axis">
        <span>{formatDate(days[0].date)}</span>
        <span>Busiest day: {highest}</span>
        <span>Today</span>
      </div>
    </Card>
  );
};

export default function Overview() {
  const { data, error, reload } = useLoad("overview");
  if (!data) {
    return (
      <Page title="Overview" error={error} onRetry={reload}>
        {!error && <Skeleton active paragraph={{ rows: 10 }} />}
      </Page>
    );
  }
  const { members, activity, revenue, reviews, signups } = data;

  return (
    <Page title="Overview" error={error} onRetry={reload}>
      <div className="stack">
        <div className="stats">
          <Stat value={members.pending} label="Waiting for verification" to="/members?status=pending" attention={members.pending > 0} />
          <Stat value={members.total} label="All members" to="/members" />
          <Stat value={members.verified} label="Verified" to="/members?status=verified" />
          <Stat value={members.incomplete} label="Form incomplete" to="/members?status=incomplete" />
          <Stat value={members.joinedWeek} label="Joined in 7 days" to="/members?sort=newest" />
          <Stat value={members.activeToday} label="Active in 24 hours" to="/members?sort=active" />
          <Stat value={members.withPlan} label="With a running plan" to="/members?plan=active" />
          <Stat value={members.kycVerified} label="Aadhaar verified" to="/members?kyc=verified" />
          <Stat value={members.men} label="Men" to="/members?gender=M" />
          <Stat value={members.women} label="Women" to="/members?gender=F" />
        </div>
        <Signups days={signups} />
        <div className="stats">
          <Stat value={activity.interests} label="Interests sent" />
          <Stat value={activity.accepted} label="Interests accepted" />
          <Stat value={activity.messagesWeek} label="Chat messages in 7 days" />
          {revenue.map(({ currency, amount, payments }) => (
            <Stat key={currency} value={formatMoney(amount, currency)} label={`Earned from ${payments} ${payments === 1 ? "payment" : "payments"}`} to="/payments?type=paid" />
          ))}
          <Stat
            value={reviews.count ? reviews.average.toFixed(1) : "–"}
            label={`Average rating (${reviews.count} ${reviews.count === 1 ? "review" : "reviews"})`}
            to="/feedback"
          />
          <Stat value={members.deleted} label="Deleted members" to="/deleted-members" />
        </div>
      </div>
    </Page>
  );
}
