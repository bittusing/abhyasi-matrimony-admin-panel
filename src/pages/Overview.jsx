import { useState } from "react";
import { Alert, Button, Card, Empty, Segmented, Skeleton, Table, Tooltip } from "antd";
import {
  ArrowRightOutlined,
  CrownOutlined,
  HeartOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
  StarOutlined,
  TeamOutlined,
  ThunderboltOutlined,
  TrophyOutlined,
  UserDeleteOutlined,
} from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { MemberCell, StatCard } from "../components/bits";
import MoneySummary from "../components/MoneySummary";
import Page from "../components/Page";
import useCounts from "../components/useCounts";
import { formatDate, percent, plural, profileCode, timeAgo } from "../format";
import useLoad from "../useLoad";

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};
const today = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const shortDay = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" });

/** A round step for the value axis: 1, 2, 5, 10, 20, 50 ... */
const niceStep = (raw) => {
  const power = 10 ** Math.floor(Math.log10(raw));
  const unit = raw / power;
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power;
};

function SignupsChart({ days }) {
  const [view, setView] = useState("chart");
  const highest = Math.max(...days.map(({ count }) => count), 0);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const step = Math.max(1, niceStep(Math.max(highest, 1) / 4));
  const top = Math.max(step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, index) => index * step);

  return (
    <Card
      className="panel"
      title="New members"
      extra={
        <Segmented
          size="small"
          value={view}
          onChange={setView}
          options={[
            { value: "chart", label: "Chart" },
            { value: "table", label: "Table" },
          ]}
        />
      }
    >
      <div className="chart-summary">
        <div>
          <b>{total.toLocaleString("en-IN")}</b>
          <span>in the last 30 days</span>
        </div>
        <div>
          <b>{(total / days.length).toFixed(1)}</b>
          <span>a day on average</span>
        </div>
        <div>
          <b>{highest.toLocaleString("en-IN")}</b>
          <span>on the busiest day</span>
        </div>
      </div>
      {view === "chart" ? (
        <div className="chart" role="img" aria-label={`New members per day for 30 days: ${total} in total, at most ${highest} on one day.`}>
          <div className="chart-plot">
            {ticks.map((tick) => (
              <div key={tick} className={`chart-gridline${tick === 0 ? " base" : ""}`} style={{ bottom: `${(tick / top) * 100}%` }}>
                <span>{tick}</span>
              </div>
            ))}
            <div className="chart-bars">
              {days.map(({ date, count }) => (
                <Tooltip key={date} title={`${formatDate(date)}: ${plural(count, "new member")}`}>
                  <div className="chart-col">{count > 0 && <i style={{ height: `${(count / top) * 100}%` }} />}</div>
                </Tooltip>
              ))}
            </div>
          </div>
          <div className="chart-axis" aria-hidden="true">
            {days.map(({ date }, index) => (
              <span key={date}>{index % 7 === 0 || index === days.length - 1 ? shortDay.format(new Date(date)) : ""}</span>
            ))}
          </div>
        </div>
      ) : (
        <Table
          size="small"
          rowKey="date"
          pagination={false}
          scroll={{ y: 236 }}
          dataSource={[...days].reverse()}
          columns={[
            { title: "Day", dataIndex: "date", render: formatDate },
            { title: "New members", dataIndex: "count", align: "right" },
          ]}
        />
      )}
    </Card>
  );
}

function StatusMix({ members }) {
  const rows = [
    { label: "Verified", value: members.verified, tone: "good", to: "/members?status=verified" },
    { label: "Waiting for verification", value: members.pending, tone: "warning", to: "/verification" },
    { label: "Form incomplete", value: members.incomplete, tone: "neutral", to: "/members?status=incomplete" },
  ];
  const sexes = [
    { label: "Men", value: members.men, series: 1, to: "/members?gender=M" },
    { label: "Women", value: members.women, series: 2, to: "/members?gender=F" },
  ];
  const known = members.men + members.women;
  return (
    <Card className="panel" title="Members at a glance">
      <div className="stacked-bar" role="img" aria-label={rows.map(({ label, value }) => `${label}: ${value}`).join(", ")}>
        {rows.map(({ label, value, tone }) => value > 0 && <span key={label} className={`seg-${tone}`} style={{ flexGrow: value }} />)}
      </div>
      <ul className="legend-list">
        {rows.map(({ label, value, tone, to }) => (
          <li key={label}>
            <Link to={to} className="legend-row">
              <i className={`dot seg-${tone}`} aria-hidden="true" />
              <span>{label}</span>
              <b>{value.toLocaleString("en-IN")}</b>
              <em>{percent(value, members.total)}%</em>
            </Link>
          </li>
        ))}
      </ul>
      <div className="section-label">Men and women</div>
      <div className="stacked-bar" role="img" aria-label={sexes.map(({ label, value }) => `${label}: ${value}`).join(", ")}>
        {sexes.map(({ label, value, series }) => value > 0 && <span key={label} className={`seg-${series}`} style={{ flexGrow: value }} />)}
      </div>
      <ul className="legend-list">
        {sexes.map(({ label, value, series, to }) => (
          <li key={label}>
            <Link to={to} className="legend-row">
              <i className={`dot seg-${series}`} aria-hidden="true" />
              <span>{label}</span>
              <b>{value.toLocaleString("en-IN")}</b>
              <em>{percent(value, known)}%</em>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function MemberList({ title, params, empty, action, more }) {
  const { data, loading } = useLoad("members", params);
  return (
    <Card className="panel" title={title} extra={<Link to={more}>See all <ArrowRightOutlined /></Link>}>
      {!data && loading ? (
        <Skeleton active avatar paragraph={{ rows: 3 }} />
      ) : !data?.members?.length ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={empty} />
      ) : (
        <ul className="mini-list">
          {data.members.map((member) => (
            <li key={member._id}>
              <MemberCell member={member} sub={`${profileCode(member.heartsId)} · joined ${timeAgo(member.createdAt)}`} />
              {action(member)}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

const MiniStat = ({ icon, label, value, note, to }) => {
  const body = (
    <>
      <span className="label">
        {icon} {label}
      </span>
      <b>{typeof value === "number" ? value.toLocaleString("en-IN") : value}</b>
      {note && <small>{note}</small>}
    </>
  );
  return to ? (
    <Link className="mini-stat" to={to}>
      {body}
    </Link>
  ) : (
    <div className="mini-stat">{body}</div>
  );
};

export default function Overview() {
  const navigate = useNavigate();
  const { data, error, reload } = useLoad("overview");
  const counts = useCounts();
  const title = `${greeting()}, Admin`;
  const subtitle = `${today.format(new Date())}. Here is what is happening on Abhyasi Matrimony.`;

  if (!data) {
    return (
      <Page title={title} subtitle={subtitle} error={error} onRetry={reload}>
        {!error && <Skeleton active paragraph={{ rows: 12 }} />}
      </Page>
    );
  }
  const { members, activity, reviews, signups } = data;
  const waitingReports = (data.openReports || 0) + (data.blockReports || 0);

  return (
    <Page
      title={title}
      subtitle={subtitle}
      error={error}
      onRetry={reload}
      extra={
        members.pending > 0 && (
          <Button type="primary" icon={<SafetyCertificateOutlined />} onClick={() => navigate("/verification")}>
            Review {plural(members.pending, "profile")}
          </Button>
        )
      }
    >
      <div className="stack">
        {waitingReports > 0 && (
          <Alert
            type="warning"
            showIcon
            message={`${plural(waitingReports, "member report")} waiting`}
            description={`${plural(data.openReports || 0, "report")} and ${plural(data.blockReports || 0, "block")}. Answer every report within 24 hours.`}
            action={
              <Button type="primary" onClick={() => navigate("/reports")}>
                Review reports
              </Button>
            }
          />
        )}
        <div className="grid grid-4">
          <StatCard icon={<TeamOutlined />} label="All members" value={members.total} hint={`+${members.joinedWeek.toLocaleString("en-IN")} in the last 7 days`} to="/members" />
          <StatCard
            icon={<SafetyCertificateOutlined />}
            tone="amber"
            label="Waiting for verification"
            value={members.pending}
            hint={members.pending ? "Review them now" : "All caught up"}
            to="/verification"
            attention={members.pending > 0}
          />
          <StatCard icon={<CrownOutlined />} tone="violet" label="Running plans" value={members.withPlan} hint={`${percent(members.withPlan, members.verified)}% of verified members`} to="/members?plan=active" />
          <StatCard icon={<ThunderboltOutlined />} tone="green" label="Active in 24 hours" value={members.activeToday} hint="Members who used the site or app" to="/members?sort=active" />
        </div>

        <MoneySummary withRecent />

        <div className="grid grid-main">
          <SignupsChart days={signups} />
          <StatusMix members={members} />
        </div>

        <div className="grid grid-3">
          <MemberList
            title="Waiting for verification"
            params={{ status: "pending", sort: "oldest", limit: 5 }}
            empty="No profile is waiting. All caught up."
            more="/verification"
            action={(member) => (
              <Button size="small" onClick={() => navigate(`/verification?id=${member._id}`)}>
                Review
              </Button>
            )}
          />
          <MemberList
            title="Newest members"
            params={{ sort: "newest", limit: 5 }}
            empty="No member yet."
            more="/members"
            action={(member) => <span className="faint small nowrap">{member.isVerified ? "Verified" : "Not verified"}</span>}
          />
          <Card className="panel" title="Activity">
            <div className="mini-stats">
              <MiniStat icon={<HeartOutlined />} label="Interests sent" value={activity.interests} to="/interests" />
              <MiniStat
                icon={<HeartOutlined />}
                label="Accepted"
                value={activity.accepted}
                note={`${percent(activity.accepted, activity.interests)}% of all interests`}
                to="/interests?status=accept"
              />
              <MiniStat icon={<MessageOutlined />} label="Chat messages" value={activity.messagesWeek} note="in 7 days" />
              <MiniStat
                icon={<StarOutlined />}
                label="Average rating"
                value={reviews.count ? reviews.average.toFixed(1) : "–"}
                note={plural(reviews.count, "review")}
                to="/feedback"
              />
              <MiniStat icon={<TrophyOutlined />} label="Stories waiting" value={counts.pendingStories} to="/success-stories" />
              <MiniStat icon={<UserDeleteOutlined />} label="Deleted members" value={members.deleted} to="/deleted-members" />
            </div>
          </Card>
        </div>
      </div>
    </Page>
  );
}
