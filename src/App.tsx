import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import './App.css'
import { supabase } from './lib/supabase'

type Operation = {
  id?: number
  timestamp: string
  vehicle_gps_latitude: number
  vehicle_gps_longitude: number
  fuel_consumption_rate: number
  eta_variation_hours: number
  traffic_congestion_level: number
  warehouse_inventory_level: number
  loading_unloading_time: number
  handling_equipment_availability: number
  order_fulfillment_status: number
  weather_condition_severity: number
  port_congestion_level: number
  shipping_costs: number
  supplier_reliability_score: number
  lead_time_days: number
  historical_demand: number
  iot_temperature: number
  cargo_condition_status: number
  route_risk_level: number
  customs_clearance_time: number
  driver_behavior_score: number
  fatigue_monitoring_score: number
  disruption_likelihood_score: number
  delay_probability: number
  risk_classification: string
  delivery_time_deviation: number
}

type Delivery = {
  id?: number
  operation_id: number
  delivery_id: string
  driver_name: string
  vehicle_number: string
  route_name: string
  pickup_location: string
  delivery_location: string
  driver_id?: string | null
  vehicle_type?: string | null
  customer_name?: string | null
  order_id?: string | null
  scheduled_eta?: string | null
  delivery_status?: string | null
  created_at?: string | null
}

type Page =
  | 'overview'
  | 'exceptions'
  | 'filters'
  | 'details'
  | 'decision'
  | 'confirmation'
  | 'monitoring'
  | 'alerts'

type Decision =
  | 'Approve recommendation'
  | 'Modify action'
  | 'Reject'

type DecisionStatus =
  | 'Approved'
  | 'Modified'
  | 'Rejected'

type DecisionRecord = {
  status: DecisionStatus
  decision: Decision
  action: string
  timestamp: string
}

type AIRecommendation = {
  action: string
  rationale: string
  confidence: number | null
  key_factors: string[]
  ai_available: boolean
  source: string
}

const PAGE_SIZE = 10

function App() {
  const [page, setPage] = useState<Page>('overview')

  const [operations, setOperations] = useState<
    Operation[]
  >([])

  const [selectedDelivery, setSelectedDelivery] =
    useState<Delivery | null>(null)

  const [deliveryLoading, setDeliveryLoading] =
    useState(false)

  const [deliveryError, setDeliveryError] =
    useState('')

  const [aiRecommendation, setAIRecommendation] =
    useState<AIRecommendation | null>(null)

  const [aiLoading, setAILoading] =
    useState(false)

  const [aiError, setAIError] =
    useState('')

  const [aiOperationTimestamp, setAIOperationTimestamp] =
    useState('')

  const aiRequestId = useRef(0)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [
    selectedOperation,
    setSelectedOperation,
  ] = useState<Operation | null>(null)

  const [search, setSearch] = useState('')
  const [riskFilter, setRiskFilter] =
    useState('All')
  const [delayFilter, setDelayFilter] =
    useState('All')
  const [weatherFilter, setWeatherFilter] =
    useState('All')

  const [pageNumber, setPageNumber] = useState(1)

  const [decision, setDecision] =
    useState<Decision | null>(null)

  const [modifiedAction, setModifiedAction] =
    useState('')

  const [decisionSaving, setDecisionSaving] =
    useState(false)

  const [decisionError, setDecisionError] =
    useState('')

  /*
   * Stores manager decisions separately from
   * the Supabase operational dataset.
   *
   * Key = operation timestamp
   */
  const [decisionRecords, setDecisionRecords] =
    useState<Record<string, DecisionRecord>>(
      {},
    )

  const [lastUpdated, setLastUpdated] =
    useState(new Date())

  /*
   * ------------------------------------------------------------
   * LOAD MANAGER DECISIONS
   * ------------------------------------------------------------
   *
   * Manager decisions are persisted in Supabase so they remain
   * available after refresh and are not tied to one browser.
   */
  useEffect(() => {
    if (operations.length === 0) {
      return
    }

    loadDecisionRecords()
  }, [operations])

  async function loadDecisionRecords() {
    try {
      const allDecisionRows: Array<{
        id: number
        operation_id: number
        decision: string
        rationale: string | null
        decided_by: string | null
        decided_at: string | null
      }> = []

      const batchSize = 1000

      for (
        let from = 0;
        ;
        from += batchSize
      ) {
        const {
          data,
          error: supabaseError,
        } = await supabase
          .from('manager_decisions')
          .select(
            'id, operation_id, decision, rationale, decided_by, decided_at',
          )
          .order('decided_at', {
            ascending: false,
          })
          .range(
            from,
            from + batchSize - 1,
          )

        if (supabaseError) {
          throw supabaseError
        }

        allDecisionRows.push(
          ...((data || []) as typeof allDecisionRows),
        )

        if (!data || data.length < batchSize) {
          break
        }
      }

      const operationTimestamps = new Map<
        number,
        string
      >()

      operations.forEach((operation) => {
        if (typeof operation.id === 'number') {
          operationTimestamps.set(
            operation.id,
            operation.timestamp,
          )
        }
      })

      const records: Record<
        string,
        DecisionRecord
      > = {}

      for (const row of allDecisionRows) {
        const operationTimestamp =
          operationTimestamps.get(
            Number(row.operation_id),
          )

        if (!operationTimestamp) {
          continue
        }

        // The query is newest-first, so keep only the latest
        // decision for each operation.
        if (records[operationTimestamp]) {
          continue
        }

        const rowDecision =
          row.decision as Decision

        let status: DecisionStatus

        if (
          rowDecision ===
          'Approve recommendation'
        ) {
          status = 'Approved'
        } else if (
          rowDecision === 'Modify action'
        ) {
          status = 'Modified'
        } else {
          status = 'Rejected'
        }

        records[operationTimestamp] = {
          status,
          decision: rowDecision,
          action:
            row.rationale ||
            (rowDecision === 'Reject'
              ? 'No action — recommendation rejected'
              : 'Action recorded'),
          timestamp:
            row.decided_at ||
            new Date().toISOString(),
        }
      }

      setDecisionRecords(records)
    } catch (err) {
      console.error(
        'Unable to load manager decisions.',
        err,
      )
    }
  }

  /*
   * ------------------------------------------------------------
   * LOAD OPERATIONS
   * ------------------------------------------------------------
   */
  useEffect(() => {
    loadOperations()
  }, [])

  async function loadOperations() {
    setLoading(true)
    setError('')

    try {
      const allOperations: Operation[] = []
      const batchSize = 1000

      /*
       * Supabase/PostgREST commonly limits one response to 1,000 rows.
       * Fetch in batches so the application can work with the complete
       * operations dataset while keeping the existing 10-row UI pagination.
       */
      for (
        let from = 0;
        ;
        from += batchSize
      ) {
        const {
          data,
          error: supabaseError,
        } = await supabase
          .from('operations')
          .select('*')
          .order('timestamp', {
            ascending: false,
          })
          .range(
            from,
            from + batchSize - 1,
          )

        if (supabaseError) {
          throw supabaseError
        }

        allOperations.push(
          ...((data || []) as Operation[]),
        )

        if (!data || data.length < batchSize) {
          break
        }
      }

      setOperations(allOperations)
      setLastUpdated(new Date())
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to load operational data.',
      )
    } finally {
      setLoading(false)
    }
  }

  async function loadDeliveryForOperation(
    operation: Operation,
  ) {
    setDeliveryLoading(true)
    setDeliveryError('')
    setSelectedDelivery(null)

    try {
      let operationId = Number(operation.id)

      /*
       * The primary key is selected by operations.select('*').
       * This fallback keeps the delivery lookup working if an older
       * cached record does not contain the id field.
       */
      if (!Number.isFinite(operationId)) {
        const {
          data: operationRow,
          error: operationError,
        } = await supabase
          .from('operations')
          .select('id')
          .eq('timestamp', operation.timestamp)
          .maybeSingle()

        if (operationError) {
          throw operationError
        }

        operationId = Number(
          operationRow?.id,
        )
      }

      if (!Number.isFinite(operationId)) {
        throw new Error(
          'Unable to identify this operation.',
        )
      }

      const {
        data,
        error: supabaseError,
      } = await supabase
        .from('deliveries')
        .select('*')
        .eq('operation_id', operationId)
        .order('id', {
          ascending: true,
        })
        .limit(1)
        .maybeSingle()

      if (supabaseError) {
        throw supabaseError
      }

      const delivery =
        (data || null) as Delivery | null

      setSelectedDelivery(delivery)

      return delivery
    } catch (err) {
      console.error(
        'Unable to load delivery context.',
        err,
      )

      setDeliveryError(
        err instanceof Error
          ? err.message
          : 'Unable to load delivery information.',
      )
      setSelectedDelivery(null)
      return null
    } finally {
      setDeliveryLoading(false)
    }
  }

  /*
   * ------------------------------------------------------------
   * STATISTICS
   * ------------------------------------------------------------
   */
  const stats = useMemo(() => {
    const total = operations.length

    const critical = operations.filter(
      (item) =>
        item.risk_classification ===
        'Critical Risk',
    ).length

    const high = operations.filter(
      (item) =>
        item.risk_classification ===
        'High Risk',
    ).length

    const moderate = operations.filter(
      (item) =>
        item.risk_classification ===
        'Moderate Risk',
    ).length

    const low = operations.filter(
      (item) =>
        item.risk_classification ===
          'Low Risk' ||
        item.risk_classification === 'Low',
    ).length

    const atRisk =
      critical + high + moderate

    const exceptions = operations.filter(
      (item) =>
        Number(
          item.delay_probability,
        ) >= 0.7,
    ).length

    return {
      total,
      critical,
      high,
      moderate,
      low,
      atRisk,
      exceptions,
    }
  }, [operations])

  /*
   * ------------------------------------------------------------
   * DECISION STATISTICS
   * ------------------------------------------------------------
   */
  const decisionStats = useMemo(() => {
    const records = Object.values(
      decisionRecords,
    )

    const approved = records.filter(
      (item) =>
        item.status === 'Approved',
    ).length

    const modified = records.filter(
      (item) =>
        item.status === 'Modified',
    ).length

    const rejected = records.filter(
      (item) =>
        item.status === 'Rejected',
    ).length

    const decided = records.length

    const pending = Math.max(
      stats.exceptions - decided,
      0,
    )

    return {
      approved,
      modified,
      rejected,
      decided,
      pending,
    }
  }, [decisionRecords, stats.exceptions])

  /*
   * ------------------------------------------------------------
   * EXCEPTIONS
   * ------------------------------------------------------------
   */
  const exceptions = useMemo(() => {
    return operations
      .filter(
        (item) =>
          Number(
            item.delay_probability,
          ) >= 0.7,
      )
      .sort(
        (a, b) =>
          Number(
            b.delay_probability,
          ) -
          Number(
            a.delay_probability,
          ),
      )
  }, [operations])

  /*
   * ------------------------------------------------------------
   * FILTERING
   * ------------------------------------------------------------
   */
  const filteredOperations = useMemo(() => {
    return operations.filter((item) => {
      const matchesSearch =
        !search ||
        item.timestamp
          .toLowerCase()
          .includes(
            search.toLowerCase(),
          ) ||
        item.risk_classification
          .toLowerCase()
          .includes(
            search.toLowerCase(),
          )

      const matchesRisk =
        riskFilter === 'All' ||
        item.risk_classification ===
          riskFilter

      const matchesDelay =
        delayFilter === 'All' ||
        (delayFilter === 'Critical' &&
          item.delay_probability >=
            0.8) ||
        (delayFilter === 'High' &&
          item.delay_probability >=
            0.7 &&
          item.delay_probability <
            0.8) ||
        (delayFilter === 'Moderate' &&
          item.delay_probability >=
            0.5 &&
          item.delay_probability <
            0.7) ||
        (delayFilter === 'Low' &&
          item.delay_probability < 0.5)

      const matchesWeather =
        weatherFilter === 'All' ||
        (weatherFilter === 'Severe' &&
          item.weather_condition_severity >=
            7) ||
        (weatherFilter === 'High' &&
          item.weather_condition_severity >=
            5 &&
          item.weather_condition_severity <
            7) ||
        (weatherFilter === 'Moderate' &&
          item.weather_condition_severity >=
            3 &&
          item.weather_condition_severity <
            5) ||
        (weatherFilter === 'Low' &&
          item.weather_condition_severity < 3)

      return (
        matchesSearch &&
        matchesRisk &&
        matchesDelay &&
        matchesWeather
      )
    })
  }, [
    operations,
    search,
    riskFilter,
    delayFilter,
    weatherFilter,
  ])

  /*
   * ------------------------------------------------------------
   * PAGINATION
   * ------------------------------------------------------------
   */
  const paginatedOperations = useMemo(() => {
    const start =
      (pageNumber - 1) * PAGE_SIZE

    return filteredOperations.slice(
      start,
      start + PAGE_SIZE,
    )
  }, [
    filteredOperations,
    pageNumber,
  ])

  const totalPages = Math.max(
    1,
    Math.ceil(
      filteredOperations.length /
        PAGE_SIZE,
    ),
  )

  useEffect(() => {
    if (pageNumber > totalPages) {
      setPageNumber(totalPages)
    }
  }, [pageNumber, totalPages])

  /*
   * ------------------------------------------------------------
   * NAVIGATION
   * ------------------------------------------------------------
   */
  function navigate(nextPage: Page) {
    setPage(nextPage)
  }

  /*
   * ------------------------------------------------------------
   * OPEN DETAILS
   * ------------------------------------------------------------
   */
  async function openDetails(
    operation: Operation,
  ) {
    setSelectedOperation(operation)
    setSelectedDelivery(null)
    setDeliveryError('')
    setAIRecommendation(null)
    setAIError('')
    setAIOperationTimestamp(operation.timestamp)
    setPage('details')

    const delivery =
      await loadDeliveryForOperation(operation)

    void requestAIRecommendation(operation, delivery)
  }

  /*
   * ------------------------------------------------------------
   * OPEN MANAGER DECISION
   * ------------------------------------------------------------
   */
  async function openDecision(
    operation: Operation,
  ) {
    setSelectedOperation(operation)
    setSelectedDelivery(null)
    setDeliveryError('')
    setAIRecommendation(null)
    setAIError('')
    setAIOperationTimestamp(operation.timestamp)

    const existing =
      decisionRecords[operation.timestamp]

    if (existing) {
      setDecision(existing.decision)

      if (existing.decision === 'Modify action') {
        setModifiedAction(existing.action)
      } else {
        setModifiedAction('')
      }
    } else {
      setDecision(null)
      setModifiedAction('')
    }

    setPage('decision')

    const delivery =
      await loadDeliveryForOperation(operation)

    void requestAIRecommendation(operation, delivery)
  }

  /*
   * ------------------------------------------------------------
   * AI RECOMMENDATION REQUEST
   * ------------------------------------------------------------
   */
  async function requestAIRecommendation(
    operation: Operation,
    delivery: Delivery | null,
  ) {
    const baseline = getRecommendation(operation)
    const requestId = ++aiRequestId.current

    setAILoading(true)
    setAIError('')

    try {
      const { data, error: functionError } =
        await supabase.functions.invoke(
          'ai-recommendation',
          {
            body: {
              operation,
              delivery,
              existingRecommendation: {
                action: baseline.action,
                rationale: baseline.reason,
                confidence: null,
                key_factors: [
                  `Delay probability: ${(operation.delay_probability * 100).toFixed(1)}%`,
                  `Route risk: ${Number(operation.route_risk_level).toFixed(1)}`,
                  `Disruption likelihood: ${(operation.disruption_likelihood_score * 100).toFixed(1)}%`,
                ],
              },
            },
          },
        )

      if (functionError) {
        throw functionError
      }

      if (!data?.recommendation) {
        throw new Error(
          'The AI recommendation service returned no recommendation.',
        )
      }

      if (requestId !== aiRequestId.current) {
        return
      }

      setAIRecommendation(
        data.recommendation as AIRecommendation,
      )
    } catch (err) {
      if (requestId !== aiRequestId.current) {
        return
      }

      console.error(
        'Unable to load AI recommendation.',
        err,
      )

      setAIRecommendation(null)
      setAIError(
        'AI enhancement unavailable. Showing the risk-engine recommendation.',
      )
    } finally {
      if (requestId === aiRequestId.current) {
        setAILoading(false)
      }
    }
  }

  /*
   * ------------------------------------------------------------
   * RECORD MANAGER DECISION
   * ------------------------------------------------------------
   */
  async function recordDecision() {
    if (
      !selectedOperation ||
      !decision ||
      decisionSaving
    ) {
      return
    }

    setDecisionSaving(true)
    setDecisionError('')

    try {
      let operationId =
        selectedOperation.id

      // The current operations query normally includes the primary key.
      // Fall back to timestamp lookup so the decision flow remains robust
      // if the local Operation type/data does not include it.
      if (typeof operationId !== 'number') {
        const {
          data: operation,
          error: operationError,
        } = await supabase
          .from('operations')
          .select('id')
          .eq(
            'timestamp',
            selectedOperation.timestamp,
          )
          .single()

        if (operationError) {
          throw operationError
        }

        operationId = Number(
          operation.id,
        )
      }

      if (!Number.isFinite(operationId)) {
        throw new Error(
          'Unable to identify the selected operation.',
        )
      }

      let status: DecisionStatus
      let action: string

      if (
        decision ===
        'Approve recommendation'
      ) {
        status = 'Approved'

        action =
          getDisplayedRecommendation(
            selectedOperation,
          ).action
      } else if (
        decision === 'Modify action'
      ) {
        status = 'Modified'
        action = modifiedAction.trim()
      } else {
        status = 'Rejected'
        action =
          'No action — recommendation rejected'
      }

      const decidedAt =
        new Date().toISOString()

      const {
        data: insertedDecision,
        error: insertError,
      } = await supabase
        .from('manager_decisions')
        .insert({
          operation_id: operationId,
          decision,
          rationale: action,
          decided_by: 'Operations Manager',
          decided_at: decidedAt,
        })
        .select(
          'id, operation_id, decision, rationale, decided_by, decided_at',
        )
        .single()

      if (insertError) {
        throw insertError
      }

      const record: DecisionRecord = {
        status,
        decision,
        action:
          insertedDecision?.rationale ||
          action,
        timestamp:
          insertedDecision?.decided_at ||
          decidedAt,
      }

      setDecisionRecords((current) => ({
        ...current,
        [selectedOperation.timestamp]:
          record,
      }))

      setPage('confirmation')
    } catch (err) {
      console.error(
        'Unable to record manager decision.',
        err,
      )

      setDecisionError(
        err instanceof Error
          ? err.message
          : 'Unable to record the manager decision. Please try again.',
      )
    } finally {
      setDecisionSaving(false)
    }
  }

  /*
   * ------------------------------------------------------------
   * FILTER RESET
   * ------------------------------------------------------------
   */
  function clearFilters() {
    setSearch('')
    setRiskFilter('All')
    setDelayFilter('All')
    setWeatherFilter('All')
    setPageNumber(1)
  }

  /*
   * ------------------------------------------------------------
   * DATE FORMAT
   * ------------------------------------------------------------
   */
  function formatDate(
    value: string,
  ) {
    const date = new Date(value)

    if (
      Number.isNaN(
        date.getTime(),
      )
    ) {
      return value
    }

    return date.toLocaleString(
      'en-IN',
      {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      },
    )
  }

  /*
   * ------------------------------------------------------------
   * RISK CLASS
   * ------------------------------------------------------------
   */
  function getRiskClass(
    risk: string,
  ) {
    const normalized =
      risk.toLowerCase()

    if (
      normalized.includes(
        'critical',
      )
    ) {
      return 'critical'
    }

    if (
      normalized.includes('high')
    ) {
      return 'high'
    }

    if (
      normalized.includes(
        'moderate',
      )
    ) {
      return 'moderate'
    }

    return 'low'
  }

  /*
   * ------------------------------------------------------------
   * DECISION BADGE
   * ------------------------------------------------------------
   */
  function getDecisionClass(
    status: DecisionStatus,
  ) {
    if (status === 'Approved') {
      return 'low'
    }

    if (status === 'Modified') {
      return 'moderate'
    }

    return 'critical'
  }

  function renderDecisionBadge(
    operation: Operation,
  ) {
    const record =
      decisionRecords[
        operation.timestamp
      ]

    if (!record) {
      return (
        <span className="decision-status pending">
          Pending
        </span>
      )
    }

    return (
      <span
        className={`decision-status ${getDecisionClass(
          record.status,
        )}`}
      >
        {record.status}
      </span>
    )
  }

  /*
   * ------------------------------------------------------------
   * RISK SCORE
   * ------------------------------------------------------------
   */
  function getRiskScore(
    operation: Operation,
  ) {
    const delay = Number(
      operation.delay_probability || 0,
    )

    const disruption = Number(
      operation.disruption_likelihood_score ||
        0,
    )

    const route = Number(
      operation.route_risk_level || 0,
    )

    const score =
      delay * 60 +
      Math.min(
        disruption,
        1,
      ) *
        25 +
      Math.min(
        route / 10,
        1,
      ) *
        15

    return Math.round(
      Math.min(score, 100),
    )
  }

  /*
   * ------------------------------------------------------------
   * AI RECOMMENDATION
   * ------------------------------------------------------------
   */
  function getRecommendation(
    operation: Operation,
  ) {
    if (
      operation.delay_probability >=
      0.8
    ) {
      return {
        action:
          'Reroute delivery and escalate',
        reason:
          'Very high delay probability combined with elevated operational risk requires immediate intervention.',
      }
    }

    if (
      operation.traffic_congestion_level >=
      7
    ) {
      return {
        action:
          'Consider alternate route',
        reason:
          'Traffic congestion is significantly elevated and may increase ETA deviation.',
      }
    }

    if (
      operation.weather_condition_severity >=
      7
    ) {
      return {
        action:
          'Monitor weather and adjust ETA',
        reason:
          'Severe weather conditions may create additional delivery disruption.',
      }
    }

    if (
      operation.supplier_reliability_score <
      0.6
    ) {
      return {
        action:
          'Review supplier and prepare contingency',
        reason:
          'Supplier reliability is below the preferred operating threshold.',
      }
    }

    if (
      operation.fatigue_monitoring_score <
      0.4
    ) {
      return {
        action:
          'Review driver assignment',
        reason:
          'Fatigue monitoring indicates increased driver-related operational risk.',
      }
    }

    return {
      action:
        'Continue monitoring',
      reason:
        'Current signals do not require an immediate operational intervention.',
    }
  }

  function getDisplayedRecommendation(
    operation: Operation,
  ) {
    const baseline = getRecommendation(operation)

    if (
      aiRecommendation &&
      aiOperationTimestamp === operation.timestamp
    ) {
      return {
        action: aiRecommendation.action,
        reason: aiRecommendation.rationale,
      }
    }

    return baseline
  }

  /*
   * ------------------------------------------------------------
   * RISK BADGE
   * ------------------------------------------------------------
   */
  function renderRiskBadge(
    risk: string,
  ) {
    return (
      <span
        className={`risk-badge ${getRiskClass(
          risk,
        )}`}
      >
        {risk.replace(
          ' Risk',
          '',
        )}
      </span>
    )
  }

  /*
   * ------------------------------------------------------------
   * PAGE TITLES
   * ------------------------------------------------------------
   */
  function renderPageTitle() {
    const titles: Record<
      Page,
      {
        title: string
        subtitle: string
      }
    > = {
      overview: {
        title:
          'Operations Overview',
        subtitle:
          'AI-powered fleet operations and risk intelligence',
      },

      exceptions: {
        title:
          'Risk & Exception List',
        subtitle:
          'Review active delivery risks requiring operational attention',
      },

      filters: {
        title:
          'Exception Filters',
        subtitle:
          'Narrow operational exceptions using risk and disruption signals',
      },

      details: {
        title: 'Risk Details',
        subtitle:
          'Review the operational signals behind this exception',
      },

      decision: {
        title:
          'Manager Decision',
        subtitle:
          'Review the recommended intervention before taking action',
      },

      confirmation: {
        title:
          'Decision Recorded',
        subtitle:
          'The manager decision has been successfully recorded',
      },

      monitoring: {
        title:
          'Risk Monitoring',
        subtitle:
          'Monitor how operational risk changes over time',
      },

      alerts: {
        title:
          'Alerts Center',
        subtitle:
          'Review active operational alerts and recommended actions',
      },
    }

    return titles[page]
  }

  /*
   * ------------------------------------------------------------
   * SIDEBAR
   * ------------------------------------------------------------
   */
  function Sidebar() {
    return (
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            N
          </div>

          <div>
            <div className="brand-name">
              NexFleet
            </div>

            <div className="brand-label">
              AI Operations
            </div>
          </div>
        </div>

        <nav className="navigation">
          <button
            className={
              page === 'overview'
                ? 'nav-item active'
                : 'nav-item'
            }
            onClick={() =>
              navigate('overview')
            }
          >
            <span>▦</span>
            Overview
          </button>

          <button
            className={
              [
                'exceptions',
                'filters',
                'details',
                'decision',
                'confirmation',
              ].includes(page)
                ? 'nav-item active'
                : 'nav-item'
            }
            onClick={() =>
              navigate('exceptions')
            }
          >
            <span>⚠</span>

            Exceptions

            {stats.exceptions >
              0 && (
              <span className="nav-count">
                {stats.exceptions}
              </span>
            )}
          </button>

          <button
            className={
              page === 'monitoring'
                ? 'nav-item active'
                : 'nav-item'
            }
            onClick={() =>
              navigate('monitoring')
            }
          >
            <span>⌁</span>
            Risk Monitoring
          </button>

          <button
            className={
              page === 'alerts'
                ? 'nav-item active'
                : 'nav-item'
            }
            onClick={() =>
              navigate('alerts')
            }
          >
            <span>◉</span>
            Alerts
          </button>
        </nav>

        <div className="sidebar-footer">
          <div className="system-status">
            <span className="status-dot" />
            <span>
              System operational
            </span>
          </div>

          <span className="version">
            NexFleet MVP
          </span>
        </div>
      </aside>
    )
  }

  /*
   * ------------------------------------------------------------
   * HEADER
   * ------------------------------------------------------------
   */
  function Header() {
    const title =
      renderPageTitle()

    return (
      <header className="topbar">
        <div>
          <h1>
            {title.title}
          </h1>

          <p>
            {title.subtitle}
          </p>
        </div>

        <div className="header-actions">
          <div className="live-status">
            <span className="status-dot" />
            Live data
          </div>

          <button
            className="refresh-button"
            onClick={
              loadOperations
            }
          >
            ↻ Refresh
          </button>
        </div>
      </header>
    )
  }

  /*
   * ------------------------------------------------------------
   * KPI
   * ------------------------------------------------------------
   */
  function KPI({
    label,
    value,
    description,
    className = '',
  }: {
    label: string
    value: number
    description: string
    className?: string
  }) {
    return (
      <div
        className={`kpi-card ${className}`}
      >
        <span className="kpi-label">
          {label}
        </span>

        <strong>
          {value.toLocaleString()}
        </strong>

        <span className="kpi-description">
          {description}
        </span>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * OVERVIEW
   * ------------------------------------------------------------
   */
  function Overview() {
    const riskTotal =
      stats.critical +
        stats.high +
        stats.moderate +
        stats.low ||
      1

    return (
      <div className="page-content">
        <section className="kpi-grid">
          <KPI
            label="Active Deliveries"
            value={stats.total}
            description="Total operational records"
          />

          <KPI
            label="At Risk"
            value={stats.atRisk}
            description="Moderate, high or critical risk"
          />

          <KPI
            label="Critical Risks"
            value={stats.critical}
            description="Critical risk records"
            className="danger-card"
          />

          <KPI
            label="Exceptions"
            value={stats.exceptions}
            description="Delay probability ≥ 70%"
          />
        </section>

        <section className="kpi-grid">
          <KPI
            label="Approved"
            value={
              decisionStats.approved
            }
            description="AI recommendations approved"
          />

          <KPI
            label="Modified"
            value={
              decisionStats.modified
            }
            description="AI recommendations modified"
          />

          <KPI
            label="Rejected"
            value={
              decisionStats.rejected
            }
            description="AI recommendations rejected"
          />

          <KPI
            label="Pending Decisions"
            value={
              decisionStats.pending
            }
            description="Exceptions awaiting manager action"
          />
        </section>

        <section className="overview-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>
                  Risk Overview
                </h2>

                <span>
                  Current dataset
                </span>
              </div>
            </div>

            <div className="risk-bars">
              {[
                [
                  'Critical',
                  stats.critical,
                ],
                [
                  'High',
                  stats.high,
                ],
                [
                  'Moderate',
                  stats.moderate,
                ],
                [
                  'Low',
                  stats.low,
                ],
              ].map(
                ([label, value]) => {
                  const percentage =
                    (Number(value) /
                      riskTotal) *
                    100

                  return (
                    <div
                      className="risk-bar-row"
                      key={label}
                    >
                      <span>
                        {label}
                      </span>

                      <div className="bar-track">
                        <div
                          className={`bar-fill ${String(
                            label,
                          ).toLowerCase()}`}
                          style={{
                            width: `${Math.max(
                              percentage,
                              2,
                            )}%`,
                          }}
                        />
                      </div>

                      <strong>
                        {value}
                      </strong>
                    </div>
                  )
                },
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>
                  Manager Decisions
                </h2>

                <span>
                  Current exception workflow
                </span>
              </div>
            </div>

            <div className="mini-table">
              <div className="mini-row mini-header">
                <span>
                  STATUS
                </span>

                <span>
                  COUNT
                </span>

                <span>
                  DESCRIPTION
                </span>
              </div>

              <div className="mini-row">
                <span>
                  <span className="decision-status low">
                    Approved
                  </span>
                </span>

                <strong>
                  {decisionStats.approved}
                </strong>

                <span>
                  AI action accepted
                </span>
              </div>

              <div className="mini-row">
                <span>
                  <span className="decision-status moderate">
                    Modified
                  </span>
                </span>

                <strong>
                  {decisionStats.modified}
                </strong>

                <span>
                  Manager changed action
                </span>
              </div>

              <div className="mini-row">
                <span>
                  <span className="decision-status critical">
                    Rejected
                  </span>
                </span>

                <strong>
                  {decisionStats.rejected}
                </strong>

                <span>
                  AI action declined
                </span>
              </div>

              <div className="mini-row">
                <span>
                  <span className="decision-status pending">
                    Pending
                  </span>
                </span>

                <strong>
                  {decisionStats.pending}
                </strong>

                <span>
                  Awaiting review
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="overview-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>
                  Priority Exceptions
                </h2>

                <span>
                  Highest delay probability
                </span>
              </div>

              <button
                className="text-button"
                onClick={() =>
                  navigate(
                    'exceptions',
                  )
                }
              >
                View all →
              </button>
            </div>

            {exceptions.length ===
            0 ? (
              <EmptyState
                title="No active exceptions"
                description="No records currently meet the exception threshold."
              />
            ) : (
              <div className="mini-table">
                <div className="mini-row mini-header">
                  <span>
                    TIME
                  </span>

                  <span>
                    RISK
                  </span>

                  <span>
                    DELAY
                  </span>

                  <span>
                    STATUS
                  </span>
                </div>

                {exceptions
                  .slice(0, 5)
                  .map((item) => (
                    <div
                      className="mini-row"
                      key={
                        item.timestamp
                      }
                    >
                      <span>
                        {formatDate(
                          item.timestamp,
                        )}
                      </span>

                      <span>
                        {renderRiskBadge(
                          item.risk_classification,
                        )}
                      </span>

                      <span>
                        {(
                          item.delay_probability *
                          100
                        ).toFixed(0)}
                        %
                      </span>

                      <button
                        className="table-action"
                        onClick={() =>
                          openDetails(
                            item,
                          )
                        }
                      >
                        {decisionRecords[
                          item.timestamp
                        ]
                          ? decisionRecords[
                              item.timestamp
                            ].status
                          : 'Review'}
                      </button>
                    </div>
                  ))}
              </div>
            )}
          </div>

          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>
                  Decision Coverage
                </h2>

                <span>
                  Exception review progress
                </span>
              </div>
            </div>

            <div className="decision-coverage">
              <div className="coverage-number">
                {stats.exceptions ===
                0
                  ? 0
                  : Math.round(
                      (decisionStats.decided /
                        stats.exceptions) *
                        100,
                    )}
                %
              </div>

              <p>
                of current exceptions
                have a manager decision
              </p>

              <div className="bar-track">
                <div
                  className="bar-fill low"
                  style={{
                    width: `${
                      stats.exceptions ===
                      0
                        ? 0
                        : Math.min(
                            100,
                            (decisionStats.decided /
                              stats.exceptions) *
                              100,
                          )
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>
        </section>

        <div className="dataset-note">
          Showing {operations.length.toLocaleString()} operational records
          from Supabase. Last refreshed{' '}
          {lastUpdated.toLocaleTimeString()}.
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * EXCEPTIONS LIST
   * ------------------------------------------------------------
   */
  function ExceptionsList() {
    return (
      <div className="page-content">
        <div className="toolbar">
          <div className="search-box">
            <span>⌕</span>

            <input
              value={search}
              onChange={(event) => {
                setSearch(
                  event.target.value,
                )

                setPageNumber(1)
              }}
              placeholder="Search timestamp or risk..."
            />
          </div>

          <button
            className="secondary-button"
            onClick={() =>
              navigate('filters')
            }
          >
            ⚙ Filters
          </button>
        </div>

        <div className="filter-summary">
          <span>
            {filteredOperations.length.toLocaleString()}{' '}
            matching records
          </span>

          {(search ||
            riskFilter !== 'All' ||
            delayFilter !== 'All' ||
            weatherFilter !== 'All') && (
            <button
              onClick={
                clearFilters
              }
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="panel table-panel">
          {loading ? (
            <LoadingState />
          ) : filteredOperations.length ===
            0 ? (
            <EmptyState
              title="No exceptions found"
              description="Try changing the filters or search criteria."
            />
          ) : (
            <>
              <div className="data-table">
                <div className="data-row data-header">
                  <span>
                    Time
                  </span>

                  <span>
                    Risk
                  </span>

                  <span>
                    Delay
                  </span>

                  <span>
                    ETA Variation
                  </span>

                  <span>
                    Traffic
                  </span>

                  <span>
                    Weather
                  </span>

                  <span>
                    Manager Status
                  </span>

                  <span>
                    Action
                  </span>
                </div>

                {paginatedOperations.map(
                  (item) => (
                    <div
                      className="data-row"
                      key={
                        item.timestamp
                      }
                    >
                      <span>
                        {formatDate(
                          item.timestamp,
                        )}
                      </span>

                      <span>
                        {renderRiskBadge(
                          item.risk_classification,
                        )}
                      </span>

                      <span className="numeric">
                        {(
                          item.delay_probability *
                          100
                        ).toFixed(1)}
                        %
                      </span>

                      <span>
                        {Number(
                          item.eta_variation_hours,
                        ).toFixed(1)}{' '}
                        hrs
                      </span>

                      <span>
                        {Number(
                          item.traffic_congestion_level,
                        ).toFixed(1)}
                      </span>

                      <span>
                        {Number(
                          item.weather_condition_severity,
                        ).toFixed(1)}
                      </span>

                      <span>
                        {renderDecisionBadge(
                          item,
                        )}
                      </span>

                      <div className="row-actions">
                        <button
                          className="table-action"
                          onClick={() =>
                            openDetails(
                              item,
                            )
                          }
                        >
                          View
                        </button>

                        <button
                          className="table-action"
                          onClick={() =>
                            openDecision(
                              item,
                            )
                          }
                        >
                          {decisionRecords[
                            item.timestamp
                          ]
                            ? 'Review'
                            : 'Decide'}
                        </button>
                      </div>
                    </div>
                  ),
                )}
              </div>

              <Pagination
                page={pageNumber}
                totalPages={
                  totalPages
                }
                onChange={
                  setPageNumber
                }
              />
            </>
          )}
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * FILTERS PAGE
   * ------------------------------------------------------------
   */
  function FiltersPage() {
    return (
      <div className="page-content">
        <div className="filter-layout">
          <div className="panel filter-panel">
            <div className="panel-header">
              <div>
                <h2>
                  Filter exceptions
                </h2>

                <span>
                  Build a focused operational view
                </span>
              </div>
            </div>

            <FilterSelect
              label="Risk classification"
              value={riskFilter}
              onChange={(value) => {
                setRiskFilter(value)
                setPageNumber(1)
              }}
              options={[
                'All',
                'Critical Risk',
                'High Risk',
                'Moderate Risk',
                'Low Risk',
              ]}
            />

            <FilterSelect
              label="Delay probability"
              value={delayFilter}
              onChange={(value) => {
                setDelayFilter(value)
                setPageNumber(1)
              }}
              options={[
                'All',
                'Critical',
                'High',
                'Moderate',
                'Low',
              ]}
            />

            <FilterSelect
              label="Weather severity"
              value={
                weatherFilter
              }
              onChange={(value) => {
                setWeatherFilter(
                  value,
                )

                setPageNumber(1)
              }}
              options={[
                'All',
                'Severe',
                'High',
                'Moderate',
                'Low',
              ]}
            />

            <div className="filter-actions">
              <button
                className="primary-button"
                onClick={() =>
                  navigate(
                    'exceptions',
                  )
                }
              >
                Apply filters
              </button>

              <button
                className="secondary-button"
                onClick={
                  clearFilters
                }
              >
                Reset
              </button>
            </div>
          </div>

          <div className="panel filter-results">
            <div className="panel-header">
              <div>
                <h2>
                  Results
                </h2>

                <span>
                  {filteredOperations.length.toLocaleString()}{' '}
                  records
                </span>
              </div>
            </div>

            {filteredOperations
              .slice(0, 8)
              .map((item) => (
                <div
                  className="filter-result-row"
                  key={
                    item.timestamp
                  }
                >
                  <div>
                    <strong>
                      {formatDate(
                        item.timestamp,
                      )}
                    </strong>

                    <span>
                      Delay{' '}
                      {(
                        item.delay_probability *
                        100
                      ).toFixed(0)}
                      %
                    </span>
                  </div>

                  {renderRiskBadge(
                    item.risk_classification,
                  )}

                  {renderDecisionBadge(
                    item,
                  )}

                  <button
                    className="table-action"
                    onClick={() =>
                      openDetails(
                        item,
                      )
                    }
                  >
                    View
                  </button>
                </div>
              ))}
          </div>
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * DETAILS PAGE
   * ------------------------------------------------------------
   */
  function DetailsPage() {
    if (!selectedOperation) {
      return (
        <div className="page-content">
          <EmptyState
            title="No risk selected"
            description="Select an exception from the risk list."
          />
        </div>
      )
    }

    const item =
      selectedOperation

    const recommendation =
      getDisplayedRecommendation(item)

    const riskScore =
      getRiskScore(item)

    const existingDecision =
      decisionRecords[
        item.timestamp
      ]

    return (
      <div className="page-content">
        <button
          className="back-button"
          onClick={() =>
            navigate(
              'exceptions',
            )
          }
        >
          ← Back to exceptions
        </button>

        <div className="detail-header panel">
          <div>
            <span className="eyebrow">
              Operational exception
            </span>

            <h2>
              {selectedDelivery?.delivery_id ||
                `Operation ${item.id ?? item.timestamp}`}
            </h2>

            <span>
              {formatDate(
                item.timestamp,
              )}
            </span>
          </div>

          <div className="risk-score">
            <span>
              Risk score
            </span>

            <strong>
              {riskScore}
            </strong>

            {renderRiskBadge(
              item.risk_classification,
            )}

            <div
              style={{
                marginTop:
                  '10px',
              }}
            >
              {renderDecisionBadge(
                item,
              )}
            </div>
          </div>
        </div>

        <div className="panel delivery-context-panel">
          <div className="panel-header">
            <div>
              <span className="eyebrow">
                Delivery context
              </span>

              <h2>
                {selectedDelivery?.delivery_id ||
                  `Operation ${item.id ?? 'Unknown'}`}
              </h2>

              <span>
                Delivery identity and route information linked to this operational record
              </span>
            </div>
          </div>

          {deliveryLoading ? (
            <div className="empty-state">
              <strong>
                Loading delivery information...
              </strong>

              <span>
                Fetching the delivery linked to operation {item.id ?? 'this record'}.
              </span>
            </div>
          ) : selectedDelivery ? (
            <div className="metrics-grid">
              <Metric
                label="Delivery ID"
                value={selectedDelivery.delivery_id}
              />

              <Metric
                label="Driver"
                value={selectedDelivery.driver_name || 'Not available'}
              />

              <Metric
                label="Vehicle number"
                value={selectedDelivery.vehicle_number || 'Not available'}
              />

              <Metric
                label="Route"
                value={selectedDelivery.route_name || 'Not available'}
              />

              <Metric
                label="Pickup location"
                value={selectedDelivery.pickup_location || 'Not available'}
              />

              <Metric
                label="Delivery location"
                value={selectedDelivery.delivery_location || 'Not available'}
              />

              {selectedDelivery.driver_id && (
                <Metric
                  label="Driver ID"
                  value={selectedDelivery.driver_id}
                />
              )}

              {selectedDelivery.vehicle_type && (
                <Metric
                  label="Vehicle type"
                  value={selectedDelivery.vehicle_type}
                />
              )}

              {selectedDelivery.order_id && (
                <Metric
                  label="Order ID"
                  value={selectedDelivery.order_id}
                />
              )}

              {selectedDelivery.customer_name && (
                <Metric
                  label="Customer"
                  value={selectedDelivery.customer_name}
                />
              )}

              {selectedDelivery.delivery_status && (
                <Metric
                  label="Delivery status"
                  value={selectedDelivery.delivery_status}
                />
              )}

              {selectedDelivery.scheduled_eta && (
                <Metric
                  label="Scheduled ETA"
                  value={formatDate(selectedDelivery.scheduled_eta)}
                />
              )}
            </div>
          ) : (
            <div className="empty-state">
              <strong>
                Delivery context unavailable
              </strong>

              <span>
                {deliveryError ||
                  `No delivery record was found for operation ${item.id ?? 'this record'}.`}
              </span>
            </div>
          )}
        </div>

        {existingDecision && (
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>
                  Manager Decision
                </h2>

                <span>
                  Decision already recorded for this exception
                </span>
              </div>

              {renderDecisionBadge(
                item,
              )}
            </div>

            <div className="recorded-decision">
              <span>
                Decision
              </span>

              <strong>
                {
                  existingDecision.decision
                }
              </strong>

              <span>
                Action
              </span>

              <strong>
                {
                  existingDecision.action
                }
              </strong>

              <span>
                Recorded
              </span>

              <strong>
                {formatDate(
                  existingDecision.timestamp,
                )}
              </strong>
            </div>
          </div>
        )}

        <div className="details-grid">
          <div className="panel">
            <div className="panel-header">
              <div>
                <h2>
                  Why is this high risk?
                </h2>

                <span>
                  Operational signals
                </span>
              </div>
            </div>

            <SignalRow
              label="Delay probability"
              value={`${(
                item.delay_probability *
                100
              ).toFixed(1)}%`}
              level={
                item.delay_probability
              }
            />

            <SignalRow
              label="ETA variation"
              value={`${Number(
                item.eta_variation_hours,
              ).toFixed(1)} hrs`}
              level={Math.min(
                item.eta_variation_hours /
                  10,
                1,
              )}
            />

            <SignalRow
              label="Traffic congestion"
              value={Number(
                item.traffic_congestion_level,
              ).toFixed(1)}
              level={Math.min(
                item.traffic_congestion_level /
                  10,
                1,
              )}
            />

            <SignalRow
              label="Weather severity"
              value={Number(
                item.weather_condition_severity,
              ).toFixed(1)}
              level={Math.min(
                item.weather_condition_severity /
                  10,
                1,
              )}
            />

            <SignalRow
              label="Disruption likelihood"
              value={`${(
                item.disruption_likelihood_score *
                100
              ).toFixed(1)}%`}
              level={
                item.disruption_likelihood_score
              }
            />
          </div>

          <div className="panel recommendation-panel">
            <div className="ai-header">
              <span className="ai-icon">
                ✦
              </span>

              <div>
                <h2>
                  AI Recommended Action
                </h2>

                <span className="suggested-badge">
                  {aiRecommendation?.ai_available
                    ? 'AI Enhanced'
                    : 'Risk Engine'}
                </span>
              </div>
            </div>

            {aiLoading && (
              <div className="empty-state">
                <strong>
                  AI is analyzing this exception...
                </strong>
                <span>
                  Reviewing operational signals and delivery context.
                </span>
              </div>
            )}

            {aiError && !aiLoading && (
              <div className="error-message" role="status">
                {aiError}
              </div>
            )}

            <h3>
              {recommendation.action}
            </h3>

            <p>
              {recommendation.reason}
            </p>

            <div className="recommendation-factors">
              <div>
                <span>
                  Route risk
                </span>

                <strong>
                  {Number(
                    item.route_risk_level,
                  ).toFixed(1)}
                </strong>
              </div>

              <div>
                <span>
                  Supplier reliability
                </span>

                <strong>
                  {(
                    item.supplier_reliability_score *
                    100
                  ).toFixed(0)}
                  %
                </strong>
              </div>

              <div>
                <span>
                  Driver score
                </span>

                <strong>
                  {(
                    item.driver_behavior_score *
                    100
                  ).toFixed(0)}
                  %
                </strong>
              </div>
            </div>

            {aiRecommendation?.ai_available &&
              aiOperationTimestamp === item.timestamp && (
              <div className="recommendation-factors">
                <div>
                  <span>AI confidence</span>
                  <strong>
                    {aiRecommendation.confidence === null
                      ? '—'
                      : `${(aiRecommendation.confidence * 100).toFixed(0)}%`}
                  </strong>
                </div>
              </div>
            )}

            <button
              className="primary-button full-width"
              onClick={() =>
                openDecision(
                  item,
                )
              }
            >
              {existingDecision
                ? 'Review manager decision'
                : 'Review manager decision'}
            </button>
          </div>

          <div className="panel full-width-panel">
            <div className="panel-header">
              <div>
                <h2>
                  Operational Context
                </h2>

                <span>
                  Supporting delivery signals
                </span>
              </div>
            </div>

            <div className="metrics-grid">
              <Metric
                label="GPS latitude"
                value={Number(
                  item.vehicle_gps_latitude,
                ).toFixed(4)}
              />

              <Metric
                label="GPS longitude"
                value={Number(
                  item.vehicle_gps_longitude,
                ).toFixed(4)}
              />

              <Metric
                label="Fuel rate"
                value={Number(
                  item.fuel_consumption_rate,
                ).toFixed(2)}
              />

              <Metric
                label="Inventory"
                value={Number(
                  item.warehouse_inventory_level,
                ).toFixed(0)}
              />

              <Metric
                label="Loading time"
                value={`${Number(
                  item.loading_unloading_time,
                ).toFixed(1)} hrs`}
              />

              <Metric
                label="Shipping cost"
                value={`$${Number(
                  item.shipping_costs,
                ).toFixed(0)}`}
              />

              <Metric
                label="Lead time"
                value={`${Number(
                  item.lead_time_days,
                ).toFixed(1)} days`}
              />

              <Metric
                label="Customs time"
                value={`${Number(
                  item.customs_clearance_time,
                ).toFixed(1)} hrs`}
              />
            </div>
          </div>
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * MANAGER DECISION PAGE
   * ------------------------------------------------------------
   */
  function DecisionPage({
    selectedOperation,
    decision,
    setDecision,
    modifiedAction,
    setModifiedAction,
    navigate,
  }: {
    selectedOperation:
      | Operation
      | null

    decision:
      | Decision
      | null

    setDecision: Dispatch<
      SetStateAction<
        Decision | null
      >
    >

    modifiedAction: string

    setModifiedAction: Dispatch<
      SetStateAction<string>
    >

    navigate: (
      page: Page,
    ) => void
  }) {
    if (!selectedOperation) {
      return (
        <div className="page-content">
          <EmptyState
            title="No risk selected"
            description="Select an exception before making a manager decision."
          />
        </div>
      )
    }

    const recommendation =
      getDisplayedRecommendation(
        selectedOperation,
      )

    const existingDecision =
      decisionRecords[
        selectedOperation.timestamp
      ]

    return (
      <div className="page-content">
        <button
          className="back-button"
          onClick={() =>
            navigate('details')
          }
        >
          ← Back to risk details
        </button>

        {existingDecision && (
          <div className="panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">
                  Existing decision
                </span>

                <h2>
                  This exception already has a manager decision
                </h2>
              </div>

              <span
                className={`decision-status ${getDecisionClass(
                  existingDecision.status,
                )}`}
              >
                {
                  existingDecision.status
                }
              </span>
            </div>

            <div className="recorded-decision">
              <span>
                Previous decision
              </span>

              <strong>
                {
                  existingDecision.decision
                }
              </strong>

              <span>
                Recorded action
              </span>

              <strong>
                {
                  existingDecision.action
                }
              </strong>
            </div>
          </div>
        )}

        <div className="decision-layout">
          <div className="panel">
            <div className="panel-header">
              <div>
                <span className="eyebrow">
                  Manager review
                </span>

                <h2>
                  Recommended intervention
                </h2>
              </div>

              {renderRiskBadge(
                selectedOperation.risk_classification,
              )}
            </div>

            <div className="decision-recommendation">
              <span className="suggested-badge">
                {aiRecommendation?.ai_available
                  ? 'AI Enhanced'
                  : 'Risk Engine'}
              </span>

              {aiLoading && (
                <div className="empty-state">
                  <strong>
                    AI is analyzing this exception...
                  </strong>
                  <span>
                    The existing recommendation remains available while AI is processing.
                  </span>
                </div>
              )}

              {aiError && !aiLoading && (
                <div className="error-message" role="status">
                  {aiError}
                </div>
              )}

              <h3>
                {
                  recommendation.action
                }
              </h3>

              <p>
                {
                  recommendation.reason
                }
              </p>

              {aiRecommendation?.ai_available &&
                aiOperationTimestamp === selectedOperation.timestamp && (
                <>
                  <div className="recommendation-factors">
                    <div>
                      <span>AI confidence</span>
                      <strong>
                        {aiRecommendation.confidence === null
                          ? '—'
                          : `${(aiRecommendation.confidence * 100).toFixed(0)}%`}
                      </strong>
                    </div>
                  </div>

                  {aiRecommendation.key_factors.length > 0 && (
                    <div className="panel">
                      <strong>Key AI factors</strong>
                      <ul>
                        {aiRecommendation.key_factors.map((factor, index) => (
                          <li key={`${factor}-${index}`}>
                            {factor}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>

            <div className="decision-options">
              <button
                className={
                  decision ===
                  'Approve recommendation'
                    ? 'decision-option selected'
                    : 'decision-option'
                }
                onClick={() =>
                  setDecision(
                    'Approve recommendation',
                  )
                }
              >
                <strong>
                  Approve recommendation
                </strong>

                <span>
                  Accept the suggested intervention.
                </span>
              </button>

              <button
                className={
                  decision ===
                  'Modify action'
                    ? 'decision-option selected'
                    : 'decision-option'
                }
                onClick={() =>
                  setDecision(
                    'Modify action',
                  )
                }
              >
                <strong>
                  Modify action
                </strong>

                <span>
                  Choose a different manager action.
                </span>
              </button>

              <button
                className={
                  decision ===
                  'Reject'
                    ? 'decision-option selected danger'
                    : 'decision-option'
                }
                onClick={() =>
                  setDecision(
                    'Reject',
                  )
                }
              >
                <strong>
                  Reject
                </strong>

                <span>
                  Do not execute the recommendation.
                </span>
              </button>
            </div>

            {decision ===
              'Modify action' && (
              <div className="form-group">
                <label>
                  Manager action
                </label>

                <textarea
                  value={
                    modifiedAction
                  }
                  onChange={(
                    event,
                  ) =>
                    setModifiedAction(
                      event.target
                        .value,
                    )
                  }
                  placeholder="Describe the action you want the operations team to take..."
                />
              </div>
            )}

            {decision ===
              'Approve recommendation' && (
              <div className="panel">
                <strong>
                  Approval preview
                </strong>

                <p>
                  The manager will approve:
                </p>

                <strong>
                  {
                    recommendation.action
                  }
                </strong>
              </div>
            )}

            {decision ===
              'Reject' && (
              <div className="panel">
                <strong>
                  Rejection preview
                </strong>

                <p>
                  The AI recommendation will
                  not be executed.
                </p>
              </div>
            )}

            {decisionError && (
              <div className="error-message" role="alert">
                {decisionError}
              </div>
            )}

            <div className="decision-footer">
              <button
                className="primary-button"
                disabled={
                  !decision ||
                  decisionSaving ||
                  (decision ===
                    'Modify action' &&
                    !modifiedAction.trim())
                }
                onClick={
                  recordDecision
                }
              >
                {decisionSaving
                  ? 'Saving decision...'
                  : existingDecision
                    ? 'Update decision'
                    : 'Record decision'}
              </button>
            </div>
          </div>

          <div className="panel decision-context">
            <h2>
              Operational context
            </h2>

            <Metric
              label="Delay probability"
              value={`${(
                selectedOperation.delay_probability *
                100
              ).toFixed(1)}%`}
            />

            <Metric
              label="ETA variation"
              value={`${Number(
                selectedOperation.eta_variation_hours,
              ).toFixed(1)} hrs`}
            />

            <Metric
              label="Traffic"
              value={Number(
                selectedOperation.traffic_congestion_level,
              ).toFixed(1)}
            />

            <Metric
              label="Weather"
              value={Number(
                selectedOperation.weather_condition_severity,
              ).toFixed(1)}
            />

            <Metric
              label="Risk score"
              value={String(
                getRiskScore(
                  selectedOperation,
                ),
              )}
            />
          </div>
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * CONFIRMATION PAGE
   * ------------------------------------------------------------
   */
  function ConfirmationPage() {
    const record =
      selectedOperation
        ? decisionRecords[
            selectedOperation.timestamp
          ]
        : null

    return (
      <div className="page-content confirmation-page">
        <div className="confirmation-card panel">
          <div className="success-icon">
            ✓
          </div>

          <h2>
            Decision Recorded
          </h2>

          <p>
            Your operational decision has
            been successfully recorded for
            this exception.
          </p>

          {selectedOperation &&
            record && (
              <>
                <div
                  style={{
                    marginBottom:
                      '20px',
                  }}
                >
                  <strong>
                    Exception
                  </strong>

                  <div>
                    {formatDate(
                      selectedOperation.timestamp,
                    )}
                  </div>
                </div>

                <div className="recorded-decision">
                  <span>
                    Status
                  </span>

                  <strong>
                    {record.status}
                  </strong>

                  <span>
                    Manager decision
                  </span>

                  <strong>
                    {record.decision}
                  </strong>

                  <span>
                    Approved / recorded action
                  </span>

                  <strong>
                    {record.action}
                  </strong>

                  <span>
                    Decision time
                  </span>

                  <strong>
                    {formatDate(
                      record.timestamp,
                    )}
                  </strong>
                </div>
              </>
            )}

          <div className="confirmation-actions">
            <button
              className="primary-button"
              onClick={() =>
                navigate(
                  'exceptions',
                )
              }
            >
              Return to exceptions
            </button>

            <button
              className="secondary-button"
              onClick={() =>
                navigate(
                  'overview',
                )
              }
            >
              Back to overview
            </button>

            {selectedOperation && (
              <button
                className="secondary-button"
                onClick={() =>
                  navigate(
                    'details',
                  )
                }
              >
                View updated exception
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * MONITORING PAGE
   * ------------------------------------------------------------
   */
  function MonitoringPage() {
    const sample =
      operations
        .slice(0, 12)
        .reverse()

    const averageRisk =
      sample.length > 0
        ? Math.round(
            sample.reduce(
              (sum, item) =>
                sum +
                getRiskScore(
                  item,
                ),
              0,
            ) /
              sample.length,
          )
        : 0

    return (
      <div className="page-content">
        <div className="panel monitoring-panel">
          <div className="panel-header">
            <div>
              <h2>
                Risk score over time
              </h2>

              <span>
                Recent operational risk observations
              </span>
            </div>

            <div className="current-risk">
              <span>
                Current risk
              </span>

              <strong>
                {averageRisk}
              </strong>
            </div>
          </div>

          {sample.length ===
          0 ? (
            <EmptyState
              title="No monitoring data"
              description="Operational records will appear here once loaded."
            />
          ) : (
            <div className="chart">
              <div className="chart-grid">
                <span>
                  100
                </span>

                <span>
                  75
                </span>

                <span>
                  50
                </span>

                <span>
                  25
                </span>

                <span>
                  0
                </span>
              </div>

              <div className="chart-area">
                {sample.map(
                  (
                    item,
                    index,
                  ) => {
                    const score =
                      getRiskScore(
                        item,
                      )

                    return (
                      <div
                        className="chart-column"
                        key={`${item.timestamp}-${index}`}
                      >
                        <div
                          className="chart-point"
                          style={{
                            height: `${Math.max(
                              score,
                              5,
                            )}%`,
                          }}
                          title={`${score} risk`}
                        />

                        <span>
                          {new Date(
                            item.timestamp,
                          ).toLocaleDateString(
                            'en-IN',
                            {
                              day: '2-digit',
                              month:
                                'short',
                            },
                          )}
                        </span>
                      </div>
                    )
                  },
                )}
              </div>
            </div>
          )}
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>
                Recent changes
              </h2>

              <span>
                Latest operational observations
              </span>
            </div>
          </div>

          <div className="changes-list">
            {sample
              .slice(-6)
              .reverse()
              .map((item) => (
                <div
                  className="change-row"
                  key={
                    item.timestamp
                  }
                >
                  <span className="change-dot" />

                  <div>
                    <strong>
                      {formatDate(
                        item.timestamp,
                      )}
                    </strong>

                    <span>
                      Risk score{' '}
                      {getRiskScore(
                        item,
                      )}{' '}
                      · Delay{' '}
                      {(
                        item.delay_probability *
                        100
                      ).toFixed(0)}
                      %
                    </span>
                  </div>

                  {renderRiskBadge(
                    item.risk_classification,
                  )}
                </div>
              ))}
          </div>
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * ALERTS PAGE
   * ------------------------------------------------------------
   */
  function AlertsPage() {
    const alerts =
      exceptions.slice(0, 8)

    return (
      <div className="page-content">
        <div className="panel">
          <div className="panel-header">
            <div>
              <h2>
                Recent alerts
              </h2>

              <span>
                Operational exceptions requiring attention
              </span>
            </div>

            <span className="alert-count">
              {alerts.length}{' '}
              active
            </span>
          </div>

          {alerts.length ===
          0 ? (
            <EmptyState
              title="No active alerts"
              description="The current dataset contains no high-probability delay alerts."
            />
          ) : (
            <div className="alerts-list">
              {alerts.map((item) => {
                const recommendation =
                  getRecommendation(
                    item,
                  )

                const decisionRecord =
                  decisionRecords[
                    item.timestamp
                  ]

                return (
                  <div
                    className="alert-row"
                    key={
                      item.timestamp
                    }
                  >
                    <div
                      className={`alert-severity ${getRiskClass(
                        item.risk_classification,
                      )}`}
                    >
                      !
                    </div>

                    <div className="alert-content">
                      <div className="alert-title-row">
                        <strong>
                          Delivery exception detected
                        </strong>

                        {renderRiskBadge(
                          item.risk_classification,
                        )}
                      </div>

                      <span>
                        {formatDate(
                          item.timestamp,
                        )}{' '}
                        · Delay probability{' '}
                        {(
                          item.delay_probability *
                          100
                        ).toFixed(0)}
                        %
                      </span>

                      <p>
                        Recommended:{' '}
                        {
                          recommendation.action
                        }
                      </p>

                      <div
                        style={{
                          marginTop:
                            '8px',
                        }}
                      >
                        {decisionRecord ? (
                          <span
                            className={`decision-status ${getDecisionClass(
                              decisionRecord.status,
                            )}`}
                          >
                            {
                              decisionRecord.status
                            }
                          </span>
                        ) : (
                          <span className="decision-status pending">
                            Pending manager review
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="row-actions">
                      <button
                        className="table-action"
                        onClick={() =>
                          openDetails(
                            item,
                          )
                        }
                      >
                        Open →
                      </button>

                      <button
                        className="table-action"
                        onClick={() =>
                          openDecision(
                            item,
                          )
                        }
                      >
                        {decisionRecord
                          ? 'Review'
                          : 'Decide'}
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    )
  }

  /*
   * ------------------------------------------------------------
   * APP CONTENT
   * ------------------------------------------------------------
   */
  function AppContent() {
    if (loading) {
      return <LoadingState />
    }

    if (error) {
      return (
        <div className="page-content">
          <div className="error-card">
            <div className="error-icon">
              !
            </div>

            <h2>
              Unable to load NexFleet data
            </h2>

            <p>
              {error}
            </p>

            <button
              className="primary-button"
              onClick={
                loadOperations
              }
            >
              Try again
            </button>
          </div>
        </div>
      )
    }

    switch (page) {
      case 'overview':
        return <Overview />

      case 'exceptions':
        return (
          <ExceptionsList />
        )

      case 'filters':
        return (
          <FiltersPage />
        )

      case 'details':
        return (
          <DetailsPage />
        )

      case 'decision':
        return (
          <DecisionPage
            selectedOperation={
              selectedOperation
            }
            decision={
              decision
            }
            setDecision={
              setDecision
            }
            modifiedAction={
              modifiedAction
            }
            setModifiedAction={
              setModifiedAction
            }
            navigate={
              navigate
            }
          />
        )

      case 'confirmation':
        return (
          <ConfirmationPage />
        )

      case 'monitoring':
        return (
          <MonitoringPage />
        )

      case 'alerts':
        return (
          <AlertsPage />
        )

      default:
        return <Overview />
    }
  }

  return (
    <div className="app-shell">
      <Sidebar />

      <main className="main-content">
        <Header />

        <AppContent />
      </main>
    </div>
  )
}

/*
 * ============================================================
 * FILTER SELECT
 * ============================================================
 */

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (
    value: string,
  ) => void
  options: string[]
}) {
  return (
    <div className="form-group">
      <label>
        {label}
      </label>

      <select
        value={value}
        onChange={(event) =>
          onChange(
            event.target.value,
          )
        }
      >
        {options.map(
          (option) => (
            <option
              key={option}
              value={option}
            >
              {option}
            </option>
          ),
        )}
      </select>
    </div>
  )
}

/*
 * ============================================================
 * SIGNAL ROW
 * ============================================================
 */

function SignalRow({
  label,
  value,
  level,
}: {
  label: string
  value: string
  level: number
}) {
  const percentage =
    Math.min(
      Math.max(
        level * 100,
        2,
      ),
      100,
    )

  return (
    <div className="signal-row">
      <div className="signal-label">
        <span>
          {label}
        </span>

        <strong>
          {value}
        </strong>
      </div>

      <div className="signal-track">
        <div
          className="signal-fill"
          style={{
            width: `${percentage}%`,
          }}
        />
      </div>
    </div>
  )
}

/*
 * ============================================================
 * METRIC
 * ============================================================
 */

function Metric({
  label,
  value,
}: {
  label: string
  value: string
}) {
  return (
    <div className="metric">
      <span>
        {label}
      </span>

      <strong>
        {value}
      </strong>
    </div>
  )
}

/*
 * ============================================================
 * PAGINATION
 * ============================================================
 */

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number
  totalPages: number
  onChange: (
    page: number,
  ) => void
}) {
  return (
    <div className="pagination">
      <span>
        Page {page} of{' '}
        {totalPages}
      </span>

      <div>
        <button
          disabled={page === 1}
          onClick={() =>
            onChange(
              Math.max(
                1,
                page - 1,
              ),
            )
          }
        >
          ←
        </button>

        <button
          disabled={
            page ===
            totalPages
          }
          onClick={() =>
            onChange(
              Math.min(
                totalPages,
                page + 1,
              ),
            )
          }
        >
          →
        </button>
      </div>
    </div>
  )
}

/*
 * ============================================================
 * LOADING STATE
 * ============================================================
 */

function LoadingState() {
  return (
    <div className="loading-state">
      <div className="spinner" />

      <strong>
        Loading operational data...
      </strong>

      <span>
        Connecting to Supabase
      </span>
    </div>
  )
}

/*
 * ============================================================
 * EMPTY STATE
 * ============================================================
 */

function EmptyState({
  title,
  description,
}: {
  title: string
  description: string
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        ✓
      </div>

      <strong>
        {title}
      </strong>

      <span>
        {description}
      </span>
    </div>
  )
}

export default App