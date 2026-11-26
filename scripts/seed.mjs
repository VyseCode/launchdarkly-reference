import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/launchdarkly_ref";
const DB_NAME = "launchdarkly_ref";

function assertSafeDatabase(uri) {
  const match = uri.match(/\/([^/?]+)(\?|$)/);
  const name = match ? match[1] : "";
  if (name !== DB_NAME) {
    throw new Error(`Refusing to seed database "${name}". Expected "${DB_NAME}".`);
  }
}

assertSafeDatabase(URI);

const userSchema = new mongoose.Schema(
  { name: String, email: { type: String, unique: true, lowercase: true }, password: String },
  { timestamps: true },
);

const projectSchema = new mongoose.Schema(
  {
    name: String,
    key: { type: String, unique: true, lowercase: true },
    description: String,
    owner: mongoose.Schema.Types.ObjectId,
    members: [mongoose.Schema.Types.ObjectId],
  },
  { timestamps: true },
);
projectSchema.index({ members: 1, updatedAt: -1 });

const environmentSchema = new mongoose.Schema(
  {
    project: mongoose.Schema.Types.ObjectId,
    name: String,
    label: String,
    sdkKey: { type: String, unique: true },
  },
  { timestamps: true },
);
environmentSchema.index({ project: 1, name: 1 }, { unique: true });

const flagSchema = new mongoose.Schema(
  {
    project: mongoose.Schema.Types.ObjectId,
    key: { type: String, lowercase: true },
    name: String,
    description: String,
    type: String,
    variations: [{ name: String, value: mongoose.Schema.Types.Mixed }],
    defaultVariationIndex: Number,
    on: Boolean,
    archived: Boolean,
    tags: [String],
    rules: [
      {
        attribute: String,
        operator: String,
        values: [String],
        variationIndex: Number,
        enabled: Boolean,
      },
    ],
    rollout: { enabled: Boolean, percentage: Number, variationIndex: Number },
    owner: mongoose.Schema.Types.ObjectId,
  },
  { timestamps: true },
);
flagSchema.index({ project: 1, key: 1 }, { unique: true });
flagSchema.index({ project: 1, archived: 1, updatedAt: -1 });
flagSchema.index({ project: 1, tags: 1 });
flagSchema.index({ name: "text", key: "text", description: "text" });

const statSchema = new mongoose.Schema(
  {
    flag: mongoose.Schema.Types.ObjectId,
    environment: mongoose.Schema.Types.ObjectId,
    total: Number,
    counts: mongoose.Schema.Types.Mixed,
    recent: [{ userKey: String, variationIndex: Number, reason: String, at: Date }],
  },
  { timestamps: true },
);
statSchema.index({ flag: 1, environment: 1 }, { unique: true });

const auditSchema = new mongoose.Schema(
  {
    project: mongoose.Schema.Types.ObjectId,
    flag: mongoose.Schema.Types.ObjectId,
    actor: mongoose.Schema.Types.ObjectId,
    action: String,
    summary: String,
  },
  { timestamps: true },
);
auditSchema.index({ project: 1, createdAt: -1 });
auditSchema.index({ flag: 1, createdAt: -1 });

const User = mongoose.model("User", userSchema);
const Project = mongoose.model("Project", projectSchema);
const Environment = mongoose.model("Environment", environmentSchema);
const Flag = mongoose.model("Flag", flagSchema);
const FlagStat = mongoose.model("FlagStat", statSchema);
const AuditLog = mongoose.model("AuditLog", auditSchema);

const environments = [
  { projectKey: "checkout-experience", name: "development", label: "Local & dev QA", sdkKey: "sdk-checkout-dev-4f8c21ab" },
  { projectKey: "checkout-experience", name: "staging", label: "Release candidate", sdkKey: "sdk-checkout-stg-91bd7e02" },
  { projectKey: "checkout-experience", name: "production", label: "Live traffic", sdkKey: "sdk-checkout-prod-c3a05f6d" },
  { projectKey: "mobile-onboarding", name: "development", label: "Developer builds", sdkKey: "sdk-onboard-dev-62de4a11" },
  { projectKey: "mobile-onboarding", name: "staging", label: "TestFlight", sdkKey: "sdk-onboard-stg-b7f0193c" },
  { projectKey: "mobile-onboarding", name: "production", label: "App Store", sdkKey: "sdk-onboard-prod-e2048bc5" },
  { projectKey: "search-ranking", name: "development", label: "Ranking lab", sdkKey: "sdk-search-dev-18ac6f42" },
  { projectKey: "search-ranking", name: "staging", label: "Shadow traffic", sdkKey: "sdk-search-stg-d9301b7e" },
  { projectKey: "search-ranking", name: "production", label: "Live search", sdkKey: "sdk-search-prod-77e4c2a9" },
];

function flagDefinitions(projectByKey, ada) {
  const checkout = projectByKey["checkout-experience"]._id;
  const onboarding = projectByKey["mobile-onboarding"]._id;
  const search = projectByKey["search-ranking"]._id;

  return [
    {
      project: checkout,
      key: "new-checkout-flow",
      name: "New checkout flow",
      description: "Rolls out the single-page checkout with a staged percentage ramp.",
      type: "boolean",
      variations: [{ name: "Classic", value: false }, { name: "Single page", value: true }],
      defaultVariationIndex: 0,
      on: true,
      archived: false,
      tags: ["checkout", "revenue"],
      rules: [
        { attribute: "plan", operator: "equals", values: ["enterprise"], variationIndex: 1, enabled: true },
        { attribute: "country", operator: "in", values: ["us", "ca"], variationIndex: 1, enabled: true },
      ],
      rollout: { enabled: true, percentage: 35, variationIndex: 1 },
    },
    {
      project: checkout,
      key: "checkout-cta-copy",
      name: "Checkout button copy",
      description: "Tests a more direct call to action on the pay button.",
      type: "string",
      variations: [{ name: "Original", value: "Complete your purchase" }, { name: "Direct", value: "Pay now" }],
      defaultVariationIndex: 0,
      on: true,
      archived: false,
      tags: ["checkout", "experiment"],
      rules: [
        { attribute: "email", operator: "contains", values: ["@beta.", "+beta"], variationIndex: 1, enabled: true },
      ],
      rollout: { enabled: false, percentage: 0, variationIndex: 0 },
    },
    {
      project: checkout,
      key: "max-cart-items",
      name: "Cart size limit",
      description: "Raises the maximum number of items allowed in one cart.",
      type: "number",
      variations: [{ name: "Current", value: 20 }, { name: "Expanded", value: 50 }],
      defaultVariationIndex: 0,
      on: true,
      archived: false,
      tags: ["checkout", "limits"],
      rules: [],
      rollout: { enabled: true, percentage: 50, variationIndex: 1 },
    },
    {
      project: checkout,
      key: "promo-banner-config",
      name: "Promo banner configuration",
      description: "Configurable banner theme and message shown at the top of the cart.",
      type: "json",
      variations: [
        { name: "Standard", value: { theme: "slate", message: "Free shipping on orders over $50", cta: null } },
        { name: "Holiday", value: { theme: "berry", message: "Holiday sale: 20% off everything", cta: "Shop the sale" } },
      ],
      defaultVariationIndex: 0,
      on: true,
      archived: false,
      tags: ["checkout", "merchandising"],
      rules: [
        { attribute: "plan", operator: "equals", values: ["enterprise"], variationIndex: 1, enabled: true },
      ],
      rollout: { enabled: false, percentage: 0, variationIndex: 0 },
    },
    {
      project: checkout,
      key: "express-shipping",
      name: "Express shipping option",
      description: "Adds a two-day shipping option at the payment step.",
      type: "boolean",
      variations: [{ name: "Hidden", value: false }, { name: "Visible", value: true }],
      defaultVariationIndex: 0,
      on: false,
      archived: false,
      tags: ["checkout", "shipping"],
      rules: [
        { attribute: "country", operator: "equals", values: ["us"], variationIndex: 1, enabled: true },
      ],
      rollout: { enabled: false, percentage: 0, variationIndex: 0 },
    },
    {
      project: checkout,
      key: "legacy-pay-button",
      name: "Legacy payment button",
      description: "Deprecated payment control kept for rollback only. Do not enable.",
      type: "boolean",
      variations: [{ name: "Disabled", value: false }, { name: "Enabled", value: true }],
      defaultVariationIndex: 0,
      on: true,
      archived: true,
      tags: ["checkout", "legacy"],
      rules: [],
      rollout: { enabled: false, percentage: 0, variationIndex: 0 },
    },
    {
      project: onboarding,
      key: "onboarding-steps",
      name: "Onboarding step count",
      description: "Shortens the mobile onboarding checklist for returning users.",
      type: "number",
      variations: [{ name: "Full", value: 6 }, { name: "Condensed", value: 3 }],
      defaultVariationIndex: 0,
      on: true,
      archived: false,
      tags: ["onboarding", "mobile"],
      rules: [
        { attribute: "plan", operator: "in", values: ["pro", "enterprise"], variationIndex: 1, enabled: true },
      ],
      rollout: { enabled: false, percentage: 0, variationIndex: 0 },
    },
    {
      project: onboarding,
      key: "welcome-headline",
      name: "Welcome headline experiment",
      description: "Alternative headline on the first launch screen.",
      type: "string",
      variations: [{ name: "Control", value: "Welcome to Flagship" }, { name: "Variant", value: "Your workspace is ready" }],
      defaultVariationIndex: 0,
      on: false,
      archived: false,
      tags: ["onboarding", "experiment"],
      rules: [],
      rollout: { enabled: false, percentage: 0, variationIndex: 0 },
    },
    {
      project: search,
      key: "ranking-v2",
      name: "Ranking model v2",
      description: "New relevance model ramping through shadow and live traffic.",
      type: "boolean",
      variations: [{ name: "Baseline", value: false }, { name: "Model v2", value: true }],
      defaultVariationIndex: 0,
      on: true,
      archived: false,
      tags: ["search", "ml"],
      rules: [
        { attribute: "plan", operator: "equals", values: ["enterprise"], variationIndex: 1, enabled: true },
      ],
      rollout: { enabled: true, percentage: 70, variationIndex: 1 },
    },
  ].map((flag) => ({ ...flag, owner: ada._id, description: flag.description ?? "" }));
}

async function main() {
  await mongoose.connect(URI);
  await Promise.all([
    User.createIndexes(),
    Project.createIndexes(),
    Environment.createIndexes(),
    Flag.createIndexes(),
    FlagStat.createIndexes(),
    AuditLog.createIndexes(),
  ]);

  await Promise.all([
    FlagStat.deleteMany({}),
    AuditLog.deleteMany({}),
    Flag.deleteMany({}),
    Environment.deleteMany({}),
    Project.deleteMany({}),
    User.deleteMany({}),
  ]);

  const password = await bcrypt.hash("password123", 12);
  const users = await User.create([
    { name: "Ada Okafor", email: "admin@flagship.dev", password },
    { name: "Ravi Menon", email: "viewer@flagship.dev", password },
    { name: "Mira Chen", email: "outsider@flagship.dev", password },
  ]);
  const [ada, ravi] = users;

  const projects = await Project.create([
    {
      name: "Checkout Experience",
      key: "checkout-experience",
      description: "Everything from cart to confirmation, including experiments on the pay flow.",
      owner: ada._id,
      members: [ada._id, ravi._id],
    },
    {
      name: "Mobile Onboarding",
      key: "mobile-onboarding",
      description: "First-run experience for the iOS and Android apps.",
      owner: ravi._id,
      members: [ada._id, ravi._id],
    },
    {
      name: "Search Ranking",
      key: "search-ranking",
      description: "Relevance models and result ranking for the search product.",
      owner: ada._id,
      members: [ada._id],
    },
  ]);
  const projectByKey = Object.fromEntries(projects.map((project) => [project.key, project]));

  const envDocs = await Environment.create(
    environments.map((env) => ({ ...env, project: projectByKey[env.projectKey]._id })),
  );
  const envByKey = Object.fromEntries(envDocs.map((env) => [`${env.project}:${env.name}`, env]));

  const flags = await Flag.create(flagDefinitions(projectByKey, ada));
  const flagByKey = Object.fromEntries(flags.map((flag) => [flag.key, flag]));

  const envNames = ["development", "production"];
  const statDocs = [];
  for (const flag of flags) {
    for (const [envIndex, envName] of envNames.entries()) {
      const environment = envByKey[`${flag.project}:${envName}`];
      const primaryCount = 120 + ((flag.key.length * 37 + envIndex * 53) % 380);
      const secondaryCount = 20 + ((flag.key.length * 11 + envIndex * 29) % 160);
      const now = Date.now();
      statDocs.push({
        flag: flag._id,
        environment: environment._id,
        total: primaryCount + secondaryCount,
        counts: { 0: primaryCount, 1: secondaryCount },
        recent: [
          {
            userKey: "user-1042",
            variationIndex: 0,
            reason: "default",
            at: new Date(now - 1000 * 60 * 4),
          },
          {
            userKey: "user-2087",
            variationIndex: 1,
            reason: "targeting-rule",
            at: new Date(now - 1000 * 60 * 11),
          },
          {
            userKey: "user-3315",
            variationIndex: 1,
            reason: "rollout",
            at: new Date(now - 1000 * 60 * 26),
          },
        ],
      });
    }
  }
  await FlagStat.create(statDocs);

  const auditDocs = [
    { key: "new-checkout-flow", action: "flag.created", summary: "Created the single-page checkout rollout flag." },
    { key: "new-checkout-flow", action: "rule.added", summary: "Target enterprise plans with the single-page flow." },
    { key: "new-checkout-flow", action: "rollout.updated", summary: "Started a 35% ramp for the single-page flow." },
    { key: "checkout-cta-copy", action: "flag.enabled", summary: "Enabled the direct call-to-action experiment." },
    { key: "checkout-cta-copy", action: "flag.updated", summary: "Target beta-tester email addresses." },
    { key: "max-cart-items", action: "rollout.updated", summary: "Set the expanded cart limit to 50% of traffic." },
    { key: "promo-banner-config", action: "flag.created", summary: "Added the configurable holiday promo banner." },
    { key: "express-shipping", action: "flag.disabled", summary: "Turned off express shipping while the carrier API is unavailable." },
    { key: "legacy-pay-button", action: "flag.archived", summary: "Archived the deprecated payment button after migration." },
    { key: "onboarding-steps", action: "rule.added", summary: "Shortened onboarding for pro and enterprise plans." },
    { key: "welcome-headline", action: "flag.created", summary: "Queued the welcome headline experiment." },
    { key: "ranking-v2", action: "rollout.updated", summary: "Increased ranking model v2 to 70% of search traffic." },
  ].map((entry, index) => ({
    project: flagByKey[entry.key].project,
    flag: flagByKey[entry.key]._id,
    actor: index % 3 === 0 ? ravi._id : ada._id,
    action: entry.action,
    summary: entry.summary,
  }));
  await AuditLog.create(auditDocs);

  console.log(
    `Seeded ${users.length} users, ${projects.length} projects, ${envDocs.length} environments, ` +
      `${flags.length} flags, ${statDocs.length} flag stats, ${auditDocs.length} audit entries.`,
  );
  console.log("Demo logins: admin@flagship.dev / password123, viewer@flagship.dev / password123");
  console.log("Example SDK key: sdk-checkout-prod-c3a05f6d");
  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
