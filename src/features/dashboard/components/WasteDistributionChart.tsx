import { useEffect, useState } from 'react'
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'
import { getWasteDistribution } from '@/services/firestore/overview.service'
import type { WasteTypeSlice } from '@/types/domain'
import styles from './WasteDistributionChart.module.css'

export function WasteDistributionChart() {
  const [wasteDistribution, setWasteDistribution] = useState<WasteTypeSlice[]>(
    [],
  )

  useEffect(() => {
    let cancelled = false
    void getWasteDistribution().then((slices) => {
      if (!cancelled) setWasteDistribution(slices)
    })
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <section className={styles.card}>
      <h2 className={styles.title}>Waste Type Distribution</h2>

      <div className={styles.body}>
        <div className={styles.chartWrap}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={wasteDistribution}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius="80%"
                stroke="none"
              >
                {wasteDistribution.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                formatter={(value) => [`${value}%`, '']}
                contentStyle={{
                  borderRadius: 10,
                  border: 'none',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.08)',
                  fontFamily: 'Poppins, sans-serif',
                  fontSize: 13,
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <ul className={styles.legend}>
          {wasteDistribution.map((item) => (
            <li key={item.name} className={styles.legendItem}>
              <i className={styles.dot} style={{ background: item.color }} />
              <span>{item.name}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
