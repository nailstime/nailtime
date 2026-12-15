import { anuphan } from '@/components/site/fonts'
import styles from './booking.module.css'

export default function BookingLayout({ children }: { children: React.ReactNode }) {
  return <div className={[anuphan.variable, styles.theme].join(' ')}>{children}</div>
}
