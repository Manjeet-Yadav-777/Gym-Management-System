export type TabItem<T extends string> = {
  id: T
  label: string
  count?: number
}

type UnderlineTabsProps<T extends string> = {
  tabs: TabItem<T>[]
  activeTab: T
  onChange: (id: T) => void
}

export function UnderlineTabs<T extends string>({
  tabs,
  activeTab,
  onChange,
}: UnderlineTabsProps<T>) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-border">
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChange(tab.id)}
            className={`relative -mb-px flex items-center gap-2 border-b-2 pb-2.5 text-sm font-medium whitespace-nowrap transition-colors ${
              isActive
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  isActive
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
