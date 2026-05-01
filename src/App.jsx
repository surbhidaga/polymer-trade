import { useState } from 'react'
import Layout from './components/Layout'
import Dashboard from './components/Dashboard'
import NewRFQ from './components/NewRFQ'
import OfferBook from './components/OfferBook'
import MatchingView from './components/MatchingView'
import Trades from './components/Trades'
import RiskMonitor from './components/RiskMonitor'

export default function App() {
  const [view, setView] = useState('dashboard')

  const views = {
    dashboard: <Dashboard onNavigate={setView} />,
    rfq:       <NewRFQ onNavigate={setView} />,
    offers:    <OfferBook />,
    match:     <MatchingView onNavigate={setView} />,
    trades:    <Trades />,
    risk:      <RiskMonitor />,
  }

  return (
    <Layout currentView={view} onNavigate={setView}>
      {views[view] ?? views.dashboard}
    </Layout>
  )
}
