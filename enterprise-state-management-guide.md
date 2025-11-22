# Enterprise State Management: How Big Companies Use Redux, React Query, Context API & useState

## Table of Contents
1. [State Management Architecture Overview](#state-management-architecture-overview)
2. [Tool-Specific Use Cases](#tool-specific-use-cases)
3. [Real Company Examples](#real-company-examples)
4. [State Classification Framework](#state-classification-framework)
5. [Architecture Patterns](#architecture-patterns)
6. [Implementation Examples](#implementation-examples)
7. [Decision Matrix](#decision-matrix)
8. [Migration Strategies](#migration-strategies)

## State Management Architecture Overview

### The Four Pillars of Enterprise State Management

Large companies typically use a **layered approach** to state management, where each tool serves a specific purpose:

```typescript
// Enterprise State Management Stack
┌─────────────────────────────────────────────────────────┐
│                    Component State                       │
│                     (useState)                          │
├─────────────────────────────────────────────────────────┤
│                   Shared UI State                       │
│              (Context API / Zustand)                    │
├─────────────────────────────────────────────────────────┤
│                Complex Global State                     │
│                     (Redux)                             │
├─────────────────────────────────────────────────────────┤
│                   Server State                          │
│              (React Query / SWR)                        │
└─────────────────────────────────────────────────────────┘
```

### Why Multiple Tools?

**Different state types have different requirements:**

| State Type | Lifecycle | Complexity | Sharing | Tool |
|------------|-----------|------------|---------|------|
| **Component State** | Component lifetime | Simple | Local only | useState |
| **UI State** | App session | Medium | Few components | Context API |
| **Global Business Logic** | App session | High | Many components | Redux |
| **Server Data** | Network dependent | High | Cache-based | React Query |

## Tool-Specific Use Cases

### 1. useState - Component-Level State

**What it's used for:**
- Form inputs and validation
- Modal open/close states
- Loading states for individual components
- Temporary UI interactions

**Real-world examples:**
```typescript
// Netflix: Video player controls
const VideoPlayer = () => {
  const [isPlaying, setIsPlaying] = useState(false)
  const [volume, setVolume] = useState(0.8)
  const [showControls, setShowControls] = useState(true)
  const [currentTime, setCurrentTime] = useState(0)
}

// Shopify: Product form
const ProductForm = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    price: 0
  })
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errors, setErrors] = useState({})
}

// Airbnb: Search filters
const SearchFilters = () => {
  const [dateRange, setDateRange] = useState({ start: null, end: null })
  const [guests, setGuests] = useState(1)
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false)
}
```

**Why useState here?**
- State is **local** to the component
- **Short lifecycle** (component mount/unmount)
- **Simple data** that doesn't need complex updates
- **No sharing** with other components needed

### 2. Context API - Shared UI State

**What it's used for:**
- Theme management (dark/light mode)
- Language/internationalization
- User authentication status
- Simple shared UI states

**Real-world examples:**
```typescript
// Spotify: Theme Context
const ThemeContext = createContext()

const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark')
  const [accentColor, setAccentColor] = useState('green')
  
  return (
    <ThemeContext.Provider value={{ theme, setTheme, accentColor, setAccentColor }}>
      {children}
    </ThemeContext.Provider>
  )
}

// GitHub: Authentication Context
const AuthContext = createContext()

const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)
  
  const login = async (credentials) => {
    // Simple auth logic
  }
  
  return (
    <AuthContext.Provider value={{ user, login, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

// Discord: Notification Settings Context
const NotificationContext = createContext()

const NotificationProvider = ({ children }) => {
  const [preferences, setPreferences] = useState({
    soundEnabled: true,
    desktopNotifications: false,
    emailNotifications: true
  })
  
  return (
    <NotificationContext.Provider value={{ preferences, setPreferences }}>
      {children}
    </NotificationContext.Provider>
  )
}
```

**Why Context API here?**
- State is **shared** across multiple components
- **Medium complexity** - simple objects or primitives
- **Infrequent updates** that don't cause performance issues
- **Tree-wide availability** without prop drilling

### 3. Redux - Complex Global State

**What it's used for:**
- Complex business logic
- Cross-feature state dependencies
- Time-travel debugging needs
- Large team coordination

**Real-world examples:**

#### Facebook/Meta: News Feed State
```typescript
// Redux structure for Facebook News Feed
const feedSlice = createSlice({
  name: 'feed',
  initialState: {
    posts: [],
    filters: {
      friendsOnly: false,
      mediaType: 'all',
      sortBy: 'recent'
    },
    pagination: {
      page: 1,
      hasMore: true,
      loading: false
    },
    interactions: {
      likedPosts: new Set(),
      sharedPosts: new Set(),
      savedPosts: new Set()
    }
  },
  reducers: {
    likePost: (state, action) => {
      state.interactions.likedPosts.add(action.payload.postId)
      // Update post like count
      const post = state.posts.find(p => p.id === action.payload.postId)
      if (post) post.likeCount += 1
    },
    updateFilter: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
      // Reset pagination when filters change
      state.pagination.page = 1
      state.posts = []
    }
  }
})

// Multiple components depend on this state
const NewsFeed = () => {
  const posts = useSelector(state => state.feed.posts)
  const filters = useSelector(state => state.feed.filters)
  // Component logic...
}

const FilterBar = () => {
  const filters = useSelector(state => state.feed.filters)
  const dispatch = useDispatch()
  // Component logic...
}
```

#### Slack: Workspace State Management
```typescript
// Complex state with multiple interconnected features
const workspaceSlice = createSlice({
  name: 'workspace',
  initialState: {
    currentWorkspace: null,
    channels: [],
    users: [],
    messages: {},
    notifications: {
      unreadCounts: {},
      mentionCounts: {},
      mutedChannels: []
    },
    ui: {
      sidebarCollapsed: false,
      activeChannel: null,
      searchResults: [],
      modalStack: []
    }
  },
  reducers: {
    receiveMessage: (state, action) => {
      const { channelId, message } = action.payload
      
      // Add message to channel
      if (!state.messages[channelId]) {
        state.messages[channelId] = []
      }
      state.messages[channelId].push(message)
      
      // Update unread count if not active channel
      if (state.ui.activeChannel !== channelId) {
        state.notifications.unreadCounts[channelId] = 
          (state.notifications.unreadCounts[channelId] || 0) + 1
      }
      
      // Update mention count if message mentions user
      if (message.mentions.includes(state.currentUser.id)) {
        state.notifications.mentionCounts[channelId] = 
          (state.notifications.mentionCounts[channelId] || 0) + 1
      }
    }
  }
})
```

#### E-commerce: Shopping Experience
```typescript
// Amazon-like shopping state
const shoppingSlice = createSlice({
  name: 'shopping',
  initialState: {
    search: {
      query: '',
      filters: {
        category: 'all',
        priceRange: { min: 0, max: 1000 },
        rating: 0,
        brand: [],
        availability: 'all'
      },
      sort: 'relevance',
      results: [],
      pagination: { page: 1, totalPages: 0 }
    },
    comparison: {
      items: [],
      isVisible: false
    },
    recentlyViewed: [],
    recommendations: {
      forYou: [],
      frequentlyBoughtTogether: [],
      similarItems: []
    }
  },
  reducers: {
    updateSearchFilters: (state, action) => {
      state.search.filters = { ...state.search.filters, ...action.payload }
      // Reset pagination and results when filters change
      state.search.pagination.page = 1
      state.search.results = []
    },
    addToComparison: (state, action) => {
      if (state.comparison.items.length < 4) {
        state.comparison.items.push(action.payload)
        state.comparison.isVisible = true
      }
    },
    addToRecentlyViewed: (state, action) => {
      const item = action.payload
      // Remove if already exists
      state.recentlyViewed = state.recentlyViewed.filter(i => i.id !== item.id)
      // Add to front
      state.recentlyViewed.unshift(item)
      // Keep only last 20 items
      state.recentlyViewed = state.recentlyViewed.slice(0, 20)
    }
  }
})
```

**Why Redux here?**
- **Complex business logic** with interdependent state updates
- **Multiple features** that need to coordinate state changes
- **Time-travel debugging** for complex user flows
- **Large teams** need predictable state patterns
- **Performance optimization** through selective subscriptions

### 4. React Query - Server State Management

**What it's used for:**
- API data fetching and caching
- Background data synchronization
- Optimistic updates
- Server state normalization

**Real-world examples:**

#### Twitter: Timeline Management
```typescript
// Twitter timeline with infinite scroll and real-time updates
const useTimeline = (timelineType) => {
  return useInfiniteQuery({
    queryKey: ['timeline', timelineType],
    queryFn: ({ pageParam = 0 }) => 
      fetchTimeline({ type: timelineType, cursor: pageParam }),
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 1000 * 60, // 1 minute
    refetchInterval: 1000 * 30, // Refetch every 30 seconds
  })
}

// Tweet actions with optimistic updates
const useTweetActions = () => {
  const queryClient = useQueryClient()
  
  const likeTweet = useMutation({
    mutationFn: ({ tweetId }) => api.likeTweet(tweetId),
    onMutate: async ({ tweetId }) => {
      // Optimistic update
      queryClient.setQueryData(['tweet', tweetId], (old) => ({
        ...old,
        liked: true,
        likeCount: old.likeCount + 1
      }))
    },
    onError: (err, { tweetId }, context) => {
      // Rollback on error
      queryClient.setQueryData(['tweet', tweetId], context.previousTweet)
    },
    onSuccess: () => {
      // Invalidate related queries
      queryClient.invalidateQueries(['timeline'])
    }
  })
  
  return { likeTweet: likeTweet.mutate }
}
```

#### LinkedIn: Profile and Connections
```typescript
// LinkedIn profile management
const useProfile = (userId) => {
  return useQuery({
    queryKey: ['profile', userId],
    queryFn: () => api.getProfile(userId),
    staleTime: 1000 * 60 * 10, // 10 minutes
    select: (data) => ({
      ...data,
      // Computed properties
      fullName: `${data.firstName} ${data.lastName}`,
      connectionDegree: calculateConnectionDegree(data.connectionLevel)
    })
  })
}

// Network connections with complex caching
const useConnections = () => {
  return useQuery({
    queryKey: ['connections'],
    queryFn: api.getConnections,
    select: (data) => ({
      connections: data.connections,
      // Group connections by industry
      byIndustry: data.connections.reduce((acc, connection) => {
        const industry = connection.industry || 'Other'
        acc[industry] = acc[industry] || []
        acc[industry].push(connection)
        return acc
      }, {}),
      // Recent connections (last 30 days)
      recent: data.connections.filter(c => 
        Date.now() - new Date(c.connectedAt).getTime() < 30 * 24 * 60 * 60 * 1000
      )
    })
  })
}
```

#### Netflix: Content Management
```typescript
// Netflix content browsing and recommendations
const useContentRow = (category) => {
  return useQuery({
    queryKey: ['content', category],
    queryFn: () => api.getContentByCategory(category),
    staleTime: 1000 * 60 * 15, // 15 minutes
    select: (data) => ({
      ...data,
      // Precompute thumbnail URLs for different sizes
      items: data.items.map(item => ({
        ...item,
        thumbnails: {
          small: `${item.thumbnailBase}?w=300`,
          medium: `${item.thumbnailBase}?w=600`,
          large: `${item.thumbnailBase}?w=1200`
        }
      }))
    })
  })
}

// User viewing history and progress
const useViewingProgress = () => {
  const queryClient = useQueryClient()
  
  const updateProgress = useMutation({
    mutationFn: ({ contentId, progress, duration }) =>
      api.updateViewingProgress({ contentId, progress, duration }),
    onMutate: async ({ contentId, progress }) => {
      // Optimistic update for smooth progress bar
      queryClient.setQueryData(['viewingProgress'], (old) => ({
        ...old,
        [contentId]: { ...old[contentId], progress }
      }))
    },
    // Don't rollback on error for progress updates
    retry: 3
  })
  
  return { updateProgress: updateProgress.mutate }
}
```

**Why React Query here?**
- **Server data** needs caching and synchronization
- **Background updates** keep data fresh
- **Optimistic updates** improve user experience
- **Complex caching strategies** (stale-while-revalidate, etc.)
- **Automatic retries** and error handling

## Real Company Examples

### 1. Shopify Admin Dashboard

```typescript
// State management architecture breakdown

// 1. useState: Form interactions
const ProductForm = () => {
  const [isDirty, setIsDirty] = useState(false)
  const [validationErrors, setValidationErrors] = useState({})
  const [showImageUploader, setShowImageUploader] = useState(false)
}

// 2. Context API: Admin theme and settings
const AdminContext = createContext()
const AdminProvider = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [theme, setTheme] = useState('light')
  const [notifications, setNotifications] = useState([])
}

// 3. Redux: Complex business state
const storeSlice = createSlice({
  name: 'store',
  initialState: {
    orders: {
      filter: 'all',
      sortBy: 'date',
      selected: [],
      bulkActions: []
    },
    inventory: {
      lowStockAlerts: [],
      trackingEnabled: true,
      locations: []
    },
    analytics: {
      dateRange: { start: null, end: null },
      metrics: ['sales', 'orders', 'visitors'],
      comparePeriod: false
    }
  }
})

// 4. React Query: Server data
const useProducts = (filters) => {
  return useQuery({
    queryKey: ['products', filters],
    queryFn: () => api.getProducts(filters),
    keepPreviousData: true
  })
}

const useOrders = () => {
  return useQuery({
    queryKey: ['orders'],
    queryFn: api.getOrders,
    refetchInterval: 30000 // Real-time updates
  })
}
```

### 2. Discord Chat Application

```typescript
// Complex real-time application state management

// 1. useState: Message input and UI interactions
const MessageInput = () => {
  const [message, setMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const [attachments, setAttachments] = useState([])
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
}

// 2. Context API: User preferences and themes
const UserPreferencesContext = createContext()
const UserPreferencesProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark')
  const [fontSize, setFontSize] = useState('medium')
  const [soundEnabled, setSoundEnabled] = useState(true)
  const [compactMode, setCompactMode] = useState(false)
}

// 3. Redux: Complex chat state
const chatSlice = createSlice({
  name: 'chat',
  initialState: {
    guilds: {},
    channels: {},
    messages: {},
    users: {},
    voice: {
      currentChannel: null,
      participants: [],
      speaking: [],
      muted: false,
      deafened: false
    },
    ui: {
      selectedGuild: null,
      selectedChannel: null,
      memberListVisible: true,
      userPopout: null
    }
  },
  reducers: {
    receiveMessage: (state, action) => {
      const { channelId, message } = action.payload
      
      // Add message to channel
      if (!state.messages[channelId]) {
        state.messages[channelId] = []
      }
      state.messages[channelId].push(message)
      
      // Update last read timestamp
      state.channels[channelId].lastRead = message.timestamp
      
      // Add user to cache if not exists
      if (!state.users[message.authorId]) {
        state.users[message.authorId] = message.author
      }
    },
    joinVoiceChannel: (state, action) => {
      const { channelId, user } = action.payload
      state.voice.currentChannel = channelId
      state.voice.participants.push(user)
    }
  }
})

// 4. React Query: Server data and real-time sync
const useGuildData = (guildId) => {
  return useQuery({
    queryKey: ['guild', guildId],
    queryFn: () => api.getGuild(guildId),
    staleTime: 1000 * 60 * 5 // 5 minutes
  })
}

const useMessages = (channelId) => {
  return useInfiniteQuery({
    queryKey: ['messages', channelId],
    queryFn: ({ pageParam }) => 
      api.getMessages(channelId, { before: pageParam }),
    getNextPageParam: (lastPage) => 
      lastPage.messages[0]?.id,
    select: (data) => ({
      messages: data.pages.flatMap(page => page.messages).reverse(),
      hasMore: data.pages[data.pages.length - 1]?.hasMore
    })
  })
}
```

### 3. Airbnb Booking Platform

```typescript
// Travel booking platform state architecture

// 1. useState: Search and booking forms
const SearchForm = () => {
  const [destination, setDestination] = useState('')
  const [dates, setDates] = useState({ checkIn: null, checkOut: null })
  const [guests, setGuests] = useState({ adults: 2, children: 0, infants: 0 })
  const [showGuestPicker, setShowGuestPicker] = useState(false)
}

const BookingForm = () => {
  const [paymentMethod, setPaymentMethod] = useState(null)
  const [guestDetails, setGuestDetails] = useState({})
  const [specialRequests, setSpecialRequests] = useState('')
  const [agreedToTerms, setAgreedToTerms] = useState(false)
}

// 2. Context API: User session and preferences
const UserSessionContext = createContext()
const UserSessionProvider = ({ children }) => {
  const [currency, setCurrency] = useState('USD')
  const [language, setLanguage] = useState('en')
  const [region, setRegion] = useState('US')
  const [measurementUnit, setMeasurementUnit] = useState('imperial')
}

// 3. Redux: Search and booking state
const searchSlice = createSlice({
  name: 'search',
  initialState: {
    criteria: {
      location: null,
      checkIn: null,
      checkOut: null,
      guests: { adults: 2, children: 0, infants: 0 }
    },
    filters: {
      priceRange: { min: 0, max: 1000 },
      propertyTypes: [],
      amenities: [],
      instantBook: false,
      superhost: false,
      rating: 0
    },
    results: {
      listings: [],
      totalCount: 0,
      facets: {},
      map: {
        bounds: null,
        zoom: 12,
        center: null
      }
    },
    ui: {
      view: 'list', // 'list' | 'map' | 'gallery'
      sortBy: 'recommended',
      selectedListing: null
    }
  },
  reducers: {
    updateSearchCriteria: (state, action) => {
      state.criteria = { ...state.criteria, ...action.payload }
      // Clear results when search criteria changes
      state.results.listings = []
    },
    applyFilters: (state, action) => {
      state.filters = { ...state.filters, ...action.payload }
      // Trigger re-search logic handled by middleware
    }
  }
})

const bookingSlice = createSlice({
  name: 'booking',
  initialState: {
    currentBooking: null,
    step: 'dates', // 'dates' | 'guests' | 'payment' | 'confirmation'
    pricing: {
      basePrice: 0,
      cleaningFee: 0,
      serviceFee: 0,
      taxes: 0,
      total: 0
    },
    payments: {
      methods: [],
      selected: null,
      processing: false
    }
  },
  reducers: {
    startBooking: (state, action) => {
      const { listing, checkIn, checkOut, guests } = action.payload
      state.currentBooking = { listing, checkIn, checkOut, guests }
      state.step = 'guests'
    },
    calculatePricing: (state, action) => {
      // Complex pricing calculation logic
      const { nights, basePrice, cleaningFee } = action.payload
      state.pricing.basePrice = nights * basePrice
      state.pricing.cleaningFee = cleaningFee
      state.pricing.serviceFee = state.pricing.basePrice * 0.14
      state.pricing.taxes = state.pricing.basePrice * 0.12
      state.pricing.total = Object.values(state.pricing).reduce((sum, val) => sum + val, 0)
    }
  }
})

// 4. React Query: Listings and booking data
const useSearchListings = (criteria, filters) => {
  return useQuery({
    queryKey: ['listings', criteria, filters],
    queryFn: () => api.searchListings({ ...criteria, ...filters }),
    enabled: !!criteria.location,
    keepPreviousData: true,
    staleTime: 1000 * 60 * 5, // 5 minutes
    select: (data) => ({
      ...data,
      // Pre-process listings for UI
      listings: data.listings.map(listing => ({
        ...listing,
        priceDisplay: `$${listing.price}`,
        ratingDisplay: listing.rating ? `${listing.rating.toFixed(1)} (${listing.reviewCount})` : 'New'
      }))
    })
  })
}

const useBookingMutation = () => {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (bookingData) => api.createBooking(bookingData),
    onSuccess: (newBooking) => {
      // Update user's bookings cache
      queryClient.setQueryData(['userBookings'], (old) => 
        [newBooking, ...(old || [])]
      )
      // Clear search cache to update availability
      queryClient.invalidateQueries(['listings'])
    }
  })
}
```

### 4. GitHub Code Repository Platform

```typescript
// Developer platform with complex file and project management

// 1. useState: File editor and UI interactions
const CodeEditor = () => {
  const [code, setCode] = useState('')
  const [cursorPosition, setCursorPosition] = useState({ line: 1, column: 1 })
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)
  const [findDialogOpen, setFindDialogOpen] = useState(false)
}

const PullRequestReview = () => {
  const [reviewComment, setReviewComment] = useState('')
  const [reviewStatus, setReviewStatus] = useState('pending')
  const [selectedLines, setSelectedLines] = useState([])
}

// 2. Context API: Developer preferences
const DeveloperPreferencesContext = createContext()
const DeveloperPreferencesProvider = ({ children }) => {
  const [theme, setTheme] = useState('dark')
  const [keyboardShortcuts, setKeyboardShortcuts] = useState('vim')
  const [codeFont, setCodeFont] = useState('Monaco')
  const [tabSize, setTabSize] = useState(2)
}

// 3. Redux: Repository and project state
const repositorySlice = createSlice({
  name: 'repository',
  initialState: {
    current: null,
    tree: {
      files: [],
      currentPath: '',
      expandedFolders: [],
      selectedFile: null
    },
    commits: {
      history: [],
      selected: null,
      compareMode: false,
      compareBranches: { base: null, compare: null }
    },
    branches: {
      current: 'main',
      list: [],
      ahead: 0,
      behind: 0
    },
    pullRequests: {
      open: [],
      closed: [],
      merged: [],
      drafts: []
    },
    issues: {
      open: [],
      closed: [],
      filters: {
        assignee: 'all',
        labels: [],
        milestone: null,
        sort: 'newest'
      }
    }
  },
  reducers: {
    selectFile: (state, action) => {
      state.tree.selectedFile = action.payload
      // Add to recently opened files
      if (!state.recentFiles) state.recentFiles = []
      state.recentFiles = [
        action.payload,
        ...state.recentFiles.filter(f => f.path !== action.payload.path)
      ].slice(0, 10)
    },
    switchBranch: (state, action) => {
      state.branches.current = action.payload
      // Clear file tree when switching branches
      state.tree.files = []
      state.tree.selectedFile = null
    }
  }
})

// 4. React Query: Repository data and Git operations
const useRepositoryTree = (owner, repo, branch, path = '') => {
  return useQuery({
    queryKey: ['repoTree', owner, repo, branch, path],
    queryFn: () => api.getRepositoryTree(owner, repo, branch, path),
    staleTime: 1000 * 60 * 2, // 2 minutes
    select: (data) => ({
      ...data,
      // Sort files and folders
      items: [
        ...data.items.filter(item => item.type === 'dir').sort((a, b) => a.name.localeCompare(b.name)),
        ...data.items.filter(item => item.type === 'file').sort((a, b) => a.name.localeCompare(b.name))
      ]
    })
  })
}

const useFileContent = (owner, repo, branch, path) => {
  return useQuery({
    queryKey: ['fileContent', owner, repo, branch, path],
    queryFn: () => api.getFileContent(owner, repo, branch, path),
    enabled: !!path,
    staleTime: 1000 * 60 * 5, // 5 minutes
    select: (data) => ({
      ...data,
      // Parse content based on file type
      content: data.encoding === 'base64' ? atob(data.content) : data.content,
      language: detectLanguageFromPath(path),
      size: new Blob([data.content]).size
    })
  })
}

const useCommitHistory = (owner, repo, branch) => {
  return useInfiniteQuery({
    queryKey: ['commits', owner, repo, branch],
    queryFn: ({ pageParam = 1 }) => 
      api.getCommits(owner, repo, branch, { page: pageParam }),
    getNextPageParam: (lastPage, pages) => 
      lastPage.hasMore ? pages.length + 1 : undefined,
    select: (data) => ({
      commits: data.pages.flatMap(page => page.commits),
      totalCount: data.pages[0]?.totalCount || 0
    })
  })
}
```

## State Classification Framework

### The LRUD Framework

Big companies often use the **LRUD** (Local, Regional, Universal, Data) classification:

```typescript
// L - Local State (useState)
const [inputValue, setInputValue] = useState('')

// R - Regional State (Context API)
const { theme } = useContext(ThemeContext)

// U - Universal State (Redux)
const cartItems = useSelector(state => state.cart.items)

// D - Data State (React Query)
const { data: products } = useQuery(['products'], fetchProducts)
```

### Decision Tree

```
Is the state...

├── Only needed in one component?
│   └── Use useState
├── Shared between a few related components?
│   └── Use Context API
├── Complex business logic with many interdependencies?
│   └── Use Redux
└── Coming from a server/API?
    └── Use React Query
```

### Performance Considerations

| Tool | Re-render Scope | Performance Impact |
|------|----------------|-------------------|
| **useState** | Single component | Minimal |
| **Context API** | All consumers | Medium (can be optimized) |
| **Redux** | Connected components only | Low (with selectors) |
| **React Query** | Components using the data | Low (built-in optimizations) |

## Architecture Patterns

### 1. The Layered Pattern (Most Common)

```typescript
// Used by: Netflix, Spotify, Airbnb
const AppArchitecture = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ReduxProvider store={store}>
        <ThemeProvider> {/* Context API */}
          <AuthProvider> {/* Context API */}
            <Router>
              <Routes>
                <Route path="/" element={<HomePage />} />
                {/* Each page manages its own useState */}
              </Routes>
            </Router>
          </AuthProvider>
        </ThemeProvider>
      </ReduxProvider>
    </QueryClientProvider>
  )
}
```

### 2. The Feature-First Pattern

```typescript
// Used by: GitHub, Slack, Linear
// Each feature encapsulates its own state management

// Feature: Chat
const ChatFeature = () => {
  // Local UI state
  const [messageInput, setMessageInput] = useState('')
  
  // Feature-specific Redux slice
  const chatState = useSelector(state => state.chat)
  
  // Server data
  const { data: messages } = useQuery(['messages', chatState.activeChannel])
  
  // Feature context for shared UI state
  return (
    <ChatUIProvider>
      <MessageList />
      <MessageInput />
      <UserList />
    </ChatUIProvider>
  )
}
```

### 3. The Micro-Frontend Pattern

```typescript
// Used by: Large enterprises with multiple teams
// Each micro-frontend manages its own state

// Main Shell
const MainShell = () => {
  // Only shell-level state in Redux
  const navigation = useSelector(state => state.navigation)
  
  return (
    <NavigationProvider value={navigation}>
      <Header />
      <Sidebar />
      <main>
        {/* Each micro-frontend is independent */}
        <ProductCatalogMF />
        <ShoppingCartMF />
        <UserProfileMF />
      </main>
    </NavigationProvider>
  )
}

// Product Catalog Micro-Frontend
const ProductCatalogMF = () => {
  // Independent state management
  return (
    <QueryClientProvider client={catalogQueryClient}>
      <ReduxProvider store={catalogStore}>
        <ProductCatalog />
      </ReduxProvider>
    </QueryClientProvider>
  )
}
```

## Implementation Examples

### Complete E-commerce Example

```typescript
// 1. Component State - Product form
const ProductForm = () => {
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    description: ''
  })
  const [errors, setErrors] = useState({})
  const [isSubmitting, setIsSubmitting] = useState(false)
  
  const handleSubmit = async (e) => {
    e.preventDefault()
    setIsSubmitting(true)
    // Submit logic...
  }
}

// 2. Context API - Shopping preferences
const ShoppingPreferencesContext = createContext()

const ShoppingPreferencesProvider = ({ children }) => {
  const [currency, setCurrency] = useState('USD')
  const [language, setLanguage] = useState('en')
  const [shippingAddress, setShippingAddress] = useState(null)
  
  return (
    <ShoppingPreferencesContext.Provider 
      value={{
        currency, setCurrency,
        language, setLanguage,
        shippingAddress, setShippingAddress
      }}
    >
      {children}
    </ShoppingPreferencesContext.Provider>
  )
}

// 3. Redux - Complex shopping state
const shoppingSlice = createSlice({
  name: 'shopping',
  initialState: {
    cart: {
      items: [],
      appliedCoupons: [],
      shippingMethod: null,
      total: 0
    },
    wishlist: {
      items: [],
      lists: [] // Multiple wishlists
    },
    comparison: {
      items: [],
      categories: []
    },
    search: {
      query: '',
      filters: {
        category: [],
        brand: [],
        priceRange: { min: 0, max: 1000 },
        rating: 0,
        inStock: false
      },
      results: [],
      facets: {}
    }
  },
  reducers: {
    addToCart: (state, action) => {
      const { product, quantity } = action.payload
      const existingItem = state.cart.items.find(item => item.id === product.id)
      
      if (existingItem) {
        existingItem.quantity += quantity
      } else {
        state.cart.items.push({ ...product, quantity })
      }
      
      // Recalculate total
      state.cart.total = calculateCartTotal(state.cart)
    },
    applyCoupon: (state, action) => {
      const coupon = action.payload
      state.cart.appliedCoupons.push(coupon)
      state.cart.total = calculateCartTotal(state.cart)
    },
    updateSearchFilters: (state, action) => {
      state.search.filters = { ...state.search.filters, ...action.payload }
      // Clear results to trigger new search
      state.search.results = []
    }
  }
})

// 4. React Query - Product data
const useProducts = (searchParams) => {
  return useQuery({
    queryKey: ['products', searchParams],
    queryFn: () => api.searchProducts(searchParams),
    keepPreviousData: true,
    staleTime: 1000 * 60 * 5, // 5 minutes
  })
}

const useProductDetails = (productId) => {
  return useQuery({
    queryKey: ['product', productId],
    queryFn: () => api.getProduct(productId),
    staleTime: 1000 * 60 * 10, // 10 minutes
    select: (data) => ({
      ...data,
      // Computed properties
      discountPercentage: data.originalPrice 
        ? Math.round(((data.originalPrice - data.price) / data.originalPrice) * 100)
        : 0,
      isOnSale: data.originalPrice > data.price,
      estimatedDelivery: calculateDeliveryDate(data.shippingOptions)
    })
  })
}

const useCart = () => {
  const queryClient = useQueryClient()
  
  const { data: serverCart } = useQuery({
    queryKey: ['cart'],
    queryFn: api.getCart,
    staleTime: 1000 * 30, // 30 seconds
  })
  
  const addToCart = useMutation({
    mutationFn: ({ productId, quantity }) => 
      api.addToCart({ productId, quantity }),
    onMutate: async ({ productId, quantity }) => {
      // Optimistic update
      await queryClient.cancelQueries(['cart'])
      const previousCart = queryClient.getQueryData(['cart'])
      
      queryClient.setQueryData(['cart'], (old) => {
        const newItems = [...(old?.items || [])]
        const existingIndex = newItems.findIndex(item => item.productId === productId)
        
        if (existingIndex >= 0) {
          newItems[existingIndex].quantity += quantity
        } else {
          newItems.push({ productId, quantity })
        }
        
        return { ...old, items: newItems }
      })
      
      return { previousCart }
    },
    onError: (err, variables, context) => {
      queryClient.setQueryData(['cart'], context.previousCart)
    },
    onSettled: () => {
      queryClient.invalidateQueries(['cart'])
    }
  })
  
  return {
    cart: serverCart,
    addToCart: addToCart.mutate,
    isAddingToCart: addToCart.isLoading
  }
}

// Usage in components
const ProductPage = ({ productId }) => {
  // React Query for server data
  const { data: product, isLoading } = useProductDetails(productId)
  const { addToCart } = useCart()
  
  // Redux for global state
  const dispatch = useDispatch()
  const comparisonItems = useSelector(state => state.shopping.comparison.items)
  
  // Context API for preferences
  const { currency } = useContext(ShoppingPreferencesContext)
  
  // useState for component state
  const [selectedVariant, setSelectedVariant] = useState(null)
  const [quantity, setQuantity] = useState(1)
  const [showImageGallery, setShowImageGallery] = useState(false)
  
  const handleAddToCart = () => {
    addToCart({ 
      productId: product.id, 
      variantId: selectedVariant?.id,
      quantity 
    })
  }
  
  const handleAddToComparison = () => {
    dispatch(addToComparison(product))
  }
}
```

## Decision Matrix

### When to Use Each Tool

| Scenario | useState | Context API | Redux | React Query |
|----------|---------|-------------|-------|-------------|
| **Form input handling** | ✅ Perfect | ❌ Overkill | ❌ Overkill | ❌ Wrong tool |
| **Theme management** | ❌ Limited scope | ✅ Perfect | 🟡 Possible but heavy | ❌ Wrong tool |
| **Shopping cart (local)** | ❌ Limited scope | 🟡 Simple cases | ✅ Complex cases | ❌ Not persistent |
| **Shopping cart (server)** | ❌ Limited scope | ❌ No sync | 🟡 With middleware | ✅ Perfect |
| **User authentication** | ❌ Limited scope | ✅ Simple auth | 🟡 Complex auth | 🟡 Auth + user data |
| **Product search filters** | ❌ Limited scope | ❌ Too frequent updates | ✅ Perfect | ❌ Wrong tool |
| **API data caching** | ❌ Manual work | ❌ Manual work | ❌ Manual work | ✅ Perfect |
| **Real-time notifications** | ❌ Limited scope | 🟡 Simple cases | ✅ Complex cases | ❌ Not designed for this |
| **Multi-step forms** | 🟡 Simple forms | ❌ Too frequent updates | ✅ Complex forms | ❌ Wrong tool |
| **Undo/Redo functionality** | ❌ Manual implementation | ❌ Manual implementation | ✅ Built-in support | ❌ Wrong tool |

### Team Size Considerations

| Team Size | Recommended Stack | Reason |
|-----------|------------------|---------|
| **1-3 developers** | useState + Context API + React Query | Simplicity, less coordination needed |
| **4-10 developers** | useState + Context API + Redux + React Query | Balance of structure and flexibility |
| **10+ developers** | Full Redux + React Query + Strict patterns | Predictability, team coordination |

### Application Complexity

| Complexity | State Management Strategy |
|------------|--------------------------|
| **Simple** | useState + Context API for theme/auth |
| **Medium** | Above + React Query for server data |
| **Complex** | Above + Redux for business logic |
| **Enterprise** | Above + Middleware + DevTools + Testing |

## Migration Strategies

### 1. From useState to Context API

```typescript
// Before: Prop drilling
const App = () => {
  const [theme, setTheme] = useState('light')
  return <Header theme={theme} onThemeChange={setTheme} />
}

// After: Context API
const ThemeContext = createContext()

const App = () => {
  const [theme, setTheme] = useState('light')
  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <Header />
    </ThemeContext.Provider>
  )
}
```

### 2. From Context API to Redux

```typescript
// Before: Context API with complex logic
const CartContext = createContext()

const CartProvider = ({ children }) => {
  const [items, setItems] = useState([])
  
  const addItem = (product) => {
    setItems(prev => {
      // Complex logic here becomes unwieldy
      const existing = prev.find(item => item.id === product.id)
      if (existing) {
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      }
      return [...prev, { ...product, quantity: 1 }]
    })
  }
}

// After: Redux with clear actions
const cartSlice = createSlice({
  name: 'cart',
  initialState: { items: [] },
  reducers: {
    addItem: (state, action) => {
      const product = action.payload
      const existing = state.items.find(item => item.id === product.id)
      
      if (existing) {
        existing.quantity += 1
      } else {
        state.items.push({ ...product, quantity: 1 })
      }
    }
  }
})
```

### 3. From Manual API Calls to React Query

```typescript
// Before: Manual API management
const ProductList = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true)
        const response = await api.getProducts()
        setProducts(response.data)
      } catch (err) {
        setError(err)
      } finally {
        setLoading(false)
      }
    }
    
    fetchProducts()
  }, [])
}

// After: React Query
const ProductList = () => {
  const { data: products, isLoading, error } = useQuery({
    queryKey: ['products'],
    queryFn: api.getProducts
  })
}
```

## Best Practices Summary

### 1. Start Simple, Evolve

```typescript
// Evolution path for a typical feature:
// Week 1: useState only
// Week 2: Add Context API for shared UI state
// Week 3: Add React Query for server data
// Week 4: Add Redux if business logic becomes complex
```

### 2. Tool Boundaries

```typescript
// Clear separation of concerns:
const FeatureComponent = () => {
  // useState: Component-specific UI state
  const [isModalOpen, setIsModalOpen] = useState(false)
  
  // Context API: Shared preferences
  const { theme } = useContext(ThemeContext)
  
  // Redux: Business logic
  const cartTotal = useSelector(selectCartTotal)
  
  // React Query: Server data
  const { data: products } = useQuery(['products'], fetchProducts)
}
```

### 3. Performance Optimization

```typescript
// Context API optimization
const ThemeContext = createContext()
const UserContext = createContext() // Separate contexts to avoid unnecessary re-renders

// Redux optimization
const selectCartItems = createSelector(
  state => state.cart.items,
  items => items // Memoized selector
)

// React Query optimization
const { data: products } = useQuery({
  queryKey: ['products'],
  queryFn: fetchProducts,
  staleTime: 5 * 60 * 1000, // Reduce unnecessary refetches
  select: data => data.items // Transform data to reduce re-renders
})
```

---

This comprehensive guide shows how enterprise applications leverage multiple state management tools strategically, each serving specific purposes in the overall architecture. The key is understanding when and why to use each tool, not trying to force one tool to solve all problems.