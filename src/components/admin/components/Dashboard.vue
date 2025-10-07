<template>
  <div :class="[
    'min-h-screen transition-colors duration-200',
    isDarkTheme ? 'bg-slate-950 text-slate-100' : 'bg-gray-50 text-gray-900'
  ]">
    <header :class="[
      'border-b backdrop-blur transition-colors duration-200',
      isDarkTheme
        ? 'border-slate-800 bg-slate-900/80'
        : 'border-gray-200 bg-white/80'
    ]">
      <div class="mx-auto flex max-w-7xl flex-col gap-2 px-6 py-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p :class="[
            'text-sm font-semibold uppercase tracking-[0.2em]',
            isDarkTheme ? 'text-blue-300/70' : 'text-blue-600/70'
          ]">Staff Control Center</p>
          <h1 :class="[
            'mt-1 text-3xl font-bold sm:text-4xl',
            isDarkTheme ? 'text-white' : 'text-gray-900'
          ]">Customer Operations</h1>
          <p :class="[
            'mt-2 max-w-2xl text-sm sm:text-base',
            isDarkTheme ? 'text-slate-300' : 'text-gray-600'
          ]">
            Search customers, review subscriptions, and resolve billing disputes.
          </p>
        </div>
        <div class="flex items-center gap-3 text-sm">
          <button
            @click="toggleView"
            :class="[
              'flex items-center gap-2 rounded-full border px-4 py-2 transition-colors',
              isDarkTheme
                ? 'border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
            ]"
            :title="getToggleText()"
          >
            <Squares2X2Icon v-if="viewMode === 'support'" class="h-4 w-4" />
            <LifebuoyIcon v-else class="h-4 w-4" />
            <span>{{ getToggleText() }}</span>
          </button>
          <button
            @click="toggleTheme"
            :class="[
              'flex items-center gap-2 rounded-full border px-4 py-2 transition-colors',
              isDarkTheme
                ? 'border-slate-700 bg-slate-900/60 text-slate-300 hover:bg-slate-800'
                : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-100'
            ]"
            :title="isDarkTheme ? 'Switch to light theme' : 'Switch to dark theme'"
          >
            <SunIcon v-if="isDarkTheme" class="h-4 w-4" />
            <MoonIcon v-else class="h-4 w-4" />
            <span>{{ isDarkTheme ? 'Light' : 'Dark' }}</span>
          </button>
          <span :class="[
            'flex items-center gap-2 rounded-full border px-4 py-2',
            isDarkTheme
              ? 'border-slate-700 bg-slate-900/60 text-slate-300/80'
              : 'border-gray-300 bg-white text-gray-600'
          ]">
            <ArrowPathIcon v-if="statsLoading" :class="[
              'h-4 w-4 animate-spin',
              isDarkTheme ? 'text-blue-400' : 'text-blue-600'
            ]" />
            <span v-else :class="[
              'flex h-2 w-2 rounded-full',
              isDarkTheme ? 'bg-emerald-400' : 'bg-emerald-500'
            ]"></span>
            Data synced {{ lastStatsFetchLabel }}
          </span>
        </div>
      </div>
    </header>

    <!-- Standard Dashboard View -->
    <main v-if="viewMode === 'standard'" class="mx-auto max-w-7xl space-y-8 px-6 py-8">
      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          title="Customers"
          :value="stats?.users_count ?? 0"
          :subtitle="`${stats?.active_users_count ?? 0} active`"
          :icon="UserGroupIcon"
          color="blue"
          :loading="statsLoading"
          :is-dark="isDarkTheme"
        />
        <DashboardCard
          title="Invoices"
          :value="stats?.invoices_count ?? 0"
          :subtitle="`${stats?.pending_invoices_count ?? 0} pending`"
          :icon="DocumentTextIcon"
          color="green"
          :loading="statsLoading"
          :is-dark="isDarkTheme"
        />
        <DashboardCard
          title="Helpdesk"
          :value="stats?.support_tickets_count ?? 0"
          :subtitle="`${stats?.open_tickets_count ?? 0} open`"
          :icon="LifebuoyIcon"
          color="blue"
          :loading="statsLoading"
          :is-dark="isDarkTheme"
        />
      </section>


      <!-- Staff Chat Interface Section -->
      <section :class="[
        'rounded-2xl border shadow-xl overflow-hidden transition-colors duration-200',
        isDarkTheme
          ? 'border-slate-800 bg-slate-900/60'
          : 'border-gray-200 bg-white'
      ]">
        <div :class="[
          'border-b px-6 py-4 transition-colors duration-200',
          isDarkTheme ? 'border-slate-800' : 'border-gray-200'
        ]">
          <div class="flex items-center justify-between">
            <div>
              <h3 :class="[
                'text-lg font-semibold flex items-center gap-2',
                isDarkTheme ? 'text-white' : 'text-gray-900'
              ]">
                <ChatBubbleLeftRightIcon class="h-6 w-6 text-blue-400" />
                Customer Chat Support
              </h3>
              <p :class="[
                'text-sm',
                isDarkTheme ? 'text-slate-400' : 'text-gray-600'
              ]">Real-time conversations with customers</p>
            </div>
            <button
              @click="chatExpanded = !chatExpanded"
              :class="[
                'flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition',
                isDarkTheme
                  ? 'border-slate-700 bg-slate-900/60 text-slate-200 hover:border-blue-500 hover:text-blue-400'
                  : 'border-gray-300 bg-gray-50 text-gray-700 hover:border-blue-500 hover:text-blue-600'
              ]"
            >
              <span>{{ chatExpanded ? 'Collapse' : 'Expand' }}</span>
              <ChevronDownIcon
                class="h-4 w-4 transition-transform duration-200"
                :class="{ 'rotate-180': chatExpanded }"
              />
            </button>
          </div>
        </div>

        <div
          class="transition-all duration-300 ease-in-out overflow-hidden"
          :style="{ maxHeight: chatExpanded ? '800px' : '0px' }"
        >
          <div class="h-[800px]">
            <StaffChatInterface />
          </div>
        </div>
      </section>

      <section class="grid gap-6 xl:grid-cols-[26rem,1fr]">
        <div class="space-y-6">
          <div :class="[
            'rounded-2xl border shadow-xl transition-colors duration-200',
            isDarkTheme
              ? 'border-slate-800 bg-slate-900/60'
              : 'border-gray-200 bg-white'
          ]">
            <div :class="[
              'border-b px-6 py-4 transition-colors duration-200',
              isDarkTheme ? 'border-slate-800' : 'border-gray-200'
            ]">
              <h2 :class="[
                'text-lg font-semibold',
                isDarkTheme ? 'text-white' : 'text-gray-900'
              ]">Quick search</h2>
              <p :class="[
                'text-sm',
                isDarkTheme ? 'text-slate-400' : 'text-gray-600'
              ]">
                Find a customer or subscription by name, email, domain, or control panel username.
              </p>
            </div>
            <div class="space-y-4 px-6 py-5">
              <div class="relative">
                <MagnifyingGlassIcon :class="[
                  'pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2',
                  isDarkTheme ? 'text-slate-500' : 'text-gray-400'
                ]" />
                <input
                  v-model="searchQuery"
                  @input="handleSearchInput"
                  type="search"
                  placeholder="Search people, services, domains..."
                  :class="[
                    'w-full rounded-xl border py-3 pl-12 pr-4 text-sm font-semibold focus:outline-none focus:ring-2 transition-colors duration-200',
                    isDarkTheme
                      ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500 focus:border-blue-500 focus:ring-blue-500/40'
                      : 'border-gray-300 bg-gray-50 text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:ring-blue-500/40'
                  ]"
                  :style="isDarkTheme ? 'color: white !important;' : ''"
                />
              </div>

              <div
                v-if="searching"
                :class="[
                  'flex items-center gap-2 rounded-xl border px-4 py-3 text-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-slate-800 bg-slate-900/70 text-slate-400'
                    : 'border-gray-200 bg-gray-50 text-gray-600'
                ]"
              >
                <ArrowPathIcon :class="[
                  'h-4 w-4 animate-spin',
                  isDarkTheme ? 'text-blue-400' : 'text-blue-600'
                ]" />
                Searching directory...
              </div>

              <div v-if="searchResults.length" class="space-y-2">
                <div
                  v-for="item in searchResults"
                  :key="`${item.type}-${item.id}`"
                  :class="[
                    'group flex cursor-pointer items-start justify-between rounded-xl border px-4 py-3 transition-colors duration-200',
                    isDarkTheme
                      ? 'border-transparent bg-slate-900/40 hover:border-blue-500/60 hover:bg-slate-900/80'
                      : 'border-transparent bg-gray-50 hover:border-blue-500/60 hover:bg-gray-100'
                  ]"
                  @click="selectSearchResult(item)"
                >
                  <div class="flex items-start gap-3">
                    <div :class="[
                      'flex h-10 w-10 items-center justify-center rounded-full',
                      isDarkTheme ? 'bg-blue-500/10 text-blue-300' : 'bg-blue-100 text-blue-600'
                    ]">
                      <UserIcon v-if="item.type === 'user'" class="h-5 w-5" />
                      <ServerStackIcon v-else class="h-5 w-5" />
                    </div>
                    <div class="space-y-1 text-sm">
                      <p :class="[
                        'font-medium',
                        isDarkTheme ? 'text-white' : 'text-gray-900'
                      ]">
                        {{ item.type === 'user' ? item.username : item.name || item.product_domain || `Service #${item.id}` }}
                      </p>
                      <p v-if="item.type === 'user'" :class="[
                        isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                      ]">
                        {{ item.email }}
                      </p>
                      <p v-else :class="[
                        isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                      ]">
                        {{ item.product_domain || item.cpanel_username || 'No domain assigned' }}
                      </p>
                      <div :class="[
                        'flex flex-wrap items-center gap-2 text-[11px] uppercase tracking-wide',
                        isDarkTheme ? 'text-slate-400' : 'text-gray-500'
                      ]">
                        <span v-if="item.type === 'user'" :class="[
                          'rounded-full border px-2 py-0.5',
                          isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                        ]">Customer</span>
                        <span v-else :class="[
                          'rounded-full border px-2 py-0.5',
                          isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                        ]">
                          {{ (item.status || 'Unknown').toUpperCase() }}
                        </span>
                      </div>
                    </div>
                  </div>
                  <ChevronRightIcon :class="[
                    'h-5 w-5 transition',
                    isDarkTheme
                      ? 'text-slate-600 group-hover:text-blue-400'
                      : 'text-gray-400 group-hover:text-blue-600'
                  ]" />
                </div>
              </div>

              <div
                v-else-if="searchQuery && !searching && !searchError"
                :class="[
                  'rounded-xl border px-4 py-5 text-center text-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-slate-800 bg-slate-900/60 text-slate-400'
                    : 'border-gray-200 bg-gray-50 text-gray-600'
                ]"
              >
                No matches yet. Try widening your search terms.
              </div>

              <div
                v-if="searchError"
                :class="[
                  'rounded-xl border px-4 py-3 text-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-red-500/40 bg-red-500/10 text-red-200'
                    : 'border-red-400/40 bg-red-50 text-red-700'
                ]"
              >
                {{ searchError }}
              </div>
            </div>
          </div>

          <div :class="[
            'rounded-2xl border shadow-xl transition-colors duration-200',
            isDarkTheme
              ? 'border-slate-800 bg-slate-900/60'
              : 'border-gray-200 bg-white'
          ]">
            <div :class="[
              'border-b px-6 py-4 transition-colors duration-200',
              isDarkTheme ? 'border-slate-800' : 'border-gray-200'
            ]">
              <h3 :class="[
                'text-lg font-semibold',
                isDarkTheme ? 'text-white' : 'text-gray-900'
              ]">Recent lookups</h3>
              <p :class="[
                'text-sm',
                isDarkTheme ? 'text-slate-400' : 'text-gray-600'
              ]">Jump back into the last customers or services you viewed.</p>
            </div>
            <div class="space-y-3 px-6 py-5">
              <div
                v-if="recentSelections.length === 0"
                :class="[
                  'rounded-xl border border-dashed p-4 text-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-slate-700 bg-slate-900/40 text-slate-400'
                    : 'border-gray-300 bg-gray-50 text-gray-600'
                ]"
              >
                Start by searching above. We'll keep your last selections handy here.
              </div>
              <div
                v-for="item in recentSelections"
                :key="`${item.type}-${item.id}`"
                :class="[
                  'flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors duration-200 cursor-pointer',
                  isDarkTheme
                    ? 'border-slate-800 bg-slate-900/50 hover:border-blue-500/60 hover:bg-slate-900/80'
                    : 'border-gray-200 bg-gray-50 hover:border-blue-500/60 hover:bg-gray-100'
                ]"
                @click="selectSearchResult(item)"
              >
                <div class="flex items-center gap-3">
                  <div :class="[
                    'flex h-10 w-10 items-center justify-center rounded-full',
                    isDarkTheme ? 'bg-blue-500/10 text-blue-300' : 'bg-blue-100 text-blue-600'
                  ]">
                    <UserIcon v-if="item.type === 'user'" class="h-5 w-5" />
                    <ServerStackIcon v-else class="h-5 w-5" />
                  </div>
                  <div class="space-y-1 text-sm">
                    <p :class="[
                      'font-medium',
                      isDarkTheme ? 'text-white' : 'text-gray-900'
                    ]">
                      {{ item.type === 'user' ? item.username : item.name || item.product_domain || `Service #${item.id}` }}
                    </p>
                    <p :class="[
                      isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                    ]">
                      {{ getRecentSelectionSubtitle(item) }}
                    </p>
                  </div>
                </div>
                <ChevronRightIcon :class="[
                  'h-5 w-5',
                  isDarkTheme ? 'text-slate-600' : 'text-gray-400'
                ]" />
              </div>
            </div>
          </div>
        </div>

        <div :class="[
          'rounded-2xl border shadow-xl transition-colors duration-200',
          isDarkTheme
            ? 'border-slate-800 bg-slate-900/60'
            : 'border-gray-200 bg-white'
        ]">
          <div
            v-if="!selectedUser"
            class="flex h-full flex-col items-center justify-center gap-3 px-8 py-20 text-center"
          >
            <UserIcon :class="[
              'h-12 w-12',
              isDarkTheme ? 'text-slate-600' : 'text-gray-400'
            ]" />
            <h3 :class="[
              'text-xl font-semibold',
              isDarkTheme ? 'text-white' : 'text-gray-900'
            ]">Search or select a customer</h3>
            <p :class="[
              'max-w-md text-sm',
              isDarkTheme ? 'text-slate-400' : 'text-gray-600'
            ]">
              Results appear here with editable profile information, active services, invoice history, and saved billing addresses.
            </p>
          </div>

          <div v-else class="flex flex-col gap-6 px-6 py-6">
            <div :class="[
              'flex flex-col gap-4 border-b pb-6 md:flex-row md:items-center md:justify-between transition-colors duration-200',
              isDarkTheme ? 'border-slate-800' : 'border-gray-200'
            ]">
              <div class="flex items-start gap-4">
                <div :class="[
                  'flex h-16 w-16 items-center justify-center rounded-full',
                  isDarkTheme ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-100 text-blue-600'
                ]">
                  <img
                    v-if="selectedUser.user.avatar_url"
                    :src="selectedUser.user.avatar_url"
                    alt="Avatar"
                    class="h-full w-full rounded-full object-cover"
                  />
                  <UserIcon v-else class="h-8 w-8" />
                </div>
                <div>
                  <h2 :class="[
                    'text-2xl font-semibold',
                    isDarkTheme ? 'text-white' : 'text-gray-900'
                  ]">{{ selectedUser.user.username }}</h2>
                  <p :class="[
                    'text-sm',
                    isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                  ]">{{ selectedUser.user.email }}</p>
                  <div :class="[
                    'mt-2 flex flex-wrap items-center gap-2 text-xs',
                    isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                  ]">
                    <span :class="[
                      'rounded-full border px-2 py-0.5',
                      isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                    ]">
                      {{ selectedUser.user.is_active ? 'Active' : 'Inactive' }}
                    </span>
                    <span v-if="selectedUser.user.is_staff" :class="[
                      'rounded-full border px-2 py-0.5',
                      isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                    ]">Staff</span>
                    <span v-if="selectedUser.user.company" :class="[
                      'rounded-full border px-2 py-0.5',
                      isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                    ]">
                      {{ selectedUser.user.company }}
                    </span>
                  </div>
                </div>
              </div>

              <div class="flex flex-wrap gap-2">
                <button
                  :class="[
                    'inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition',
                    isDarkTheme
                      ? 'border-slate-700 text-slate-200 hover:border-blue-500 hover:text-blue-400'
                      : 'border-gray-300 text-gray-700 hover:border-blue-500 hover:text-blue-600'
                  ]"
                  @click="refreshSelectedUser"
                >
                  <ArrowPathIcon class="h-4 w-4" />
                  Refresh
                </button>
                <button
                  :class="[
                    'inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold text-white transition disabled:cursor-not-allowed',
                    isDarkTheme
                      ? 'bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700/60'
                      : 'bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400'
                  ]"
                  @click="saveUserProfile"
                  :disabled="savingUser || !userHasChanges || !userDraft"
                >
                  <span v-if="savingUser" class="flex items-center gap-2">
                    <ArrowPathIcon class="h-4 w-4 animate-spin" />
                    Saving
                  </span>
                  <span v-else>Save profile</span>
                </button>
              </div>
            </div>

            <div class="flex flex-wrap gap-2">
              <button
                v-for="tab in detailTabs"
                :key="tab.id"
                :class="[
                  'rounded-full px-4 py-2 text-sm font-medium transition',
                  activeDetailTab === tab.id
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                    : isDarkTheme
                      ? 'border border-slate-700 text-slate-300 hover:border-blue-500/60 hover:text-blue-300'
                      : 'border border-gray-300 text-gray-700 hover:border-blue-500/60 hover:text-blue-600',
                ]"
                @click="activeDetailTab = tab.id"
              >
                {{ tab.label }}
              </button>
            </div>

            <div v-if="activeDetailTab === 'profile' && userDraft" class="space-y-6">
              <div class="grid gap-4 md:grid-cols-2">
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">First name</span>
                  <input
                    v-model="userDraft.first_name"
                    type="text"
                    placeholder="First name"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Last name</span>
                  <input
                    v-model="userDraft.last_name"
                    type="text"
                    placeholder="Last name"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Email</span>
                  <input
                    v-model="userDraft.email"
                    type="email"
                    placeholder="Email address"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Company</span>
                  <input
                    v-model="userDraft.company"
                    type="text"
                    placeholder="Company"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Job title</span>
                  <input
                    v-model="userDraft.job_title"
                    type="text"
                    placeholder="Job title"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Phone</span>
                  <input
                    v-model="userDraft.phone"
                    type="tel"
                    placeholder="Phone number"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Location</span>
                  <input
                    v-model="userDraft.location"
                    type="text"
                    placeholder="City, Country"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
                <label :class="[
                  'flex flex-col gap-2 text-sm',
                  isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                ]">
                  <span :class="[
                    'font-medium',
                    isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                  ]">Timezone</span>
                  <input
                    v-model="userDraft.timezone"
                    type="text"
                    placeholder="e.g. UTC, EST"
                    :class="[
                      'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-700 bg-slate-900/70 text-white placeholder:text-slate-500'
                        : 'border-gray-300 bg-white text-gray-900 placeholder:text-gray-400'
                    ]"
                  />
                </label>
              </div>

              <div :class="[
                'rounded-xl border p-4 transition-colors duration-200',
                isDarkTheme
                  ? 'border-slate-800 bg-slate-900/70'
                  : 'border-gray-200 bg-gray-50'
              ]">
                <h3 :class="[
                  'text-sm font-semibold uppercase tracking-wide',
                  isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                ]">Access permissions</h3>
                <div class="mt-3 grid gap-3 md:grid-cols-2">
                  <label
                    v-for="permission in permissionCheckboxes"
                    :key="permission.key"
                    :class="[
                      'flex items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-200',
                      isDarkTheme
                        ? 'border-slate-800 bg-slate-950/40 text-slate-300'
                        : 'border-gray-200 bg-white text-gray-700'
                    ]"
                  >
                    <input
                      :id="permission.key"
                      type="checkbox"
                      v-model="userDraft.permissions[permission.key]"
                      :class="[
                        'h-4 w-4 rounded text-blue-500 focus:ring-blue-400',
                        isDarkTheme
                          ? 'border-slate-600 bg-slate-900'
                          : 'border-gray-300 bg-white'
                      ]"
                    />
                    <span>{{ permission.label }}</span>
                  </label>
                </div>
              </div>

              <div :class="[
                'rounded-xl border p-4 transition-colors duration-200',
                isDarkTheme
                  ? 'border-slate-800 bg-slate-900/70'
                  : 'border-gray-200 bg-gray-50'
              ]">
                <h3 :class="[
                  'text-sm font-semibold uppercase tracking-wide',
                  isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                ]">Account flags</h3>
                <div class="grid gap-4 md:grid-cols-3">
                  <label :class="[
                    'flex items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-200',
                    isDarkTheme
                      ? 'border-slate-800 bg-slate-950/40 text-slate-300'
                      : 'border-gray-200 bg-white text-gray-700'
                  ]">
                    <input
                      type="checkbox"
                      v-model="userDraft.is_active"
                      :class="[
                        'h-4 w-4 rounded text-blue-500 focus:ring-blue-400',
                        isDarkTheme
                          ? 'border-slate-600 bg-slate-900'
                          : 'border-gray-300 bg-white'
                      ]"
                    />
                    <span>Active</span>
                  </label>
                  <label :class="[
                    'flex items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-200',
                    isDarkTheme
                      ? 'border-slate-800 bg-slate-950/40 text-slate-300'
                      : 'border-gray-200 bg-white text-gray-700'
                  ]">
                    <input
                      type="checkbox"
                      v-model="userDraft.is_staff"
                      :class="[
                        'h-4 w-4 rounded text-blue-500 focus:ring-blue-400',
                        isDarkTheme
                          ? 'border-slate-600 bg-slate-900'
                          : 'border-gray-300 bg-white'
                      ]"
                    />
                    <span>Staff</span>
                  </label>
                  <label :class="[
                    'flex items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors duration-200',
                    isDarkTheme
                      ? 'border-slate-800 bg-slate-950/40 text-slate-300'
                      : 'border-gray-200 bg-white text-gray-700'
                  ]">
                    <input
                      type="checkbox"
                      v-model="userDraft.is_superuser"
                      :class="[
                        'h-4 w-4 rounded text-blue-500 focus:ring-blue-400',
                        isDarkTheme
                          ? 'border-slate-600 bg-slate-900'
                          : 'border-gray-300 bg-white'
                      ]"
                    />
                    <span>Superuser</span>
                  </label>
                </div>
              </div>
            </div>

            <div v-else-if="activeDetailTab === 'services'" class="space-y-4">
              <div
                v-for="entry in serviceEntries"
                :key="entry.service.id"
                :class="[
                  'rounded-xl border p-4 shadow-sm transition-colors duration-200',
                  focusedServiceId === entry.service.id
                    ? 'border-blue-500/80'
                    : isDarkTheme
                      ? 'border-slate-800 bg-slate-900/70'
                      : 'border-gray-200 bg-white'
                ]"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 :class="[
                      'text-lg font-semibold',
                      isDarkTheme ? 'text-white' : 'text-gray-900'
                    ]">
                      {{ entry.service.name || entry.service.product_domain || `Service #${entry.service.id}` }}
                    </h3>
                    <p :class="[
                      'text-xs',
                      isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                    ]">
                      Billing term: {{ entry.service.billingterm || 'n/a' }} · Control panel:
                      {{ entry.service.cpanel_username || entry.service.plesk_username || '—' }}
                    </p>
                  </div>
                  <div :class="[
                    'flex items-center gap-2 text-xs',
                    isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                  ]">
                    <span :class="[
                      'rounded-full border px-2 py-0.5',
                      isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                    ]">{{ entry.service.currency || 'USD' }}</span>
                    <span :class="[
                      'rounded-full border px-2 py-0.5',
                      isDarkTheme ? 'border-slate-700' : 'border-gray-300'
                    ]">{{ entry.service.status || 'Unknown' }}</span>
                  </div>
                </div>

                <div class="mt-4 grid gap-3 md:grid-cols-4">
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Status</span>
                    <select
                      v-model="entry.draft.status"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    >
                      <option v-for="status in serviceStatusOptions" :key="status" :value="status" :class="[
                        isDarkTheme ? 'bg-slate-900 text-white' : 'bg-white text-gray-900'
                      ]">
                        {{ status }}
                      </option>
                    </select>
                  </label>
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Billing term</span>
                    <select
                      v-model="entry.draft.billingterm"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    >
                      <option v-for="term in billingTerms" :key="term" :value="term" :class="[
                        isDarkTheme ? 'bg-slate-900 text-white' : 'bg-white text-gray-900'
                      ]">
                        {{ term }}
                      </option>
                    </select>
                  </label>
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Recurring amount</span>
                    <input
                      v-model="entry.draft.recurring_amount"
                      type="number"
                      step="0.01"
                      min="0"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    />
                  </label>
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Next invoice</span>
                    <input
                      v-model="entry.draft.next_billing_date"
                      type="date"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    />
                  </label>
                </div>

                <div class="mt-4 flex justify-end gap-2 text-sm">
                  <button
                    :class="[
                      'rounded-lg border px-3 py-2 transition disabled:cursor-not-allowed disabled:opacity-50',
                      isDarkTheme
                        ? 'border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400 hover:text-gray-900'
                    ]"
                    :disabled="serviceSaving[entry.service.id] || !isServiceDirty(entry.service.id)"
                    @click="resetServiceDraft(entry.service.id)"
                  >
                    Reset
                  </button>
                  <button
                    :class="[
                      'flex items-center gap-2 rounded-lg px-4 py-2 font-semibold text-white transition disabled:cursor-not-allowed',
                      isDarkTheme
                        ? 'bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700/60'
                        : 'bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400'
                    ]"
                    :disabled="serviceSaving[entry.service.id] || !isServiceDirty(entry.service.id)"
                    @click="saveService(entry.service.id)"
                  >
                    <ArrowPathIcon v-if="serviceSaving[entry.service.id]" class="h-4 w-4 animate-spin" />
                    <span>{{ serviceSaving[entry.service.id] ? 'Saving' : 'Save changes' }}</span>
                  </button>
                </div>
              </div>

              <div v-if="!servicesList.length" :class="[
                'rounded-xl border p-6 text-center text-sm transition-colors duration-200',
                isDarkTheme
                  ? 'border-slate-800 bg-slate-900/70 text-slate-400'
                  : 'border-gray-200 bg-gray-50 text-gray-600'
              ]">
                No active services found for this customer.
              </div>
            </div>

            <div v-else-if="activeDetailTab === 'invoices'" class="space-y-4">
              <div
                v-for="entry in invoiceEntries"
                :key="entry.invoice.number"
                :class="[
                  'rounded-xl border p-4 shadow-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-slate-800 bg-slate-900/70'
                    : 'border-gray-200 bg-white'
                ]"
              >
                <div class="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 :class="[
                      'text-lg font-semibold',
                      isDarkTheme ? 'text-white' : 'text-gray-900'
                    ]">Invoice #{{ entry.invoice.number }}</h3>
                    <p :class="[
                      'text-xs',
                      isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                    ]">
                      Issued {{ formatRelative(entry.invoice.issue_date) }} · Due {{ formatRelative(entry.invoice.due_date) }}
                    </p>
                  </div>
                  <label :class="[
                    'flex w-full max-w-xs flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Status</span>
                    <select
                      v-model="entry.draft.status"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    >
                      <option v-for="status in invoiceStatusOptions" :key="status" :value="status" :class="[
                        isDarkTheme ? 'bg-slate-900 text-white' : 'bg-white text-gray-900'
                      ]">
                        {{ status }}
                      </option>
                    </select>
                  </label>
                </div>

                <div class="mt-4 grid gap-3 md:grid-cols-4">
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Due date</span>
                    <input
                      v-model="entry.draft.due_date"
                      type="date"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    />
                  </label>
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Issue date</span>
                    <input
                      v-model="entry.draft.issue_date"
                      type="date"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    />
                  </label>
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Total</span>
                    <input
                      v-model="entry.draft.total_amount"
                      type="number"
                      step="0.01"
                      min="0"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    />
                  </label>
                  <label :class="[
                    'flex flex-col gap-2 text-sm',
                    isDarkTheme ? 'text-slate-300' : 'text-gray-700'
                  ]">
                    <span :class="[
                      'font-medium',
                      isDarkTheme ? 'text-slate-200' : 'text-gray-900'
                    ]">Payment method</span>
                    <select
                      v-model="entry.draft.payment_method"
                      :class="[
                        'rounded-lg border px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 transition-colors duration-200',
                        isDarkTheme
                          ? 'border-slate-700 bg-slate-900/70 text-white'
                          : 'border-gray-300 bg-white text-gray-900'
                      ]"
                    >
                      <option v-for="method in paymentMethodOptions" :key="method.value" :value="method.value" :class="[
                        isDarkTheme ? 'bg-slate-900 text-white' : 'bg-white text-gray-900'
                      ]">
                        {{ method.label }}
                      </option>
                    </select>
                  </label>
                </div>

                <div class="mt-4 flex justify-end gap-2 text-sm">
                  <button
                    :class="[
                      'rounded-lg border px-3 py-2 transition disabled:cursor-not-allowed disabled:opacity-50',
                      isDarkTheme
                        ? 'border-slate-700 text-slate-300 hover:border-slate-500 hover:text-white'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400 hover:text-gray-900'
                    ]"
                    :disabled="invoiceSaving[entry.key] || !isInvoiceDirty(entry.key)"
                    @click="resetInvoiceDraft(entry.key)"
                  >
                    Reset
                  </button>
                  <button
                    :class="[
                      'flex items-center gap-2 rounded-lg px-4 py-2 font-semibold text-white transition disabled:cursor-not-allowed',
                      isDarkTheme
                        ? 'bg-blue-600 hover:bg-blue-500 disabled:bg-slate-700/60'
                        : 'bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400'
                    ]"
                    :disabled="invoiceSaving[entry.key] || !isInvoiceDirty(entry.key)"
                    @click="saveInvoice(entry.key)"
                  >
                    <ArrowPathIcon v-if="invoiceSaving[entry.key]" class="h-4 w-4 animate-spin" />
                    <span>{{ invoiceSaving[entry.key] ? 'Saving' : 'Save changes' }}</span>
                  </button>
                </div>
              </div>

              <div v-if="!invoicesList.length" :class="[
                'rounded-xl border p-6 text-center text-sm transition-colors duration-200',
                isDarkTheme
                  ? 'border-slate-800 bg-slate-900/70 text-slate-400'
                  : 'border-gray-200 bg-gray-50 text-gray-600'
              ]">
                No invoices found for this customer.
              </div>
            </div>

            <div v-else class="grid gap-4 md:grid-cols-2">
              <div
                v-for="address in addressesList"
                :key="address.id"
                :class="[
                  'rounded-xl border p-4 text-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-slate-800 bg-slate-900/70 text-slate-300'
                    : 'border-gray-200 bg-white text-gray-700'
                ]"
              >
                <h3 :class="[
                  'text-base font-semibold',
                  isDarkTheme ? 'text-white' : 'text-gray-900'
                ]">{{ address.first_name }} {{ address.last_name }}</h3>
                <p class="mt-1">{{ address.line1 }}</p>
                <p v-if="address.line2">{{ address.line2 }}</p>
                <p class="mt-1">
                  {{ address.line4 }}
                  <span v-if="address.state">{{ ` ${address.state}` }}</span>
                  <span v-if="address.postcode">{{ ` ${address.postcode}` }}</span>
                </p>
                <p class="mt-1">{{ address.country }}</p>
                <p :class="[
                  'mt-2 text-xs',
                  isDarkTheme ? 'text-slate-400' : 'text-gray-500'
                ]">{{ address.phone_number || 'No phone on file' }}</p>
                <div :class="[
                  'mt-3 flex flex-wrap gap-2 text-[11px] uppercase tracking-wide',
                  isDarkTheme ? 'text-slate-400' : 'text-gray-600'
                ]">
                  <span v-if="address.is_default_for_billing" class="rounded-full border border-emerald-500 px-2 py-0.5 text-emerald-300">
                    Billing default
                  </span>
                  <span v-if="address.is_default_for_shipping" class="rounded-full border border-blue-500 px-2 py-0.5 text-blue-300">
                    Shipping default
                  </span>
                </div>
              </div>

              <div
                v-if="!addressesList.length"
                :class="[
                  'rounded-xl border p-6 text-center text-sm transition-colors duration-200',
                  isDarkTheme
                    ? 'border-slate-800 bg-slate-900/70 text-slate-400'
                    : 'border-gray-200 bg-gray-50 text-gray-600'
                ]"
              >
                No saved addresses yet.
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="grid gap-6 lg:grid-cols-2">
        <div :class="[
          'rounded-2xl border p-6 shadow-xl transition-colors duration-200',
          isDarkTheme
            ? 'border-slate-800 bg-slate-900/60'
            : 'border-gray-200 bg-white'
        ]">
          <h3 :class="[
            'text-lg font-semibold',
            isDarkTheme ? 'text-white' : 'text-gray-900'
          ]">Helpdesk pulse</h3>
          <p :class="[
            'text-sm',
            isDarkTheme ? 'text-slate-400' : 'text-gray-600'
          ]">Latest customer tickets and queue distribution.</p>
          <SupportOverview class="mt-4" />
        </div>
        <div :class="[
          'rounded-2xl border p-6 shadow-xl transition-colors duration-200',
          isDarkTheme
            ? 'border-slate-800 bg-slate-900/60'
            : 'border-gray-200 bg-white'
        ]">
          <h3 :class="[
            'text-lg font-semibold',
            isDarkTheme ? 'text-white' : 'text-gray-900'
          ]">Order volume</h3>
          <p :class="[
            'text-sm',
            isDarkTheme ? 'text-slate-400' : 'text-gray-600'
          ]">Live order cadence across the platform.</p>
          <MainOrderChart class="mt-4" />
        </div>
      </section>

    </main>

    <!-- Support-Centric View -->
    <main v-else :class="[
      'h-[calc(100vh-120px)] overflow-hidden',
      isDarkTheme ? 'bg-slate-950' : 'bg-gray-50'
    ]">
      <SupportOverview :is-full-page="true" />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { formatDistanceToNow, parseISO } from 'date-fns'
import {
  ArrowPathIcon,
  ChatBubbleLeftRightIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  DocumentTextIcon,
  LifebuoyIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  ServerStackIcon,
  Squares2X2Icon,
  SunIcon,
  UserGroupIcon,
  UserIcon,
} from '@heroicons/vue/24/outline'

import SupportOverview from './SupportOverview.vue'
import StaffChatInterface from './StaffChatInterface.vue'
import MainOrderChart from './MainOrderChart.vue'
import DashboardCard from './DashboardCard.vue'
import { useToast } from '../../../composables/useToast'
import { useTheme } from '../../../composables/useTheme'
import { useDashboardView } from '../../../composables/useDashboardView'
import { get } from '../../../services/request'
import {
  fetchAdminUserResources,
  searchAdminEntities,
  updateAdminInvoice,
  updateAdminService,
  updateStaffUserProfile,
} from '../../../services/admin'
import type {
  AdminInvoice,
  AdminSearchEntity,
  AdminService,
  AdminUserResources,
  StaffUserProfile,
} from '../../../types/admin'

interface DashboardMetrics {
  users_count: number
  invoices_count: number
  support_tickets_count: number
  active_users_count: number
  pending_invoices_count: number
  open_tickets_count: number
}

type DetailTabId = 'profile' | 'services' | 'invoices' | 'addresses'

type ServiceStatus = 'Active' | 'Pending' | 'Provisioning' | 'Suspended' | 'Cancelled' | 'Terminated'
type BillingTerm = 'monthly' | 'quarterly' | 'semiannually' | 'annually' | 'biennially'

const toast = useToast()
const { isDarkTheme, initTheme, toggleTheme } = useTheme()
const { viewMode, initView, toggleView, getToggleText } = useDashboardView()

const stats = ref<DashboardMetrics | null>(null)
const statsLoading = ref(false)
const lastStatsFetch = ref<Date | null>(null)

const searchQuery = ref('')
const searchResults = ref<AdminSearchEntity[]>([])
const searching = ref(false)
const searchError = ref<string | null>(null)
let searchTimer: number | undefined

const recentSelections = ref<AdminSearchEntity[]>([])

const selectedUser = ref<AdminUserResources | null>(null)
const focusedServiceId = ref<number | null>(null)
const savingUser = ref(false)
const chatExpanded = ref(false)

const userDraft = ref<StaffUserProfile | null>(null)
const serviceDrafts = reactive<Record<number, AdminService>>({})
const serviceOriginals = reactive<Record<number, AdminService>>({})
const serviceSaving = reactive<Record<number, boolean>>({})
const invoiceDrafts = reactive<Record<string, AdminInvoice>>({})
const invoiceOriginals = reactive<Record<string, AdminInvoice>>({})
const invoiceSaving = reactive<Record<string, boolean>>({})

const detailTabs: ReadonlyArray<{ id: DetailTabId; label: string }> = [
  { id: 'profile', label: 'Profile' },
  { id: 'services', label: 'Services' },
  { id: 'invoices', label: 'Invoices' },
  { id: 'addresses', label: 'Addresses' },
]

const activeDetailTab = ref<DetailTabId>('profile')

const serviceStatusOptions: ServiceStatus[] = ['Active', 'Pending', 'Provisioning', 'Suspended', 'Cancelled', 'Terminated']
const billingTerms: BillingTerm[] = ['monthly', 'quarterly', 'semiannually', 'annually', 'biennially']
const invoiceStatusOptions: Array<AdminInvoice['status']> = ['draft', 'pending', 'unpaid', 'paid', 'overdue', 'void']
const paymentMethodOptions = [
  { value: 'CREDITCARD', label: 'Credit card' },
  { value: 'PAYPAL', label: 'PayPal' },
  { value: 'BANK', label: 'Bank transfer' },
]

const permissionCheckboxes = [
  { key: 'can_access_invoices', label: 'Invoice access' },
  { key: 'can_access_helpdesk', label: 'Helpdesk' },
  { key: 'can_view_products', label: 'Products' },
  { key: 'can_process_orders', label: 'Process orders' },
  { key: 'can_use_sso', label: 'SSO access' },
  { key: 'can_manage_domains', label: 'Manage domains' },
] as const satisfies ReadonlyArray<{ key: keyof StaffUserProfile['permissions']; label: string }>

const isValidService = (service: AdminService | null | undefined): service is AdminService =>
  Boolean(service && typeof service.id === 'number')

const isValidInvoice = (invoice: AdminInvoice | null | undefined): invoice is AdminInvoice =>
  Boolean(invoice && typeof invoice.number !== 'undefined' && invoice.number !== null)

const servicesList = computed(() => (selectedUser.value?.services ?? []).filter(isValidService))
const invoicesList = computed(() => (selectedUser.value?.invoices ?? []).filter(isValidInvoice))
const addressesList = computed(() => selectedUser.value?.addresses ?? [])

const serviceEntries = computed(() =>
  servicesList.value
    .map(service => {
      const draft = serviceDrafts[service.id]
      return draft ? { service, draft } : null
    })
    .filter((entry): entry is { service: AdminService; draft: AdminService } => entry !== null)
)

const invoiceEntries = computed(() =>
  invoicesList.value
    .map(invoice => {
      const key = String(invoice.number)
      const draft = invoiceDrafts[key]
      return draft ? { invoice, draft, key } : null
    })
    .filter((entry): entry is { invoice: AdminInvoice; draft: AdminInvoice; key: string } => entry !== null)
)

const lastStatsFetchLabel = computed(() => {
  if (!lastStatsFetch.value) {
    return 'moments ago'
  }

  return formatDistanceToNow(lastStatsFetch.value, { addSuffix: true })
})

const userHasChanges = computed(() => {
  if (!selectedUser.value || !userDraft.value) {
    return false
  }

  return JSON.stringify(userDraft.value) !== JSON.stringify(selectedUser.value.user)
})

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value))

const isServiceDirty = (serviceId: number) => {
  const draft = serviceDrafts[serviceId]
  const original = serviceOriginals[serviceId]
  if (!draft || !original) {
    return false
  }

  return JSON.stringify(draft) !== JSON.stringify(original)
}

const isInvoiceDirty = (invoiceNumber: string) => {
  const draft = invoiceDrafts[invoiceNumber]
  const original = invoiceOriginals[invoiceNumber]
  if (!draft || !original) {
    return false
  }

  return JSON.stringify(draft) !== JSON.stringify(original)
}

const resetServiceDraft = (serviceId: number) => {
  const original = serviceOriginals[serviceId]
  if (!original) {
    return
  }

  serviceDrafts[serviceId] = clone(original)
}

const resetInvoiceDraft = (invoiceNumber: string) => {
  const original = invoiceOriginals[invoiceNumber]
  if (!original) {
    return
  }

  invoiceDrafts[invoiceNumber] = clone(original)
}

const formatRelative = (value?: string | null) => {
  if (!value) {
    return 'Not available'
  }

  try {
    const isoValue = value.includes('T') ? value : `${value}T00:00:00`
    const parsed = parseISO(isoValue)
    return formatDistanceToNow(parsed, { addSuffix: true })
  } catch (error) {
    console.error('Failed to format date', error)
    return value
  }
}

const getRecentSelectionSubtitle = (entity: AdminSearchEntity) => {
  if (entity.type === 'user') {
    return entity.email
  }

  const service = entity as AdminService & { user?: StaffUserProfile }
  return service.user?.email || service.product_domain || 'No domain set'
}

const clearSearchTimer = () => {
  if (searchTimer) {
    window.clearTimeout(searchTimer)
    searchTimer = undefined
  }
}

const handleSearchInput = () => {
  clearSearchTimer()
  const query = searchQuery.value.trim()

  if (!query) {
    searchResults.value = []
    searching.value = false
    searchError.value = null
    return
  }

  searching.value = true
  searchTimer = window.setTimeout(async () => {
    try {
      const results = await searchAdminEntities(query)
      searchResults.value = [
        ...results.users.map((user: StaffUserProfile): AdminSearchEntity => ({ ...user, type: 'user' })),
        ...results.services.map((service: AdminService): AdminSearchEntity => ({ ...service, type: 'service' })),
      ]
      searchError.value = null
    } catch (error) {
      console.error('Search failed', error)
      searchResults.value = []
      searchError.value = 'Search failed. Try again shortly.'
    } finally {
      searching.value = false
    }
  }, 350)
}

const recordRecentSelection = (entity: AdminSearchEntity) => {
  recentSelections.value = [
    entity,
    ...recentSelections.value.filter(existing => !(existing.type === entity.type && existing.id === entity.id)),
  ].slice(0, 6)
}

const initialiseServiceDrafts = (services: Array<AdminService | null | undefined>) => {
  Object.keys(serviceDrafts).forEach(key => {
    const numericKey = Number(key)
    if (!Number.isNaN(numericKey)) {
      delete serviceDrafts[numericKey]
      delete serviceOriginals[numericKey]
      delete serviceSaving[numericKey]
    }
  })

  services.filter(isValidService).forEach(service => {
    serviceDrafts[service.id] = clone(service)
    serviceOriginals[service.id] = clone(service)
    serviceSaving[service.id] = false
  })
}

const initialiseInvoiceDrafts = (invoices: Array<AdminInvoice | null | undefined>) => {
  Object.keys(invoiceDrafts).forEach(key => {
    delete invoiceDrafts[key]
    delete invoiceOriginals[key]
    delete invoiceSaving[key]
  })

  invoices.filter(isValidInvoice).forEach(invoice => {
    invoiceDrafts[String(invoice.number)] = clone(invoice)
    invoiceOriginals[String(invoice.number)] = clone(invoice)
    invoiceSaving[String(invoice.number)] = false
  })
}

const loadUserResources = async (userId: number) => {
  try {
    const resources = await fetchAdminUserResources(userId)
    selectedUser.value = resources
    userDraft.value = clone(resources.user)
    initialiseServiceDrafts(resources.services)
    initialiseInvoiceDrafts(resources.invoices)
    activeDetailTab.value = 'profile'
  } catch (error) {
    console.error('Failed to load user resources', error)
    toast.error('Unable to fetch user resources right now.')
  }
}

const selectSearchResult = async (entity: AdminSearchEntity) => {
  searchQuery.value = ''
  searchResults.value = []
  clearSearchTimer()
  recordRecentSelection(entity)

  if (entity.type === 'user') {
    focusedServiceId.value = null
    await loadUserResources(entity.id)
  } else {
    focusedServiceId.value = entity.id
    const serviceWithUser = entity as AdminService & { user?: StaffUserProfile }
    const userId = serviceWithUser.user?.id
    if (userId) {
      await loadUserResources(userId)
      activeDetailTab.value = 'services'
    } else {
      toast.info('Service selected. Fetching linked user...')
    }
  }
}

const refreshSelectedUser = async () => {
  if (!selectedUser.value) {
    return
  }

  await loadUserResources(selectedUser.value.user.id)
}

const saveUserProfile = async () => {
  if (!selectedUser.value || !userDraft.value) {
    return
  }

  const original = selectedUser.value.user
  const payload: Partial<StaffUserProfile> & { permissions?: StaffUserProfile['permissions'] } = {}

  const fields: Array<keyof StaffUserProfile> = [
    'first_name',
    'last_name',
    'email',
    'company',
    'job_title',
    'phone',
    'location',
    'timezone',
    'is_active',
    'is_staff',
    'is_superuser',
  ]

  fields.forEach(field => {
    const nextValue = userDraft.value?.[field]
    if (nextValue !== original[field]) {
      ;(payload as Record<string, unknown>)[field as string] = nextValue as unknown
    }
  })

  if (JSON.stringify(userDraft.value.permissions) !== JSON.stringify(original.permissions)) {
    payload.permissions = userDraft.value.permissions
  }

  if (!Object.keys(payload).length) {
    toast.info('No profile changes detected.')
    return
  }

  try {
    savingUser.value = true
    const updated = await updateStaffUserProfile(original.id, payload)
    selectedUser.value = {
      ...selectedUser.value,
      user: updated,
    }
    userDraft.value = clone(updated)
    toast.success('Profile saved')
  } catch (error) {
    console.error('Failed to save profile', error)
    toast.error('Unable to save profile changes.')
  } finally {
    savingUser.value = false
  }
}

const saveService = async (serviceId: number) => {
  const draft = serviceDrafts[serviceId]
  const original = serviceOriginals[serviceId]

  if (!draft || !original || !isServiceDirty(serviceId)) {
    return
  }

  const payload: Partial<AdminService> = {}
  ;(['status', 'billingterm', 'recurring_amount', 'next_billing_date', 'payment_method', 'currency'] as Array<keyof AdminService>).forEach(field => {
    if (draft[field] !== original[field]) {
      payload[field] = draft[field]
    }
  })

  if (!Object.keys(payload).length) {
    return
  }

  serviceSaving[serviceId] = true
  try {
    const updated = await updateAdminService(serviceId, payload)
    serviceOriginals[serviceId] = clone({ ...original, ...updated })
    serviceDrafts[serviceId] = clone(serviceOriginals[serviceId])
    toast.success('Service changes saved')
  } catch (error) {
    console.error('Failed to save service', error)
    toast.error('Unable to save service changes.')
  } finally {
    serviceSaving[serviceId] = false
  }
}

const saveInvoice = async (invoiceKey: string) => {
  const draft = invoiceDrafts[invoiceKey]
  const original = invoiceOriginals[invoiceKey]

  if (!draft || !original || !isInvoiceDirty(invoiceKey)) {
    return
  }

  const payload: Partial<AdminInvoice> = {}
  ;(['status', 'due_date', 'issue_date', 'payment_method', 'total_amount'] as Array<keyof AdminInvoice>).forEach(field => {
    if (draft[field] !== original[field]) {
      payload[field] = draft[field]
    }
  })

  if (payload.due_date) {
    payload.due_date = payload.due_date.includes('T') ? payload.due_date : `${payload.due_date}T00:00:00`
  }

  if (payload.issue_date) {
    payload.issue_date = payload.issue_date.includes('T') ? payload.issue_date : `${payload.issue_date}T00:00:00`
  }

  const invoiceNumber = original.number
  invoiceSaving[invoiceKey] = true
  try {
    const updated = await updateAdminInvoice(invoiceNumber, payload)
    invoiceOriginals[invoiceKey] = clone({ ...original, ...updated })
    invoiceDrafts[invoiceKey] = clone(invoiceOriginals[invoiceKey])
    toast.success('Invoice updated')
  } catch (error) {
    console.error('Failed to save invoice', error)
    toast.error('Unable to update invoice.')
  } finally {
    invoiceSaving[invoiceKey] = false
  }
}

const fetchStats = async () => {
  statsLoading.value = true
  try {
    const data = await get('/api/dashboard/stats/')
    stats.value = data
    lastStatsFetch.value = new Date()
  } catch (error) {
    console.error('Failed to fetch dashboard stats', error)
    toast.error('Unable to load dashboard metrics.')
  } finally {
    statsLoading.value = false
  }
}

onMounted(() => {
  initTheme()
  initView()
  fetchStats()
})
</script>

<style scoped>
/* Tailwind utility classes provide the styling for this dashboard. */

</style>
