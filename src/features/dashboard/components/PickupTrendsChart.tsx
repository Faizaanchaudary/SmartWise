import { useEffect, useRef, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { ChevronDownIcon } from '@/components/icons'
import { CHART_COLORS } from '@/constants'
import {
  PICKUP_RANGE_OPTIONS,
  type PickupRange,
} from '@/features/dashboard/data/overview'
import { getPickupTrends } from '@/services/firestore/overview.service'
import type { PickupTrendPoint } from '@/types/domain'
import styles from './PickupTrendsChart.module.css'

export function PickupTrendsChart() {
  const [range, setRange] = useState<PickupRange>('weekly')
  const [open, setOpen] = useState(false)
  const [chartData, setChartData] = useState<PickupTrendPoint[]>([])
  const dropdownRef = useRef<HTMLDivElement>(null)

  const selectedLabel =
    PICKUP_RANGE_OPTIONS.find((option) => option.value === range)?.label ??
    'Weekly'

  useEffect(() => {
    let cancelled = false
    void getPickupTrends(range).then((points) => {
      if (!cancelled) setChartData(points)
    })
    return () => {
      cancelled = true
    }
  }, [range])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <section className={styles.card}>
      <div className={styles.header}>
        <h2 className={styles.title}>Pickup Trends</h2>
        <div className={styles.controls}>
          <div className={styles.legend}>
            <span className={styles.legendItem}>
              <i
                className={styles.dot}
                style={{ background: CHART_COLORS.completed }}
              />
              Completed
            </span>
            <span className={styles.legendItem}>
              <i
                className={styles.dot}
                style={{ background: CHART_COLORS.pending }}
              />
              Pending
            </span>
          </div>

          <div className={styles.dropdown} ref={dropdownRef}>
            <button
              type="button"
              className={styles.trigger}
              onClick={() => setOpen((prev) => !prev)}
              aria-haspopup="listbox"
              aria-expanded={open}
            >
              {selectedLabel}
              <ChevronDownIcon className={open ? styles.chevronOpen : undefined} />
            </button>

            {open ? (
              <ul className={styles.menu} role="listbox">
                {PICKUP_RANGE_OPTIONS.map((option) => (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={range === option.value}
                      className={`${styles.option} ${
                        range === option.value ? styles.optionActive : ''
                      }`}
                      onClick={() => {
                        setRange(option.value)
                        setOpen(false)
                      }}
                    >
                      {option.label}
                    </button>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </div>

      <div className={styles.chartWrap}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart
            data={chartData}
            margin={{ top: 8, right: 8, left: -12, bottom: 0 }}
          >
            <CartesianGrid stroke="#ececec" vertical={false} />
            <XAxis
              dataKey="date"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9ca3af', fontSize: 12 }}
            />
            <YAxis
              domain={[0, 600]}
              ticks={[0, 200, 400, 600]}
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#9ca3af', fontSize: 12 }}
            />
            <Tooltip
              contentStyle={{
                borderRadius: 10,
                border: 'none',
                boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                fontFamily: 'Poppins, sans-serif',
                fontSize: 13,
              }}
            />
            <Legend content={() => null} />
            <Line
              type="monotone"
              dataKey="completed"
              name="Completed"
              stroke={CHART_COLORS.completed}
              strokeWidth={2.5}
              dot={{ r: 4, fill: CHART_COLORS.completed, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
            <Line
              type="monotone"
              dataKey="pending"
              name="Pending"
              stroke={CHART_COLORS.pending}
              strokeWidth={2.5}
              dot={{ r: 4, fill: CHART_COLORS.pending, strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
