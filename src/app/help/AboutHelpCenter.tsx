import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  Compass,
  Database,
  HelpCircle,
  History,
  Info,
  ListChecks,
  Search,
  Wrench,
  X,
} from 'lucide-react';
import { useMemo, useState, type ReactNode } from 'react';
import { APP_INFO, CHANGELOG_ENTRIES } from './appInfo';
import {
  DATA_STORAGE_GUIDE,
  FAQ_ITEMS,
  GETTING_STARTED_CONTENT,
  MODULE_GUIDES,
  TROUBLESHOOTING_ITEMS,
  WORKFLOW_GUIDES,
  type ModuleGuide,
} from './helpContent';

export type HelpSectionId =
  | 'getting-started'
  | 'user-guide'
  | 'workflows'
  | 'storage'
  | 'faqs'
  | 'troubleshooting'
  | 'changelog'
  | 'about';

const HELP_SECTIONS: Array<{
  id: HelpSectionId;
  label: string;
  icon: typeof Compass;
}> = [
  { id: 'getting-started', label: 'Getting Started', icon: Compass },
  { id: 'user-guide', label: 'User Guide', icon: BookOpen },
  { id: 'workflows', label: 'Workflows', icon: ListChecks },
  { id: 'storage', label: 'Data & Storage', icon: Database },
  { id: 'faqs', label: 'FAQs', icon: HelpCircle },
  { id: 'troubleshooting', label: 'Troubleshooting', icon: Wrench },
  { id: 'changelog', label: "What's New", icon: History },
  { id: 'about', label: 'About LifeOS', icon: Info },
];

function HelpCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4">
      <div className="space-y-1">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
        {subtitle && (
          <p className="text-sm text-slate-600 dark:text-slate-400">{subtitle}</p>
        )}
      </div>
      {children}
    </div>
  );
}

function NumberedSteps({ steps }: { steps: string[] }) {
  return (
    <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
      {steps.map((step, index) => (
        <li key={step} className="flex items-start gap-2.5">
          <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/60 text-xs font-semibold text-blue-700 dark:text-blue-300 mt-0.5">
            {index + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  );
}

function FaqAccordion({
  question,
  answer,
  defaultOpen = false,
}: {
  question: string;
  answer: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left text-sm font-medium text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
      >
        <span>{question}</span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <div className="px-4 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800">
          {answer}
        </div>
      )}
    </div>
  );
}

function ModuleGuideView({ guide }: { guide: ModuleGuide }) {
  return (
    <HelpCard title={guide.title} subtitle={guide.navLabel}>
      <div className="space-y-4 text-sm text-slate-700 dark:text-slate-300">
        <div>
          <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1">Purpose</h4>
          <p className="text-slate-600 dark:text-slate-400">{guide.purpose}</p>
        </div>

        <div>
          <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1.5">
            Available Features
          </h4>
          <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400">
            {guide.features.map((feat) => (
              <li key={feat}>{feat}</li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-1.5">
            How to Use Each Feature
          </h4>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {guide.howToUse.map((item) => (
              <div
                key={item.feature}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-3"
              >
                <p className="font-medium text-slate-900 dark:text-slate-100 text-xs mb-1">
                  {item.feature}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400">{item.instructions}</p>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
            Step-by-Step Instructions
          </h4>
          <NumberedSteps steps={guide.steps} />
        </div>

        <div className="rounded-lg border border-blue-200 dark:border-blue-900/60 bg-blue-50 dark:bg-blue-950/30 px-3.5 py-2.5 text-xs text-blue-900 dark:text-blue-200">
          <span className="font-semibold">Practical Example: </span>
          {guide.example}
        </div>
      </div>
    </HelpCard>
  );
}

export function AboutHelpCenter() {
  const [activeSection, setActiveSection] = useState<HelpSectionId>('getting-started');
  const [activeModuleId, setActiveModuleId] = useState<ModuleGuide['id']>('physical');
  const [searchQuery, setSearchQuery] = useState('');

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const searchResults = useMemo(() => {
    if (!normalizedQuery) return null;

    const modules = MODULE_GUIDES.filter((m) =>
      [m.title, m.purpose, ...m.features, ...m.steps, m.example]
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery),
    );
    const workflows = WORKFLOW_GUIDES.filter((w) =>
      [w.title, w.summary, ...w.steps].join(' ').toLowerCase().includes(normalizedQuery),
    );
    const faqs = FAQ_ITEMS.filter((f) =>
      `${f.question} ${f.answer}`.toLowerCase().includes(normalizedQuery),
    );
    const troubleshooting = TROUBLESHOOTING_ITEMS.filter((t) =>
      [t.issue, ...t.causes, ...t.solutions, t.caution ?? '']
        .join(' ')
        .toLowerCase()
        .includes(normalizedQuery),
    );

    return { modules, workflows, faqs, troubleshooting };
  }, [normalizedQuery]);

  const currentModule =
    MODULE_GUIDES.find((guide) => guide.id === activeModuleId) ?? MODULE_GUIDES[0];

  const platformInfo =
    typeof navigator !== 'undefined' ? navigator.userAgent : 'Browser / PWA Environment';

  return (
    <div className="space-y-6">
      {/* Search bar */}
      <div className="relative max-w-md">
        <Search
          className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search guides, FAQs, troubleshooting..."
          aria-label="Search About and Help Center"
          className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 pl-9 pr-9 py-2 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            aria-label="Clear help search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Search Results Mode */}
      {searchResults ? (
        <div className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Showing matches for &ldquo;{searchQuery.trim()}&rdquo;
          </p>

          {searchResults.modules.length === 0 &&
          searchResults.workflows.length === 0 &&
          searchResults.faqs.length === 0 &&
          searchResults.troubleshooting.length === 0 ? (
            <HelpCard title="No matching help topics">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Try searching for a module name (Physical, Mental, Knowledge, Finance, Discipline,
                Task Tracker), backup, offline, or clear the search to browse all sections.
              </p>
            </HelpCard>
          ) : (
            <div className="space-y-4">
              {searchResults.modules.map((guide) => (
                <ModuleGuideView key={guide.id} guide={guide} />
              ))}
              {searchResults.workflows.map((wf) => (
                <HelpCard key={wf.id} title={wf.title} subtitle={wf.summary}>
                  <NumberedSteps steps={wf.steps} />
                </HelpCard>
              ))}
              {searchResults.faqs.map((faq) => (
                <FaqAccordion
                  key={faq.id}
                  question={faq.question}
                  answer={faq.answer}
                  defaultOpen
                />
              ))}
              {searchResults.troubleshooting.map((item) => (
                <HelpCard key={item.id} title={item.issue}>
                  <NumberedSteps steps={item.solutions} />
                  {item.caution && (
                    <p className="text-xs text-amber-800 dark:text-amber-300">{item.caution}</p>
                  )}
                </HelpCard>
              ))}
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Section Navigation */}
          <nav
            aria-label="Help Center Sections"
            className="flex flex-wrap gap-1.5"
          >
            {HELP_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = activeSection === section.id;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveSection(section.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-600 text-white'
                      : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{section.label}</span>
                </button>
              );
            })}
          </nav>

          {/* A. Getting Started */}
          {activeSection === 'getting-started' && (
            <div className="space-y-4">
              <HelpCard
                title="What is LifeOS?"
                subtitle="Private, offline-first personal growth workspace"
              >
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {GETTING_STARTED_CONTENT.whatIsLifeOS}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {GETTING_STARTED_CONTENT.designedToDo}
                </p>
              </HelpCard>

              <div className="grid gap-4 sm:grid-cols-2">
                <HelpCard title="Dashboard Overview">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {GETTING_STARTED_CONTENT.dashboardOverview}
                  </p>
                </HelpCard>
                <HelpCard title="Navigating LifeOS">
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    {GETTING_STARTED_CONTENT.navigationOverview}
                  </p>
                </HelpCard>
              </div>

              <HelpCard title="Getting Started Checklist">
                <NumberedSteps steps={GETTING_STARTED_CONTENT.firstSteps} />
              </HelpCard>
            </div>
          )}

          {/* B. User Guide */}
          {activeSection === 'user-guide' && (
            <div className="space-y-4">
              <div
                role="tablist"
                aria-label="Module User Guides"
                className="flex flex-wrap gap-1.5"
              >
                {MODULE_GUIDES.map((guide) => {
                  const isSelected = guide.id === activeModuleId;
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => setActiveModuleId(guide.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        isSelected
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                      }`}
                    >
                      {guide.title}
                    </button>
                  );
                })}
              </div>
              <ModuleGuideView guide={currentModule} />
            </div>
          )}

          {/* C. Workflows & Procedures */}
          {activeSection === 'workflows' && (
            <div className="space-y-4">
              {WORKFLOW_GUIDES.map((wf) => (
                <HelpCard key={wf.id} title={wf.title} subtitle={wf.summary}>
                  <NumberedSteps steps={wf.steps} />
                </HelpCard>
              ))}
            </div>
          )}

          {/* D. Data & Storage Guide */}
          {activeSection === 'storage' && (
            <div className="space-y-4">
              <HelpCard title="How LifeOS Stores Your Data">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {DATA_STORAGE_GUIDE.howStored}
                </p>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {DATA_STORAGE_GUIDE.localFileSync}
                </p>
              </HelpCard>

              <HelpCard title="Offline Functionality & Limitations">
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {DATA_STORAGE_GUIDE.offlineSupport}
                </p>
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-600 dark:text-slate-400">
                  {DATA_STORAGE_GUIDE.offlineLimitations.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </HelpCard>

              <HelpCard title="Backup, Export & Import">
                <NumberedSteps steps={DATA_STORAGE_GUIDE.backupProcedures} />
              </HelpCard>

              <HelpCard title="Avoiding Accidental Data Loss">
                <ul className="list-disc list-inside space-y-1 text-sm text-slate-600 dark:text-slate-400">
                  {DATA_STORAGE_GUIDE.avoidDataLoss.map((tip) => (
                    <li key={tip}>{tip}</li>
                  ))}
                </ul>
              </HelpCard>
            </div>
          )}

          {/* E. FAQs */}
          {activeSection === 'faqs' && (
            <div className="space-y-2.5">
              {FAQ_ITEMS.map((faq, idx) => (
                <FaqAccordion
                  key={faq.id}
                  question={faq.question}
                  answer={faq.answer}
                  defaultOpen={idx === 0}
                />
              ))}
            </div>
          )}

          {/* F. Troubleshooting */}
          {activeSection === 'troubleshooting' && (
            <div className="space-y-4">
              {TROUBLESHOOTING_ITEMS.map((item) => (
                <HelpCard key={item.id} title={item.issue}>
                  <div className="space-y-3">
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1">
                        Likely Causes
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-sm text-slate-600 dark:text-slate-400">
                        {item.causes.map((cause) => (
                          <li key={cause}>{cause}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                        Recommended Steps
                      </h4>
                      <NumberedSteps steps={item.solutions} />
                    </div>
                    {item.caution && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs text-amber-900 dark:text-amber-200">
                        <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{item.caution}</span>
                      </div>
                    )}
                  </div>
                </HelpCard>
              ))}
            </div>
          )}

          {/* G. What's New / Changelog */}
          {activeSection === 'changelog' && (
            <div className="space-y-4">
              {CHANGELOG_ENTRIES.map((release) => (
                <HelpCard
                  key={release.version}
                  title={`Version: ${release.version}`}
                  subtitle={`Release Date: ${release.releaseDate}`}
                >
                  <div className="space-y-3 text-sm">
                    {release.added && release.added.length > 0 && (
                      <div>
                        <span className="inline-block rounded-md bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-1.5">
                          Added
                        </span>
                        <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400">
                          {release.added.map((entry) => (
                            <li key={entry}>{entry}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {release.improved && release.improved.length > 0 && (
                      <div>
                        <span className="inline-block rounded-md bg-blue-50 dark:bg-blue-950/40 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300 mb-1.5">
                          Improved
                        </span>
                        <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400">
                          {release.improved.map((entry) => (
                            <li key={entry}>{entry}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {release.fixed && release.fixed.length > 0 && (
                      <div>
                        <span className="inline-block rounded-md bg-amber-50 dark:bg-amber-950/40 px-2 py-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1.5">
                          Fixed
                        </span>
                        <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400">
                          {release.fixed.map((entry) => (
                            <li key={entry}>{entry}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {release.changed && release.changed.length > 0 && (
                      <div>
                        <span className="inline-block rounded-md bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                          Changed
                        </span>
                        <ul className="list-disc list-inside space-y-1 text-slate-600 dark:text-slate-400">
                          {release.changed.map((entry) => (
                            <li key={entry}>{entry}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </HelpCard>
              ))}
            </div>
          )}

          {/* H. About LifeOS */}
          {activeSection === 'about' && (
            <HelpCard title="About LifeOS">
              <div className="space-y-5">
                <div className="flex items-center gap-4">
                  <img
                    src="/brand/symbol-color-light.svg"
                    alt="LifeOS logo"
                    className="h-12 w-12 dark:hidden shrink-0"
                  />
                  <img
                    src="/brand/symbol-color-dark.svg"
                    alt="LifeOS logo"
                    className="h-12 w-12 hidden dark:block shrink-0"
                  />
                  <div>
                    <h4 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      {APP_INFO.name}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {APP_INFO.tagline}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400">
                  {APP_INFO.description}
                </p>

                <dl className="grid gap-3 sm:grid-cols-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-4 text-xs">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Version</dt>
                    <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      {APP_INFO.version}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Schema Version</dt>
                    <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                      v{APP_INFO.schemaVersion}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Platform</dt>
                    <dd className="text-slate-800 dark:text-slate-200 mt-0.5">
                      {APP_INFO.platform}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Storage Model</dt>
                    <dd className="text-slate-800 dark:text-slate-200 mt-0.5">
                      {APP_INFO.storageModel}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-slate-500 dark:text-slate-400">Environment</dt>
                    <dd className="font-mono text-slate-700 dark:text-slate-300 mt-0.5 break-all">
                      {platformInfo}
                    </dd>
                  </div>
                </dl>

                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-1.5">
                    Credits & Acknowledgements
                  </h4>
                  <ul className="list-disc list-inside space-y-1 text-xs text-slate-600 dark:text-slate-400">
                    {APP_INFO.credits.map((credit) => (
                      <li key={credit}>{credit}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </HelpCard>
          )}
        </>
      )}
    </div>
  );
}
