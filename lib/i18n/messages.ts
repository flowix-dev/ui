import commonEn from "./locales/en/common.json";
import navEn from "./locales/en/nav.json";
import authEn from "./locales/en/auth.json";
import dashboardEn from "./locales/en/dashboard.json";
import workflowsEn from "./locales/en/workflows.json";
import executionsEn from "./locales/en/executions.json";
import assistantsEn from "./locales/en/assistants.json";
import chatbotsEn from "./locales/en/chatbots.json";
import chatEn from "./locales/en/chat.json";
import profileEn from "./locales/en/profile.json";
import marketingEn from "./locales/en/marketing.json";
import legalEn from "./locales/en/legal.json";

import commonEs from "./locales/es/common.json";
import navEs from "./locales/es/nav.json";
import authEs from "./locales/es/auth.json";
import dashboardEs from "./locales/es/dashboard.json";
import workflowsEs from "./locales/es/workflows.json";
import executionsEs from "./locales/es/executions.json";
import assistantsEs from "./locales/es/assistants.json";
import chatbotsEs from "./locales/es/chatbots.json";
import chatEs from "./locales/es/chat.json";
import profileEs from "./locales/es/profile.json";
import marketingEs from "./locales/es/marketing.json";
import legalEs from "./locales/es/legal.json";

const en = {
  ...commonEn,
  ...navEn,
  ...authEn,
  ...dashboardEn,
  ...workflowsEn,
  ...executionsEn,
  ...assistantsEn,
  ...chatbotsEn,
  ...chatEn,
  ...profileEn,
  ...marketingEn,
  ...legalEn,
};

const es = {
  ...commonEs,
  ...navEs,
  ...authEs,
  ...dashboardEs,
  ...workflowsEs,
  ...executionsEs,
  ...assistantsEs,
  ...chatbotsEs,
  ...chatEs,
  ...profileEs,
  ...marketingEs,
  ...legalEs,
};

export const dictionaries = { en, es } as const;

export type Dictionary = typeof es;
