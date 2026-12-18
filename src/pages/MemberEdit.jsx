import { useEffect, useMemo, useState } from "react";
import { Alert, App, Button, Card, Col, DatePicker, Form, Grid, Input, InputNumber, Row, Select, Skeleton, Tabs } from "antd";
import { SaveOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import { useParams } from "react-router-dom";
import { admin } from "../api";
import Page from "../components/Page";
import useAction from "../components/useAction";

const YES_NO = [
  { label: "Yes", value: "Y" },
  { label: "No", value: "N" },
];
const NUMBER_OWNER = ["self", "parent", "sibling", "relative", "other"].map((value) => ({ value, label: value[0].toUpperCase() + value.slice(1) }));
const HOROSCOPE_MATCH = [
  { label: "Must", value: "must" },
  { label: "Not necessary", value: "not_necessary" },
];
const COUNT = [0, 1, 2, 3, 4, 5, 6].map((number) => ({ label: String(number), value: String(number) }));

/**
 * Every part of a profile, as the member's own edit screens have it. `list` names a list from the lookup,
 * `options` gives one here; `place` fields are country, state and city that depend on each other.
 */
const SECTIONS = [
  {
    key: "basic",
    title: "Basic",
    source: "basic",
    fields: [
      { name: "height", label: "Height", list: "height" },
      { name: "religion", label: "Religion", list: "religion" },
      { name: "cast", label: "Caste", list: "casts" },
      { name: "motherTongue", label: "Mother tongue", list: "motherTongue" },
      { name: "income", label: "Annual income", list: "income" },
      { name: "residentialStatus", label: "Residential status", list: "residentialStatus" },
      { place: ["country", "state", "city"], label: "Lives in" },
    ],
  },
  {
    key: "critical",
    title: "Birth date & marital status",
    source: "critical",
    note: "Members can change these only once. Admins can change them any time.",
    fields: [
      { name: "dob", label: "Date of birth", type: "date" },
      { name: "maritalStatus", label: "Marital status", list: "maritalStatus" },
      { name: "haveChildren", label: "Has children", options: YES_NO },
    ],
  },
  {
    key: "about",
    title: "About",
    source: "about",
    fields: [
      { name: "description", label: "About me", type: "textarea", max: 1000, wide: true },
      { name: "managedBy", label: "Profile managed by", list: "managedBy" },
      { name: "bodyType", label: "Body type", list: "bodyType" },
      { name: "disability", label: "Disability", list: "disability" },
      { name: "thalassemia", label: "Thalassemia", list: "thalassemia" },
      { name: "hivPositive", label: "HIV positive", options: YES_NO },
    ],
  },
  {
    key: "education",
    title: "Education",
    source: "education",
    fields: [
      { name: "qualification", label: "Highest qualification", list: "qualification" },
      { name: "otherUGDegree", label: "Other degree", max: 80 },
      { name: "school", label: "School", max: 100 },
      { name: "aboutEducation", label: "About education", type: "textarea", max: 500, wide: true },
    ],
  },
  {
    key: "career",
    title: "Career",
    source: "career",
    fields: [
      { name: "employed_in", label: "Employed in", list: "employed_in" },
      { name: "occupation", label: "Occupation", list: "occupation" },
      { name: "organisationName", label: "Organisation", max: 100 },
      { name: "interestedInSettlingAbroad", label: "Settle abroad?", options: YES_NO },
      { name: "linkedInUrl", label: "LinkedIn profile", max: 200, placeholder: "https://www.linkedin.com/in/…" },
      { name: "aboutMyCareer", label: "About career", type: "textarea", max: 500, wide: true },
    ],
  },
  {
    key: "family",
    title: "Family",
    source: "family",
    fields: [
      { name: "fatherName", label: "Father's name", max: 60 },
      { name: "motherName", label: "Mother's name", max: 60 },
      { name: "fatherOccupation", label: "Father's occupation", list: "fathersOccupation" },
      { name: "motherOccupation", label: "Mother's occupation", list: "mothersOccupation" },
      { name: "familyStatus", label: "Family status", list: "familyStatus" },
      { name: "familyValues", label: "Family values", list: "familyValues" },
      { name: "familyType", label: "Family type", list: "familyType" },
      { name: "familyIncome", label: "Family income", list: "income" },
      { name: "brothers", label: "Brothers", options: COUNT },
      { name: "marriedBrothers", label: "Married brothers", options: COUNT },
      { name: "sisters", label: "Sisters", options: COUNT },
      { name: "marriedSisters", label: "Married sisters", options: COUNT },
      { name: "livingWithParents", label: "Lives with parents", list: "livingWithParents" },
      { name: "gothra", label: "Gothra", max: 60 },
      { name: "familyBasedOutOf", label: "Family lives in (country)", list: "countries" },
      { name: "familyOriginallyFrom", label: "Family originally from", max: 80 },
      { name: "aboutMyFamily", label: "About family", type: "textarea", max: 500, wide: true },
    ],
  },
  {
    key: "contact",
    title: "Contact",
    source: "contact",
    note: "The login phone number, name and main email are changed with Edit account on the member page.",
    fields: [
      { name: "email", label: "Email", max: 120, type: "email" },
      { name: "alternateEmail", label: "Other email", max: 120, type: "email" },
      { name: "altMobileNumber", label: "Other phone", max: 20 },
      { name: "landline", label: "Landline", max: 20 },
      { name: "numberBelongsTo", label: "Phone number belongs to", options: NUMBER_OWNER },
    ],
  },
  {
    key: "horoscope",
    title: "Horoscope",
    source: "horoscope",
    fields: [
      { name: "rashi", label: "Rashi", list: "rashi" },
      { name: "nakshatra", label: "Nakshatra", list: "nakshatra" },
      { name: "manglik", label: "Manglik", list: "manglik" },
      { name: "horoscope", label: "Horoscope", list: "horoscopes" },
      { name: "horoscopeMatch", label: "Horoscope match", options: HOROSCOPE_MATCH },
      { name: "timeOfBirth", label: "Time of birth", max: 5, placeholder: "08:30" },
      { place: ["countryOfBirth", "stateOfBirth", "cityOfBirth"], label: "Born in" },
    ],
  },
  {
    key: "lifestyle",
    title: "Lifestyle",
    source: "lifeStyleData",
    fields: [
      { name: "dietaryHabits", label: "Diet", list: "dietaryHabits" },
      { name: "drinkingHabits", label: "Drinking", list: "drinkingHabits" },
      { name: "smokingHabits", label: "Smoking", list: "smokingHabits" },
      { name: "ownAHouse", label: "Owns a house", options: YES_NO },
      { name: "ownACar", label: "Owns a car", options: YES_NO },
      { name: "openToPets", label: "Open to pets", options: YES_NO },
      { name: "languages", label: "Languages", list: "languages", multiple: true },
      { name: "hobbies", label: "Hobbies", list: "hobbies", multiple: true },
      { name: "interest", label: "Interests", list: "interests", multiple: true },
      { name: "favMusic", label: "Music", list: "music", multiple: true },
      { name: "books", label: "Books", list: "books", multiple: true },
      { name: "sports", label: "Sports", list: "sports", multiple: true },
      { name: "cuisine", label: "Cuisine", list: "cuisines", multiple: true },
      { name: "dress", label: "Dress style", list: "dressStyle", multiple: true },
    ],
  },
  {
    key: "preference",
    title: "Partner preference",
    source: "preference",
    fields: [
      { range: "age", label: "Age", list: "age" },
      { range: "height", label: "Height", list: "height" },
      { range: "income", label: "Income", list: "income" },
      { name: "maritalStatus", label: "Marital status", list: "maritalStatus", multiple: true },
      { name: "religion", label: "Religion", list: "religion", multiple: true },
      { name: "cast", label: "Caste", list: "casts", multiple: true },
      { name: "motherTongue", label: "Mother tongue", list: "motherTongue", multiple: true },
      { name: "country", label: "Country", list: "countries", multiple: true },
      { name: "residentialStatus", label: "Residential status", list: "residentialStatus", multiple: true },
      { name: "education", label: "Education", list: "qualification", multiple: true },
      { name: "occupation", label: "Occupation", list: "occupation", multiple: true },
      { name: "manglik", label: "Manglik", list: "manglik", multiple: true },
      { name: "horoscope", label: "Horoscope", list: "horoscopes", multiple: true },
    ],
  },
  {
    key: "srcm",
    title: "Heartfulness ID",
    source: "srcm",
    note: "The ID card photo is uploaded by the member.",
    fields: [
      { name: "srcmIdNumber", label: "Heartfulness / SRCM ID", max: 40 },
      { name: "satsangCentreName", label: "Satsang centre", max: 100 },
      { name: "preceptorsName", label: "Preceptor's name", max: 60 },
      { name: "preceptorsContactNumber", label: "Preceptor's phone", max: 15 },
      { name: "preceptorsEmail", label: "Preceptor's email", max: 120, type: "email" },
    ],
  },
];

const search = { showSearch: true, optionFilterProp: "label", allowClear: true };
const clean = (value) => (value === null ? undefined : value);

/** Values from the server, ready for the form: dates as dayjs, ranges split into min and max. */
function toForm(section, saved = {}) {
  const values = {};
  for (const field of section.fields) {
    if (field.range) {
      values[`${field.range}Min`] = saved[field.range]?.min ?? undefined;
      values[`${field.range}Max`] = saved[field.range]?.max ?? undefined;
    } else if (field.place) {
      field.place.forEach((name) => (values[name] = clean(saved[name])));
    } else if (field.type === "date") {
      values[field.name] = saved[field.name] ? dayjs(saved[field.name]) : undefined;
    } else {
      const value = saved[field.name];
      values[field.name] = field.multiple ? (Array.isArray(value) ? value : []) : clean(value);
    }
  }
  return values;
}

/** The form back to what the server expects. Empty choices are sent as empty, so they can be cleared. */
function fromForm(section, values) {
  const body = {};
  for (const field of section.fields) {
    if (field.range) {
      const min = values[`${field.range}Min`];
      const max = values[`${field.range}Max`];
      if (min !== undefined && min !== null && max !== undefined && max !== null) body[field.range] = { min, max };
    } else if (field.place) {
      field.place.forEach((name) => (body[name] = values[name] ?? ""));
    } else if (field.type === "date") {
      body[field.name] = values[field.name] ? values[field.name].format("YYYY-MM-DD") : undefined;
    } else if (field.multiple) {
      body[field.name] = values[field.name] || [];
    } else {
      const value = values[field.name];
      body[field.name] = typeof value === "string" ? value.trim() : value ?? "";
    }
  }
  return body;
}

/** Country, state and city: the next list loads when the one before is chosen. */
function PlaceFields({ names, label, countries, form }) {
  const [countryName, stateName, cityName] = names;
  const country = Form.useWatch(countryName, form);
  const state = Form.useWatch(stateName, form);
  const [states, setStates] = useState([]);
  const [cities, setCities] = useState([]);

  useEffect(() => {
    let live = true;
    if (country) admin.get("places", { country }).then((answer) => live && setStates(answer.states || [])).catch(() => live && setStates([]));
    return () => {
      live = false;
    };
  }, [country]);

  useEffect(() => {
    let live = true;
    if (state) admin.get("places", { state }).then((answer) => live && setCities(answer.cities || [])).catch(() => live && setCities([]));
    return () => {
      live = false;
    };
  }, [state]);

  return (
    <>
      <Col xs={24} md={8}>
        <Form.Item name={countryName} label={`${label}: country`}>
          <Select {...search} options={countries} onChange={() => form.setFieldsValue({ [stateName]: undefined, [cityName]: undefined })} />
        </Form.Item>
      </Col>
      <Col xs={24} md={8}>
        <Form.Item name={stateName} label="State">
          <Select {...search} options={country ? states : []} disabled={!country} onChange={() => form.setFieldsValue({ [cityName]: undefined })} />
        </Form.Item>
      </Col>
      <Col xs={24} md={8}>
        <Form.Item name={cityName} label="City">
          <Select {...search} options={state ? cities : []} disabled={!state} />
        </Form.Item>
      </Col>
    </>
  );
}

function SectionForm({ section, saved, lists, memberId, onSaved }) {
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const { run, busy } = useAction();
  // Saving one tab reloads all values: only a tab whose values really changed is filled in again,
  // so unsaved changes in the other tabs stay.
  const savedText = JSON.stringify(saved);
  const initial = useMemo(() => toForm(section, JSON.parse(savedText)), [section, savedText]);

  useEffect(() => {
    form.resetFields();
    form.setFieldsValue(initial);
  }, [form, initial]);

  // Only what the admin changed is sent: everything else stays exactly as the member saved it
  const submit = async (values) => {
    const before = fromForm(section, initial);
    const changes = Object.fromEntries(Object.entries(fromForm(section, values)).filter(([name, value]) => JSON.stringify(value) !== JSON.stringify(before[name])));
    if (!Object.keys(changes).length) return message.info("Nothing was changed.");
    let answer;
    if (await run(async () => (answer = await admin.patch(`members/${memberId}/edit/${section.key}`, changes)))) onSaved(answer);
  };

  const optionsOf = (field) => field.options || lists[field.list] || [];

  return (
    <Form form={form} layout="vertical" onFinish={submit} initialValues={initial}>
      {section.note && <Alert type="info" showIcon message={section.note} style={{ marginBottom: 16 }} />}
      <Row gutter={16}>
        {section.fields.map((field) => {
          if (field.place) return <PlaceFields key={field.place[0]} names={field.place} label={field.label} countries={lists.countries} form={form} />;
          if (field.range) {
            return (
              <Col xs={24} md={12} key={field.range}>
                <Form.Item label={field.label} style={{ marginBottom: 0 }}>
                  <Row gutter={8}>
                    <Col span={12}>
                      <Form.Item name={`${field.range}Min`}>
                        <Select {...search} placeholder="From" options={optionsOf(field)} />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item
                        name={`${field.range}Max`}
                        dependencies={[`${field.range}Min`]}
                        rules={[
                          ({ getFieldValue }) => ({
                            validator: (_, max) =>
                              max === undefined || max === null || getFieldValue(`${field.range}Min`) === undefined || Number(max) >= Number(getFieldValue(`${field.range}Min`))
                                ? Promise.resolve()
                                : Promise.reject(new Error("Must not be below From.")),
                          }),
                        ]}
                      >
                        <Select {...search} placeholder="To" options={optionsOf(field)} />
                      </Form.Item>
                    </Col>
                  </Row>
                </Form.Item>
              </Col>
            );
          }
          const rules = field.type === "email" ? [{ type: "email", message: "Please enter a valid email." }] : [];
          let input;
          if (field.type === "textarea") input = <Input.TextArea autoSize={{ minRows: 3, maxRows: 10 }} maxLength={field.max} showCount />;
          else if (field.type === "date") input = <DatePicker format="DD MMM YYYY" style={{ width: "100%" }} disabledDate={(day) => day && day.isAfter(dayjs().subtract(18, "year"))} />;
          else if (field.type === "number") input = <InputNumber style={{ width: "100%" }} />;
          else if (field.list || field.options) input = <Select {...search} mode={field.multiple ? "multiple" : undefined} maxTagCount="responsive" options={optionsOf(field)} />;
          else input = <Input maxLength={field.max} placeholder={field.placeholder} />;
          return (
            <Col xs={24} md={field.wide || field.multiple ? 24 : 12} lg={field.wide ? 24 : field.multiple ? 12 : 8} key={field.name}>
              <Form.Item name={field.name} label={field.label} rules={rules}>
                {input}
              </Form.Item>
            </Col>
          );
        })}
      </Row>
      <Button type="primary" htmlType="submit" icon={<SaveOutlined />} loading={busy}>
        Save {section.title.toLowerCase()}
      </Button>
    </Form>
  );
}

/** One page to fill in or correct every part of a member's profile for them. */
export default function MemberEdit() {
  const { id } = useParams();
  const { message } = App.useApp();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [tab, setTab] = useState("basic");
  // Eleven parts: a column of tabs on wide screens, a list to choose from on phones and tablets
  const wide = Grid.useBreakpoint().xl === true;

  const load = async () => {
    setError(null);
    try {
      setData(await admin.get(`members/${id}/edit`));
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    load();
    // Loads again only for another member
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const lists = useMemo(() => ({ ...(data?.lookup || {}), countries: data?.countries || [] }), [data]);
  const savedOf = (section) => (section.source === "preference" ? data?.preference : section.source === "srcm" ? data?.srcm : data?.profile?.[section.source]) || {};

  const onSaved = (answer) => {
    if (answer?.profile) setData(answer);
    else message.info("Saved. Reload the page to see the latest values.");
  };

  const name = data?.profile?.basic?.name;
  return (
    <Page title={name ? `Edit ${name}` : "Edit profile"} subtitle="Change any part of the member's profile. Each tab is saved on its own." back={`/members/${id}`} error={error} onRetry={load}>
      {!data ? (
        !error && <Skeleton active paragraph={{ rows: 10 }} />
      ) : (
        <Card className="panel member-edit">
          {!wide && (
            <Select
              className="member-edit-picker"
              value={tab}
              onChange={setTab}
              options={SECTIONS.map((section) => ({ value: section.key, label: section.title }))}
              aria-label="Part of the profile"
              style={{ width: "100%", marginBottom: 16 }}
            />
          )}
          <Tabs
            renderTabBar={wide ? undefined : () => null}
            activeKey={tab}
            onChange={setTab}
            tabPosition="left"
            items={SECTIONS.map((section) => ({
              key: section.key,
              label: section.title,
              children: <SectionForm section={section} saved={savedOf(section)} lists={lists} memberId={id} onSaved={onSaved} />,
            }))}
          />
        </Card>
      )}
    </Page>
  );
}
